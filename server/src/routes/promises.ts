import { Router } from 'express';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { syncBrokenPromises } from '../services/promises.js';
import { assertTransition, type CaseStatus } from '../services/stateMachine.js';
import { writeAuditLog } from '../utils/audit.js';
import { maskPhone } from '../utils/masking.js';

export const promisesRouter = Router();
promisesRouter.use(requireAuth, requireRole('l2_manager', 'l1_manager'));

promisesRouter.get('/', async (req, res) => {
  await syncBrokenPromises();

  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 15)));
  const tab = typeof req.query.tab === 'string' ? req.query.tab : 'due_soon';
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

  const where: string[] = [];
  const params: unknown[] = [];

  if (tab === 'due_soon') {
    where.push("p.status IN ('open','due')");
  } else if (tab === 'kept') {
    where.push("p.status = 'kept'");
  } else if (tab === 'broken') {
    where.push("p.status = 'broken'");
  }

  if (q) {
    where.push('(LOWER(c.account_id) LIKE ? OR LOWER(b.full_name) LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const totalRow = db
    .prepare(
      `SELECT COUNT(*) AS count
       FROM promises p
       JOIN cases c ON c.id = p.case_id
       JOIN borrowers b ON b.id = c.borrower_id
       ${whereSql}`
    )
    .get(...params) as { count: number };

  const rows = db
    .prepare(
      `SELECT p.*, c.account_id, c.status AS case_status, c.risk_score, c.broken_promises_count,
              b.full_name AS borrower_name, b.phone AS borrower_phone, u.name AS agent_name
       FROM promises p
       JOIN cases c ON c.id = p.case_id
       JOIN borrowers b ON b.id = c.borrower_id
       LEFT JOIN users u ON u.id = p.agent_id
       ${whereSql}
       ORDER BY p.due_date ASC
       LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, (page - 1) * pageSize) as Array<Record<string, unknown> & { borrower_phone: string }>;

  res.json({
    data: rows.map((r) => ({ ...r, borrower_phone: maskPhone(r.borrower_phone) })),
    page,
    pageSize,
    total: totalRow.count,
  });
});

promisesRouter.post('/:id/contacted', (req, res) => {
  const id = String(req.params.id);
  const row = db.prepare('SELECT id, case_id FROM promises WHERE id = ?').get(id) as
    | { id: string; case_id: string }
    | undefined;

  if (!row) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Promise not found' } });
    return;
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE promises SET contacted_at = ?, updated_at = ? WHERE id = ?').run(now, now, row.id);

  writeAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.name,
    actorRole: req.user!.role,
    action: 'PROMISE_MARKED_CONTACTED',
    entityType: 'case',
    entityId: row.case_id,
    after: { promiseId: row.id, contactedAt: now },
  });

  res.json({ ok: true });
});

promisesRouter.post('/:id/escalate', (req, res) => {
  const id = String(req.params.id);
  const row = db
    .prepare('SELECT p.id, p.case_id, c.status AS case_status FROM promises p JOIN cases c ON c.id = p.case_id WHERE p.id = ?')
    .get(id) as { id: string; case_id: string; case_status: CaseStatus } | undefined;

  if (!row) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Promise not found' } });
    return;
  }

  try {
    if (row.case_status !== 'escalated') {
      assertTransition(row.case_status, 'escalated');
    }
    const now = new Date().toISOString();
    const reason = typeof req.body?.reason === 'string' && req.body.reason.trim() ? req.body.reason.trim() : 'Manual escalation from promises queue';

    db.transaction(() => {
      db.prepare("UPDATE cases SET status = 'escalated', updated_at = ? WHERE id = ?").run(now, row.case_id);
      db.prepare('UPDATE promises SET escalation_reason = ?, updated_at = ? WHERE id = ?').run(reason, now, row.id);
      writeAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        action: 'PROMISE_ESCALATED_L1',
        entityType: 'case',
        entityId: row.case_id,
        before: { status: row.case_status },
        after: { status: 'escalated', reason },
      });
    })();

    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: { code: 'ESCALATE_ERROR', message: err instanceof Error ? err.message : 'Failed' } });
  }
});
