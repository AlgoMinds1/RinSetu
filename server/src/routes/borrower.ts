import crypto from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { db } from '../db/index.js';
import { confirmPaymentIdempotent } from '../services/payments.js';
import { assertTransition, type CaseStatus } from '../services/stateMachine.js';
import { syncUnconfirmedVerifications } from '../services/verifications.js';
import { writeAuditLog } from '../utils/audit.js';
import { maskAccountId, maskPhone } from '../utils/masking.js';

export const borrowerRouter = Router();

const borrowerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many requests. Please wait a few minutes.' } },
});

borrowerRouter.use(borrowerLimiter);

const MAX_OTP_ATTEMPTS = 5;

interface VerificationJoinRow {
  id: string;
  case_id: string;
  note_id: string;
  token: string;
  otp_code: string;
  otp_verified: number;
  attempts: number;
  status: string;
  borrower_comment: string | null;
  claimed_amount: number | null;
  claimed_date: string | null;
  claimed_reference: string | null;
  expires_at: string;
  responded_at: string | null;
  created_at: string;
  account_id: string;
  overdue_amount: number;
  case_status: CaseStatus;
  borrower_name: string;
  borrower_phone: string;
  note_text: string;
  outcome: string;
  promise_date: string | null;
  note_created_at: string;
  agent_name: string | null;
}

function getVerificationByToken(token: string): VerificationJoinRow | undefined {
  return db
    .prepare(
      `SELECT v.*, c.account_id, c.overdue_amount, c.status AS case_status,
              b.full_name AS borrower_name, b.phone AS borrower_phone,
              n.note_text, n.outcome, n.promise_date, n.created_at AS note_created_at,
              u.name AS agent_name
       FROM verifications v
       JOIN cases c ON c.id = v.case_id
       JOIN borrowers b ON b.id = c.borrower_id
       JOIN notes n ON n.id = v.note_id
       LEFT JOIN users u ON u.id = n.agent_id
       WHERE v.token = ?`
    )
    .get(token) as VerificationJoinRow | undefined;
}

borrowerRouter.get('/:token', (req, res) => {
  syncUnconfirmedVerifications();
  const row = getVerificationByToken(String(req.params.token));

  if (!row) {
    res.status(404).json({ error: { code: 'TOKEN_INVALID', message: 'This verification link is invalid.' } });
    return;
  }

  const nowIso = new Date().toISOString();
  if (row.status === 'unconfirmed' || (row.status === 'pending' && row.expires_at < nowIso)) {
    res.json({
      state: 'expired',
      maskedAccount: maskAccountId(row.account_id),
      expiresAt: row.expires_at,
    });
    return;
  }

  const payment = db
    .prepare('SELECT id, idempotency_key, amount, method, status, receipt_no, confirmed_at FROM payments WHERE case_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(row.case_id) as
    | {
        id: string;
        idempotency_key: string;
        amount: number;
        method: string;
        status: string;
        receipt_no: string | null;
        confirmed_at: string | null;
      }
    | undefined;

  const receipt = payment?.status === 'paid'
    ? db.prepare('SELECT * FROM receipts WHERE payment_id = ?').get(payment.id)
    : null;

  const agentFirstName = row.agent_name ? row.agent_name.split(' ')[0] : 'Field agent';

  res.json({
    state: row.status !== 'pending' ? 'already_answered' : row.otp_verified ? 'ready' : 'otp_required',
    simulatedOtp: row.otp_verified ? null : row.otp_code,
    attemptsRemaining: Math.max(0, MAX_OTP_ATTEMPTS - row.attempts),
    verificationStatus: row.status,
    borrowerComment: row.borrower_comment,
    respondedAt: row.responded_at,
    maskedAccount: maskAccountId(row.account_id),
    maskedPhone: maskPhone(row.borrower_phone),
    borrowerFirstName: row.borrower_name.split(' ')[0],
    overdueAmount: row.overdue_amount,
    caseStatus: row.case_status,
    note: row.otp_verified
      ? {
          visitDate: row.note_created_at,
          agentFirstName,
          outcome: row.outcome,
          noteText: row.note_text,
          promiseDate: row.promise_date,
        }
      : null,
    payment: payment ?? null,
    receipt: receipt ?? null,
  });
});

const otpSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit OTP'),
});

