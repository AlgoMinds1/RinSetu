import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { confirmPaymentIdempotent } from '../services/payments.js';
import { assertTransition, type CaseStatus } from '../services/stateMachine.js';
import { writeAuditLog } from '../utils/audit.js';
import { maskPhone } from '../utils/masking.js';

export const disputesRouter = Router();
disputesRouter.use(requireAuth, requireRole('l2_manager', 'l1_manager'));

disputesRouter.get('/', (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 15)));
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const mismatchType = typeof req.query.mismatch_type === 'string' ? req.query.mismatch_type : '';
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

  const where: string[] = [];
  const params: unknown[] = [];

  if (status === 'open') {
    where.push("d.status IN ('open','in_review')");
  } else if (status === 'resolved') {
    where.push("d.status IN ('resolved_borrower','resolved_agent','resolved_restored','resolved_closed')");
  } else if (status) {
    where.push('d.status = ?');
    params.push(status);
  }

  if (mismatchType) {
    where.push('COALESCE(d.mismatch_type, d.reason) = ?');
    params.push(mismatchType);
  }

  if (q) {
    where.push('(LOWER(c.account_id) LIKE ? OR LOWER(b.full_name) LIKE ? OR LOWER(u.name) LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const totalRow = db
    .prepare(
      `SELECT COUNT(*) AS count
       FROM disputes d
       JOIN cases c ON c.id = d.case_id
       JOIN borrowers b ON b.id = c.borrower_id
       LEFT JOIN users u ON u.id = c.assigned_agent_id
       ${whereSql}`
    )
    .get(...params) as { count: number };

  const rows = db
    .prepare(
      `SELECT d.*, COALESCE(d.mismatch_type, d.reason) AS mismatch_type,
              c.account_id, c.overdue_amount, c.status AS case_status,
              b.full_name AS borrower_name, u.name AS agent_name
       FROM disputes d
       JOIN cases c ON c.id = d.case_id
       JOIN borrowers b ON b.id = c.borrower_id
       LEFT JOIN users u ON u.id = c.assigned_agent_id
       ${whereSql}
       ORDER BY CASE WHEN d.status IN ('open','in_review') THEN 0 ELSE 1 END, d.created_at DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, (page - 1) * pageSize);

  res.json({ data: rows, page, pageSize, total: totalRow.count });
});

disputesRouter.get('/:id', (req, res) => {
  const id = String(req.params.id);
  const dispute = db
    .prepare(
      `SELECT d.*, COALESCE(d.mismatch_type, d.reason) AS mismatch_type,
              c.account_id, c.overdue_amount, c.status AS case_status, c.pincode, c.assigned_agent_id,
              b.full_name AS borrower_name, b.phone AS borrower_phone, b.city,
              u.name AS agent_name,
              v.note_id, v.claimed_amount, v.claimed_date, v.claimed_reference, v.responded_at,
              n.note_text, n.outcome AS note_outcome, n.created_at AS note_created_at
       FROM disputes d
       JOIN cases c ON c.id = d.case_id
       JOIN borrowers b ON b.id = c.borrower_id
       LEFT JOIN users u ON u.id = c.assigned_agent_id
       LEFT JOIN verifications v ON v.id = d.verification_id
       LEFT JOIN notes n ON n.id = v.note_id
       WHERE d.id = ?`
    )
    .get(id) as (Record<string, unknown> & { case_id: string; borrower_phone: string }) | undefined;

  if (!dispute) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Dispute not found' } });
    return;
  }

  const latestVisit = db
    .prepare(
      `SELECT v.*, u.name AS agent_name FROM visits v
       LEFT JOIN users u ON u.id = v.agent_id
       WHERE v.case_id = ? ORDER BY v.checked_in_at DESC LIMIT 1`
    )
    .get(dispute.case_id);

  const pendingCashPayment = db
    .prepare("SELECT * FROM payments WHERE case_id = ? AND method = 'cash' ORDER BY created_at DESC LIMIT 1")
    .get(dispute.case_id);

  const agents = db
    .prepare("SELECT id, name, home_pincode FROM users WHERE role = 'agent' AND status = 'active' ORDER BY name ASC")
    .all();

  const audit = db
    .prepare('SELECT * FROM audit_log WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC LIMIT 20')
    .all('case', dispute.case_id);

  res.json({
    dispute: { ...dispute, borrower_phone: maskPhone(dispute.borrower_phone) },
    latestVisit: latestVisit ?? null,
    pendingCashPayment: pendingCashPayment ?? null,
    agents,
    audit,
  });
});

const resolveSchema = z.object({
  action: z.enum(['favour_borrower', 'favour_agent', 'request_revisit', 'reassign', 'escalate_l1', 'verify_cash']),
  resolutionNote: z.string().min(4, 'Resolution reason is required'),
  reassignAgentId: z.string().optional(),
  cashAmount: z.coerce.number().positive().optional(),
});

disputesRouter.post('/:id/resolve', (req, res) => {
  const parsed = resolveSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message || 'Invalid resolution request' },
    });
    return;
  }

  const id = String(req.params.id);
  const dispute = db
    .prepare(
      `SELECT d.*, c.status AS case_status, c.overdue_amount, c.assigned_agent_id, v.note_id, v.claimed_amount
       FROM disputes d
       JOIN cases c ON c.id = d.case_id
       LEFT JOIN verifications v ON v.id = d.verification_id
       WHERE d.id = ?`
    )
    .get(id) as
    | {
        id: string;
        case_id: string;
        status: string;
        case_status: CaseStatus;
        overdue_amount: number;
        assigned_agent_id: string | null;
        note_id: string | null;
        claimed_amount: number | null;
      }
    | undefined;

  if (!dispute) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Dispute not found' } });
    return;
  }

  const now = new Date().toISOString();
  const actor = req.user!;
  const { action, resolutionNote, reassignAgentId, cashAmount } = parsed.data;

  try {
    if (action === 'verify_cash') {
      const existingPending = db
        .prepare("SELECT idempotency_key FROM payments WHERE case_id = ? AND method = 'cash' AND status = 'pending' ORDER BY created_at DESC LIMIT 1")
        .get(dispute.case_id) as { idempotency_key: string } | undefined;

      const idempotencyKey = existingPending?.idempotency_key || `cash-dispute-${dispute.id}`;
      if (!existingPending) {
        db.prepare(
          `INSERT OR IGNORE INTO payments (id, case_id, idempotency_key, amount, method, status, created_at)
           VALUES (?, ?, ?, ?, 'cash', 'pending', ?)`
        ).run(
          crypto.randomUUID(),
          dispute.case_id,
          idempotencyKey,
          cashAmount || dispute.claimed_amount || dispute.overdue_amount,
          now
        );
      }

      const payResult = confirmPaymentIdempotent(idempotencyKey, 'paid', {
        id: actor.id,
        name: actor.name,
        role: actor.role,
      });

      db.prepare(
        "UPDATE disputes SET status = 'resolved_borrower', resolved_by = ?, resolution_note = ?, resolved_at = ? WHERE id = ?"
      ).run(actor.id, resolutionNote.trim(), now, dispute.id);

      writeAuditLog({
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: 'DISPUTE_CASH_VERIFIED',
        entityType: 'case',
        entityId: dispute.case_id,
        after: { disputeId: dispute.id, receiptNo: payResult.receipt?.receipt_no, resolutionNote },
      });

      res.json({ ok: true, payment: payResult.payment, receipt: payResult.receipt });
      return;
    }

    db.transaction(() => {
      // Disputed/mismatched notes must NEVER become eligible for learning/sentiment/ranking
      if (dispute.note_id) {
        db.prepare(
          `UPDATE notes
           SET confirmed_for_learning = 0,
               eligible_for_learning = 0,
               eligible_for_sentiment = 0,
               eligible_for_ranking = 0,
               disputed_flag = ?
           WHERE id = ?`
        ).run(action === 'favour_agent' ? 1 : 0, dispute.note_id);
      }

      let targetCaseStatus: CaseStatus = 'assigned';
      let disputeStatus = 'resolved_restored';

      if (action === 'favour_borrower') {
        targetCaseStatus = 'assigned';
        disputeStatus = 'resolved_borrower';
      } else if (action === 'favour_agent') {
        targetCaseStatus = 'assigned';
        disputeStatus = 'resolved_agent';
      } else if (action === 'request_revisit') {
        targetCaseStatus = 'assigned';
        disputeStatus = 'resolved_restored';
      } else if (action === 'reassign') {
        if (!reassignAgentId) throw new Error('Select an agent to reassign');
        targetCaseStatus = 'assigned';
        disputeStatus = 'resolved_restored';
        db.prepare('UPDATE assignments SET active = 0 WHERE case_id = ?').run(dispute.case_id);
        db.prepare(
          `INSERT INTO assignments (id, case_id, agent_id, assigned_by, reason, active, created_at)
           VALUES (?, ?, ?, ?, ?, 1, ?)`
        ).run(crypto.randomUUID(), dispute.case_id, reassignAgentId, actor.id, resolutionNote.trim(), now);
        db.prepare('UPDATE cases SET assigned_agent_id = ? WHERE id = ?').run(reassignAgentId, dispute.case_id);
      } else if (action === 'escalate_l1') {
        targetCaseStatus = 'escalated';
        disputeStatus = 'in_review';
      }

      if (dispute.case_status !== targetCaseStatus) {
        assertTransition(dispute.case_status, targetCaseStatus);
      }

      db.prepare('UPDATE cases SET status = ?, updated_at = ? WHERE id = ?').run(
        targetCaseStatus,
        now,
        dispute.case_id
      );

      db.prepare(
        'UPDATE disputes SET status = ?, resolved_by = ?, resolution_note = ?, resolved_at = ? WHERE id = ?'
      ).run(disputeStatus, actor.id, resolutionNote.trim(), action === 'escalate_l1' ? null : now, dispute.id);

      writeAuditLog({
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: 'DISPUTE_RESOLVED',
        entityType: 'case',
        entityId: dispute.case_id,
        before: { status: dispute.case_status, disputeStatus: dispute.status },
        after: { status: targetCaseStatus, disputeStatus, action, resolutionNote },
      });
    })();

    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({
      error: { code: 'RESOLVE_ERROR', message: err instanceof Error ? err.message : 'Unable to resolve dispute' },
    });
  }
});
