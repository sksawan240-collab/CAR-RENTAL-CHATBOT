import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

// Ephemeral in-memory fallback secret when JWT_SECRET is not set in environment.
// Never hardcodes a predictable literal secret.
const runtimeJwtFallback = crypto.randomBytes(32).toString('hex');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3000,
  mongoUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || '').trim() || runtimeJwtFallback,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  adminSetupCode: (process.env.ADMIN_SETUP_CODE || '').trim(),
  clientUrl: (process.env.CLIENT_URL || process.env.APP_URL || 'http://localhost:3000').trim(),
};
