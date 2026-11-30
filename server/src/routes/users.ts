import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { writeAuditLog } from '../utils/audit.js';
import { maskPhone } from '../utils/masking.js';

export const usersRouter = Router();

usersRouter.use(requireAuth);

// Team agents summary for L2/L1 managers
usersRouter.get('/agents', requireRole('l2_manager', 'l1_manager'), (_req, res) => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayIso = todayStart.toISOString();

  const rows = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.home_pincode, u.status,
              (SELECT COUNT(*) FROM cases c WHERE c.assigned_agent_id = u.id AND c.status NOT IN ('paid','closed')) AS open_cases,
              (SELECT COUNT(*) FROM visits v WHERE v.agent_id = u.id AND v.checked_in_at >= ?) AS visits_today
       FROM users u
       WHERE u.role = 'agent' AND u.status = 'active'
       ORDER BY u.name ASC`
    )
    .all(todayIso) as Array<{
    id: string;
    name: string;
    email: string;
    phone: string;
    home_pincode: string | null;
    status: string;
    open_cases: number;
    visits_today: number;
  }>;

  res.json({
    data: rows.map((r) => ({
      ...r,
      phone: maskPhone(r.phone),
    })),
  });
});

// L1 Manager user management
usersRouter.get('/', requireRole('l1_manager'), (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 20)));
  const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

  const where: string[] = [];
  const params: unknown[] = [];

  if (statusFilter) {
    where.push('status = ?');
    params.push(statusFilter);
  }
  if (q) {
    where.push('(LOWER(name) LIKE ? OR LOWER(email) LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const totalRow = db.prepare(`SELECT COUNT(*) AS count FROM users ${whereSql}`).get(...params) as { count: number };

  const rows = db
    .prepare(
      `SELECT id, name, email, phone, role, status, home_pincode, created_at, updated_at
       FROM users ${whereSql}
       ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, (page - 1) * pageSize);

  res.json({
    data: rows,
    page,
    pageSize,
    total: totalRow.count,
  });
});

const approveSchema = z.object({
  role: z.enum(['agent', 'l2_manager', 'l1_manager', 'executive']),
  home_pincode: z.string().optional(),
});

usersRouter.patch('/:id/approve', requireRole('l1_manager'), (req, res) => {
  const parsed = approveSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Valid role is required' } });
    return;
  }

  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id) as
    | { id: string; role: string; status: string; home_pincode: string | null }
    | undefined;
  if (!target) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
    return;
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE users SET role = ?, status = ?, home_pincode = ?, updated_at = ? WHERE id = ?').run(
    parsed.data.role,
    'active',
    parsed.data.home_pincode ?? target.home_pincode,
    now,
    target.id
  );

  writeAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.name,
    actorRole: req.user!.role,
    action: 'USER_APPROVED',
    entityType: 'user',
    entityId: target.id,
    before: { role: target.role, status: target.status },
    after: { role: parsed.data.role, status: 'active' },
  });

  res.json({ ok: true });
});

const statusSchema = z.object({
  status: z.enum(['active', 'inactive', 'rejected']),
});

usersRouter.patch('/:id/status', requireRole('l1_manager'), (req, res) => {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Valid status is required' } });
    return;
  }

  const target = db.prepare('SELECT id, role, status FROM users WHERE id = ?').get(req.params.id) as
    | { id: string; role: string; status: string }
    | undefined;
  if (!target) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
    return;
  }

  if (target.id === req.user!.id && parsed.data.status !== 'active') {
    res.status(400).json({ error: { code: 'INVALID_ACTION', message: 'You cannot deactivate your own account' } });
    return;
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE users SET status = ?, updated_at = ? WHERE id = ?').run(parsed.data.status, now, target.id);

  writeAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.name,
    actorRole: req.user!.role,
    action: 'USER_STATUS_UPDATED',
    entityType: 'user',
    entityId: target.id,
    before: { status: target.status },
    after: { status: parsed.data.status },
  });

  res.json({ ok: true });
});