borrowerRouter.post('/:token/verify-otp', (req, res) => {
  const parsed = otpSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Enter a valid 6-digit OTP' } });
    return;
  }

  const row = getVerificationByToken(String(req.params.token));
  if (!row) {
    res.status(404).json({ error: { code: 'TOKEN_INVALID', message: 'Verification link not found' } });
    return;
  }
  if (row.status === 'unconfirmed' || row.expires_at < new Date().toISOString()) {
    res.status(410).json({ error: { code: 'TOKEN_EXPIRED', message: 'This verification link has expired.' } });
    return;
  }
  if (row.attempts >= MAX_OTP_ATTEMPTS) {
    res.status(429).json({
      error: { code: 'OTP_LOCKED', message: 'Maximum OTP attempts exceeded. Contact support.' },
    });
    return;
  }

  if (parsed.data.otp !== row.otp_code) {
    const nextAttempts = row.attempts + 1;
    db.prepare('UPDATE verifications SET attempts = ? WHERE id = ?').run(nextAttempts, row.id);
    writeAuditLog({
      actorId: null,
      actorName: row.borrower_name,
      actorRole: 'borrower',
      action: 'BORROWER_OTP_FAILED',
      entityType: 'case',
      entityId: row.case_id,
      after: { verificationId: row.id, attempts: nextAttempts },
    });
    res.status(400).json({
      error: {
        code: 'OTP_INVALID',
        message: `Incorrect OTP. ${Math.max(0, MAX_OTP_ATTEMPTS - nextAttempts)} attempt(s) left.`,
      },
    });
    return;
  }

  db.prepare('UPDATE verifications SET otp_verified = 1 WHERE id = ?').run(row.id);
  writeAuditLog({
    actorId: null,
    actorName: row.borrower_name,
    actorRole: 'borrower',
    action: 'BORROWER_OTP_VERIFIED',
    entityType: 'case',
    entityId: row.case_id,
    after: { verificationId: row.id },
  });

  res.json({ ok: true });
});

const respondSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('confirm') }),
  z.object({
    action: z.literal('corrected'),
    comment: z.string().min(4, 'Please describe what is incorrect'),
  }),
  z.object({
    action: z.literal('denied'),
    comment: z.string().optional(),
  }),
  z.object({
    action: z.literal('paid_cash'),
    claimedAmount: z.coerce.number().positive('Enter the cash amount paid'),
    claimedDate: z.string().min(4, 'Select the date cash was paid'),
    claimedReference: z.string().optional(),
  }),
]);

borrowerRouter.post('/:token/respond', (req, res) => {
  const parsed = respondSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message || 'Invalid response' },
    });
    return;
  }

  const row = getVerificationByToken(String(req.params.token));
  if (!row) {
    res.status(404).json({ error: { code: 'TOKEN_INVALID', message: 'Verification link not found' } });
    return;
  }
  if (!row.otp_verified) {
    res.status(403).json({ error: { code: 'OTP_REQUIRED', message: 'Verify OTP before responding.' } });
    return;
  }
  if (row.status !== 'pending') {
    res.status(409).json({
      error: { code: 'ALREADY_ANSWERED', message: 'A response has already been recorded for this visit.' },
    });
    return;
  }

  const now = new Date().toISOString();
  const payload = parsed.data;

  try {
    db.transaction(() => {
      if (payload.action === 'confirm') {
        assertTransition(row.case_status, 'verified');
        db.prepare("UPDATE verifications SET status = 'confirmed', responded_at = ? WHERE id = ?").run(now, row.id);
        db.prepare(
          `UPDATE notes
           SET confirmed_for_learning = 1,
               eligible_for_learning = 1,
               eligible_for_sentiment = 1,
               eligible_for_ranking = 1
           WHERE id = ?`
        ).run(row.note_id);
        db.prepare('UPDATE cases SET status = ?, updated_at = ? WHERE id = ?').run('verified', now, row.case_id);

        if (row.promise_date) {
          db.prepare(
            `INSERT INTO promises (id, case_id, promised_amount, due_date, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, 'open', ?, ?)`
          ).run(crypto.randomUUID(), row.case_id, row.overdue_amount, row.promise_date, now, now);
        }

        writeAuditLog({
          actorId: null,
          actorName: row.borrower_name,
          actorRole: 'borrower',
          action: 'BORROWER_CONFIRMED_NOTE',
          entityType: 'case',
          entityId: row.case_id,
          before: { status: row.case_status },
          after: { status: 'verified', eligible_for_learning: true },
        });
      } else {
        assertTransition(row.case_status, 'paused');
        const comment =
          payload.action === 'corrected'
            ? payload.comment.trim()
            : payload.action === 'denied'
              ? payload.comment?.trim() || 'Borrower denied that this interaction occurred as recorded.'
              : `Borrower reports paying ₹${payload.claimedAmount.toLocaleString('en-IN')} cash on ${payload.claimedDate}${payload.claimedReference ? ` (Ref: ${payload.claimedReference})` : ''}.`;

        db.prepare(
          `UPDATE verifications
           SET status = ?, borrower_comment = ?, claimed_amount = ?, claimed_date = ?, claimed_reference = ?, responded_at = ?
           WHERE id = ?`
        ).run(
          payload.action,
          comment,
          payload.action === 'paid_cash' ? payload.claimedAmount : null,
          payload.action === 'paid_cash' ? payload.claimedDate : null,
          payload.action === 'paid_cash' ? payload.claimedReference || null : null,
          now,
          row.id
        );

        db.prepare(
          `UPDATE notes
           SET confirmed_for_learning = 0,
               eligible_for_learning = 0,
               eligible_for_sentiment = 0,
               eligible_for_ranking = 0
           WHERE id = ?`
        ).run(row.note_id);

        db.prepare('UPDATE cases SET status = ?, updated_at = ? WHERE id = ?').run('paused', now, row.case_id);

        db.prepare(
          `INSERT INTO disputes (id, case_id, verification_id, mismatch_type, reason, borrower_statement, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`
        ).run(crypto.randomUUID(), row.case_id, row.id, payload.action, payload.action, comment, now);

        writeAuditLog({
          actorId: null,
          actorName: row.borrower_name,
          actorRole: 'borrower',
          action: 'BORROWER_MISMATCH_PAUSED',
          entityType: 'case',
          entityId: row.case_id,
          before: { status: row.case_status },
          after: { status: 'paused', mismatchType: payload.action },
        });
      }
    })();

    res.json({ ok: true, action: payload.action });
  } catch (err) {
    res.status(400).json({
      error: { code: 'RESPOND_ERROR', message: err instanceof Error ? err.message : 'Unable to save response' },
    });
  }
});

