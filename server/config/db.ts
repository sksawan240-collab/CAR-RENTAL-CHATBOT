import mongoose from 'mongoose';
import { env } from '../config/env';

let usingMongo = false;

export function isUsingMongo(): boolean {
  return usingMongo;
}

export async function connectDB(): Promise<{ mode: 'mongodb' | 'local-store' }> {
  if (!env.mongoUri) {
    usingMongo = false;
    return { mode: 'local-store' };
  }

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    usingMongo = true;
    return { mode: 'mongodb' };
  } catch (err) {
    console.error('[DB] Could not connect to MONGODB_URI:', err);
    process.exit(1);
  }
}