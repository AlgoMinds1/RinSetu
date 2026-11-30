import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { db } from '../db/index.js';

export type StaffRole = 'agent' | 'l2_manager' | 'l1_manager' | 'executive';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  status: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const AUTH_COOKIE_NAME = 'recoveriq_token';

interface JwtPayload {
  sub: string;
  role: string;
}

export function signAuthToken(userId: string, role: string): string {
  return jwt.sign({ sub: userId, role }, config.jwtSecret, { expiresIn: '12h' });
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
    return;
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret) as JwtPayload;
    const user = db
      .prepare('SELECT id, name, email, role, status FROM users WHERE id = ?')
      .get(payload.sub) as AuthUser | undefined;

    if (!user || user.status !== 'active' || !['agent', 'l2_manager', 'l1_manager', 'executive'].includes(user.role)) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Account is not active' } });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid or expired session' } });
  }
}

export function requireRole(...allowed: StaffRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
      return;
    }
    if (!allowed.includes(req.user.role)) {
      res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Insufficient permissions for this action' } });
      return;
    }
    next();
  };
}