const promiseSchema = z.object({
  dueDate: z.string().min(4, 'Select a promise date'),
  amount: z.coerce.number().positive().optional(),
});

borrowerRouter.post('/:token/promise', (req, res) => {
  const parsed = promiseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Valid promise date is required' } });
    return;
  }

  const row = getVerificationByToken(String(req.params.token));
  if (!row || !row.otp_verified || row.status !== 'confirmed') {
    res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Confirm the visit note before setting a promise' } });
    return;
  }

  const now = new Date().toISOString();
  const amount = parsed.data.amount || row.overdue_amount;

  try {
    if (row.case_status !== 'promised') {
      assertTransition(row.case_status, 'promised');
    }
    db.transaction(() => {
      db.prepare(
        `INSERT INTO promises (id, case_id, promised_amount, due_date, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'open', ?, ?)`
      ).run(crypto.randomUUID(), row.case_id, amount, parsed.data.dueDate, now, now);

      db.prepare("UPDATE cases SET status = 'promised', updated_at = ? WHERE id = ?").run(now, row.case_id);
      writeAuditLog({
        actorId: null,
        actorName: row.borrower_name,
        actorRole: 'borrower',
        action: 'BORROWER_PROMISE_SET',
        entityType: 'case',
        entityId: row.case_id,
        after: { dueDate: parsed.data.dueDate, amount },
      });
    })();
    res.status(201).json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: { code: 'PROMISE_ERROR', message: err instanceof Error ? err.message : 'Failed' } });
  }
});

borrowerRouter.post('/:token/payment', (req, res) => {
  const row = getVerificationByToken(String(req.params.token));
  if (!row || !row.otp_verified || row.status !== 'confirmed') {
    res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Confirm the visit note before initiating payment' } });
    return;
  }

  const amount = Number(req.body?.amount || row.overdue_amount);
  const existing = db
    .prepare("SELECT * FROM payments WHERE case_id = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 1")
    .get(row.case_id) as { id: string; idempotency_key: string; amount: number; status: string } | undefined;

  if (existing) {
    res.json({ paymentId: existing.id, idempotencyKey: existing.idempotency_key, amount: existing.amount, status: existing.status });
    return;
  }

  const paymentId = crypto.randomUUID();
  const idempotencyKey = `bor-${row.case_id}-${crypto.randomBytes(4).toString('hex')}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO payments (id, case_id, idempotency_key, amount, method, status, created_at)
     VALUES (?, ?, ?, ?, 'link', 'pending', ?)`
  ).run(paymentId, row.case_id, idempotencyKey, amount, now);

  writeAuditLog({
    actorId: null,
    actorName: row.borrower_name,
    actorRole: 'borrower',
    action: 'BORROWER_PAYMENT_INITIATED',
    entityType: 'case',
    entityId: row.case_id,
    after: { paymentId, idempotencyKey, amount, status: 'pending' },
  });

  res.status(201).json({ paymentId, idempotencyKey, amount, status: 'pending' });
});

// Dev-only gateway confirm wrapper scoped to this borrower token
borrowerRouter.post('/:token/simulate-gateway', (req, res) => {
  const row = getVerificationByToken(String(req.params.token));
  if (!row || !row.otp_verified) {
    res.status(403).json({ error: { code: 'FORBIDDEN', message: 'OTP verification required' } });
    return;
  }
  const idempotencyKey = typeof req.body?.idempotencyKey === 'string' ? req.body.idempotencyKey : '';
  const outcome = req.body?.outcome === 'failed' ? 'failed' : 'paid';
  if (!idempotencyKey) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'idempotencyKey is required' } });
    return;
  }

  const owned = db
    .prepare('SELECT id FROM payments WHERE idempotency_key = ? AND case_id = ?')
    .get(idempotencyKey, row.case_id);
  if (!owned) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Payment not found for this case' } });
    return;
  }

  try {
    const result = confirmPaymentIdempotent(idempotencyKey, outcome, {
      id: null,
      name: 'Mock Payment Gateway',
      role: 'gateway',
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: { code: 'GATEWAY_ERROR', message: err instanceof Error ? err.message : 'Gateway error' } });
  }
});
