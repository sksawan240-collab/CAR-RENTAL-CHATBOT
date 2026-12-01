import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { dataStore } from '../services/dataStore';

export const AUTH_COOKIE_NAME = 'drivenest_token';

export interface AuthUserPayload {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: 'customer' | 'admin';
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUserPayload;
    }
  }
}

interface JwtClaims {
  sub: string;
  role: 'customer' | 'admin';
  iat?: number;
  exp?: number;
}

export function signAuthToken(userId: string, role: 'customer' | 'admin', rememberMe = false): string {
  const expiresIn = rememberMe ? '30d' : (env.jwtExpiresIn as jwt.SignOptions['expiresIn']);
  return jwt.sign({ sub: userId, role }, env.jwtSecret, { algorithm: 'HS256', expiresIn });
}

function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') return true;
  return false;
}

export function setAuthCookie(res: Response, req: Request, token: string, rememberMe = false): void {
  const https = isHttpsRequest(req);
  const maxAge = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;

  if (https) {
    res.cookie(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      partitioned: true,
      maxAge,
      path: '/',
    });
  } else {
    res.cookie(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge,
      path: '/',
    });
  }
}

export function clearAuthCookie(res: Response, req: Request): void {
  const https = isHttpsRequest(req);
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: https,
    sameSite: https ? 'none' : 'lax',
    ...(https ? { partitioned: true } : {}),
    path: '/',
  });
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    cookies[key] = val;
  }
  return cookies;
}

function isSameOriginMutation(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true; // Non-browser or same-origin curl/fetch without Origin
  try {
    const parsedOrigin = new URL(origin);
    const hostHeader = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;
    const expectedHost = hostHeader.split(',')[0].trim();
    return Boolean(expectedHost) && parsedOrigin.host === expectedHost;
  } catch {
    return false;
  }
}

export function requireSameOriginOnCookie(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!bearerToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    if (!isSameOriginMutation(req)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
  }
  next();
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const cookies = parseCookies(req.headers.cookie);
    const cookieToken = cookies[AUTH_COOKIE_NAME] || '';

    const token = bearerToken || cookieToken;
    if (!token) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }

    // If authenticating solely via cookie on a state-changing request, enforce Origin match
    if (!bearerToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      if (!isSameOriginMutation(req)) {
        res.status(403).json({ error: 'Invalid request origin.' });
        return;
      }
    }

    const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] }) as JwtClaims;
    if (!decoded || typeof decoded.sub !== 'string' || !decoded.sub) {
      res.status(401).json({ error: 'Invalid session token.' });
      return;
    }
    const user = await dataStore.findUserById(decoded.sub);
    if (!user) {
      res.status(401).json({ error: 'Session expired or user no longer exists.' });
      return;
    }

    req.authUser = {
      id: user._id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      role: user.role,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const cookies = parseCookies(req.headers.cookie);
    const cookieToken = cookies[AUTH_COOKIE_NAME] || '';
    const token = bearerToken || cookieToken;
    if (!token) {
      next();
      return;
    }
    const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] }) as JwtClaims;
    if (decoded && typeof decoded.sub === 'string' && decoded.sub) {
      const user = await dataStore.findUserById(decoded.sub);
      if (user) {
        req.authUser = {
          id: user._id,
          email: user.email,
          fullName: user.fullName,
          phone: user.phone,
          role: user.role,
        };
      }
    }
  } catch {
    // Unauthenticated guest request
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  next();
}
