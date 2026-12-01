import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { db } from '../db/index.js';
import { AUTH_COOKIE_NAME, requireAuth, signAuthToken } from '../middleware/auth.js';
import { writeAuditLog } from '../utils/audit.js';

export const authRouter = Router();

function getAuthCookieOptions() {
  const isProd = config.nodeEnv === 'production';
  return {
    httpOnly: true,
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
    secure: isProd,
  };
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.nodeEnv === 'production' ? 25 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many login attempts. Please try again later.' } },
});

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const signupSchema = z.object({
  name: z.string().min(2, 'Name is required').max(100),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().min(10, 'Enter a valid 10-digit phone number').max(15),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

interface UserRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  password_hash: string;
  role: string;
  status: string;
}

authRouter.post('/login', loginLimiter, (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message || 'Invalid credentials' },
    });
    return;
  }

  const email = parsed.data.email.toLowerCase().trim();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;

  if (!user || !bcrypt.compareSync(parsed.data.password, user.password_hash)) {
    res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
    return;
  }

  if (user.status === 'pending') {
    res.status(403).json({
      error: { code: 'ACCOUNT_PENDING', message: 'Your account is awaiting L1 Manager approval.' },
    });
    return;
  }

  if (user.status === 'rejected') {
    res.status(403).json({
      error: { code: 'ACCOUNT_REJECTED', message: 'Your access request was declined.' },
    });
    return;
  }

  if (user.status !== 'active' || user.role === 'pending') {
    res.status(403).json({
      error: { code: 'ACCOUNT_INACTIVE', message: 'Your account is inactive. Contact an L1 Manager.' },
    });
    return;
  }

  const token = signAuthToken(user.id, user.role);
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getAuthCookieOptions(),
    maxAge: 12 * 60 * 60 * 1000,
  });

  writeAuditLog({
    actorId: user.id,
    actorName: user.name,
    actorRole: user.role,
    action: 'AUTH_LOGIN',
    entityType: 'user',
    entityId: user.id,
  });

  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    },
  });
});

authRouter.post('/signup', (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message || 'Invalid signup input' },
    });
    return;
  }

  const email = parsed.data.email.toLowerCase().trim();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: { code: 'EMAIL_EXISTS', message: 'An account with this email already exists' } });
    return;
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const passwordHash = bcrypt.hashSync(parsed.data.password, 10);

  db.prepare(
    `INSERT INTO users (id, name, email, phone, password_hash, role, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'pending', 'pending', ?, ?)`
  ).run(id, parsed.data.name.trim(), email, parsed.data.phone.trim(), passwordHash, now, now);

  writeAuditLog({
    actorId: id,
    actorName: parsed.data.name.trim(),
    actorRole: 'pending',
    action: 'AUTH_SIGNUP_REQUEST',
    entityType: 'user',
    entityId: id,
    after: { email, status: 'pending', role: 'pending' },
  });

  res.status(201).json({
    message: 'Access request submitted. An L1 Manager will review and assign your role.',
    status: 'pending',
  });
});

authRouter.post('/logout', (req, res) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (token) {
    try {
      const payload = jwt.verify(token, config.jwtSecret) as { sub: string; role: string };
      writeAuditLog({
        actorId: payload.sub,
        actorRole: payload.role,
        action: 'AUTH_LOGOUT',
        entityType: 'user',
        entityId: payload.sub,
      });
    } catch {
      // ignore invalid token on logout
    }
  }
  res.clearCookie(AUTH_COOKIE_NAME, getAuthCookieOptions());
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

authRouter.post('/forgot-password', (req, res) => {
  const schema = z.object({ email: z.string().email() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Enter a valid email address' } });
    return;
  }
  res.json({
    ok: true,
    simulated: true,
    message: 'Password reset is simulated in Phase 1. No email was sent; contact your L1 Manager.',
  });
});
