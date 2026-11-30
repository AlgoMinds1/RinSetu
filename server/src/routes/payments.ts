import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { confirmPaymentIdempotent } from '../services/payments.js';

export const paymentsRouter = Router();

const gatewaySchema = z.object({
  idempotencyKey: z.string().min(3, 'idempotencyKey is required'),
  outcome: z.enum(['paid', 'failed']).default('paid'),
});

// Simulated gateway webhook endpoint (idempotent)
paymentsRouter.post('/gateway-confirm', requireAuth, requireRole('l1_manager', 'l2_manager', 'agent'), (req, res) => {
  const parsed = gatewaySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Valid idempotencyKey required' } });
    return;
  }

  try {
    const result = confirmPaymentIdempotent(parsed.data.idempotencyKey, parsed.data.outcome, {
      id: req.user!.id,
      name: req.user!.name,
      role: req.user!.role,
    });
    res.json(result);
  } catch (err) {
    res.status(404).json({
      error: { code: 'GATEWAY_CONFIRM_ERROR', message: err instanceof Error ? err.message : 'Unable to confirm' },
    });
  }
});

paymentsRouter.get('/', requireAuth, requireRole('l1_manager', 'l2_manager'), (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 20)));
  const status = typeof req.query.status === 'string' ? req.query.status : '';

  const where = status ? 'WHERE p.status = ?' : '';
  const params = status ? [status] : [];

  const totalRow = db
    .prepare(`SELECT COUNT(*) AS count FROM payments p ${where}`)
    .get(...params) as { count: number };

  const rows = db
    .prepare(
      `SELECT p.*, c.account_id, b.full_name AS borrower_name
       FROM payments p
       JOIN cases c ON c.id = p.case_id
       JOIN borrowers b ON b.id = c.borrower_id
       ${where}
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, (page - 1) * pageSize);

  res.json({ data: rows, page, pageSize, total: totalRow.count });
});

paymentsRouter.get('/receipt/:paymentId', requireAuth, (req, res) => {
  const receipt = db.prepare('SELECT * FROM receipts WHERE payment_id = ?').get(String(req.params.paymentId));
  if (!receipt) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Receipt not found' } });
    return;
  }
  res.json({ receipt });
});
