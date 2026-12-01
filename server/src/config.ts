import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config();

const rawOrigins = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const clientOrigins = rawOrigins
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

export const config = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-in-production',
  clientOrigin: clientOrigins[0] || 'http://localhost:5173',
  clientOrigins,
  dbPath: process.env.DB_PATH || path.resolve(process.cwd(), 'data/recoveriq.db'),
};
