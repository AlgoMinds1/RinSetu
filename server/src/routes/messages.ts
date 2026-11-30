import { Router } from 'express';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const messagesRouter = Router();
messagesRouter.use(requireAuth, requireRole('l2_manager', 'l1_manager'));

messagesRouter.get('/', (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 20)));
  const channel = typeof req.query.channel === 'string' ? req.query.channel : '';
  const type = typeof req.query.type === 'string' ? req.query.type : '';
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

  const where: string[] = [];
  const params: unknown[] = [];

  if (channel) {
    where.push('m.channel = ?');
    params.push(channel);
  }
  if (type) {
    where.push('m.type = ?');
    params.push(type);
  }
  if (status) {
    where.push('m.status = ?');
    params.push(status);
  }
  if (q) {
    where.push('(LOWER(c.account_id) LIKE ? OR LOWER(b.full_name) LIKE ? OR LOWER(m.body) LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const totalRow = db
    .prepare(
      `SELECT COUNT(*) AS count
       FROM messages_simulated m
       JOIN cases c ON c.id = m.case_id
       JOIN borrowers b ON b.id = c.borrower_id
       ${whereSql}`
    )
    .get(...params) as { count: number };

  const rows = db
    .prepare(
      `SELECT m.*, c.account_id, b.full_name AS borrower_name
       FROM messages_simulated m
       JOIN cases c ON c.id = m.case_id
       JOIN borrowers b ON b.id = c.borrower_id
       ${whereSql}
       ORDER BY m.created_at DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, (page - 1) * pageSize);

  res.json({ data: rows, page, pageSize, total: totalRow.count });
});
