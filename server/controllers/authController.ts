import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { env } from '../config/env';
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { dataStore } from '../services/dataStore';

function safeUserDto(user: {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  createdAt: string;
}) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export async function register(req: Request, res: Response): Promise<void> {
  const { fullName, email, phone, password } = req.body as {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  };

  const normalizedEmail = String(email).toLowerCase().trim();
  const existing = await dataStore.findUserByEmail(normalizedEmail);
  if (existing) {
    throw new AppError('An account with this email already exists. Please log in instead.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await dataStore.createUser({
    fullName: fullName.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    passwordHash,
    role: 'customer',
  });

  // Note: Per app flow, after registration the user watches the success animation and redirects to Login.
  // We do not auto-sign them into the protected chat session until they complete Login.
  res.status(201).json({
    message: 'Registration successful. Please sign in to continue.',
    user: safeUserDto(user),
  });
}

// Precomputed valid bcrypt hash used to equalize login response timing when user email is not found
const DUMMY_BCRYPT_HASH = bcrypt.hashSync('DriveNestConstantTimeCompare!2026', 12);

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password, rememberMe } = req.body as {
    email: string;
    password: string;
    rememberMe?: boolean;
  };

  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await dataStore.findUserByEmail(normalizedEmail);
  if (!user) {
    await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
    throw new AppError('Invalid email or password. Please check your credentials.', 401);
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password. Please check your credentials.', 401);
  }

  const remember = Boolean(rememberMe);
  await dataStore.updateUser(user._id, { rememberMe: remember });

  const token = signAuthToken(user._id, user.role, remember);
  setAuthCookie(res, req, token, remember);

  res.json({
    message: 'Access granted',
    token,
    user: safeUserDto(user),
  });
}

export async function me(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  const adminCount = await dataStore.countAdmins();
  res.json({
    user: req.authUser,
    hasAdmin: adminCount > 0,
    requiresSetupCode: Boolean(env.adminSetupCode),
  });
}

export async function session(req: Request, res: Response): Promise<void> {
  const adminCount = await dataStore.countAdmins();
  res.json({
    authenticated: Boolean(req.authUser),
    user: req.authUser || null,
    hasAdmin: adminCount > 0,
    requiresSetupCode: Boolean(env.adminSetupCode),
  });
}

export async function logout(req: Request, res: Response): Promise<void> {
  clearAuthCookie(res, req);
  res.json({ message: 'Signed out successfully.' });
}

export async function claimAdmin(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    throw new AppError('Authentication required.', 401);
  }

  const { setupCode } = (req.body || {}) as { setupCode?: unknown };
  const adminCount = await dataStore.countAdmins();

  if (env.adminSetupCode) {
    const providedStr = typeof setupCode === 'string' ? setupCode : '';
    const provided = Buffer.from(providedStr, 'utf8');
    const expected = Buffer.from(env.adminSetupCode, 'utf8');
    const match =
      provided.length === expected.length && crypto.timingSafeEqual(provided, expected);
    if (!match) {
      throw new AppError('Invalid administrator setup code.', 403);
    }
  } else if (adminCount > 0 && req.authUser.role !== 'admin') {
    throw new AppError(
      'An administrator account has already been claimed. Contact the business owner for access.',
      403
    );
  }

  const updated = await dataStore.updateUser(req.authUser.id, { role: 'admin' });
  if (!updated) {
    throw new AppError('User account not found.', 404);
  }

  const token = signAuthToken(updated._id, updated.role, updated.rememberMe);
  setAuthCookie(res, req, token, updated.rememberMe);

  res.json({
    message: 'Administrator access enabled.',
    token,
    user: safeUserDto(updated),
  });
}
