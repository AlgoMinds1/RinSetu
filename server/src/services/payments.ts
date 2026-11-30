import crypto from 'node:crypto';
import { db } from '../db/index.js';
import { assertTransition, type CaseStatus } from './stateMachine.js';
import { writeAuditLog } from '../utils/audit.js';
import { maskAccountId } from '../utils/masking.js';

export interface ConfirmPaymentResult {
  payment: {
    id: string;
    case_id: string;
    idempotency_key: string;
    amount: number;
    method: string;
    status: string;
    receipt_no: string | null;
    confirmed_at: string | null;
  };
  receipt: {
    id: string;
    payment_id: string;
    case_id: string;
    receipt_no: string;
    amount: number;
    masked_account: string;
    issued_at: string;
  } | null;
  alreadyConfirmed: boolean;
}

export function confirmPaymentIdempotent(
  idempotencyKey: string,
  outcome: 'paid' | 'failed',
  actor: { id?: string | null; name?: string | null; role: string }
): ConfirmPaymentResult {
  const payment = db
    .prepare('SELECT * FROM payments WHERE idempotency_key = ?')
    .get(idempotencyKey) as ConfirmPaymentResult['payment'] | undefined;

  if (!payment) {
    throw new Error('Payment record not found for idempotency key');
  }

  // Idempotent return if already paid
  if (payment.status === 'paid') {
    const existingReceipt = db
      .prepare('SELECT * FROM receipts WHERE payment_id = ?')
      .get(payment.id) as ConfirmPaymentResult['receipt'] | undefined;
    return { payment, receipt: existingReceipt ?? null, alreadyConfirmed: true };
  }

  const now = new Date().toISOString();

  if (outcome === 'failed') {
    db.transaction(() => {
      db.prepare("UPDATE payments SET status = 'failed', confirmed_at = ? WHERE id = ?").run(now, payment.id);
      writeAuditLog({
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: 'PAYMENT_GATEWAY_FAILED',
        entityType: 'case',
        entityId: payment.case_id,
        after: { paymentId: payment.id, idempotencyKey, amount: payment.amount },
      });
    })();
    const updated = db.prepare('SELECT * FROM payments WHERE id = ?').get(payment.id) as ConfirmPaymentResult['payment'];
    return { payment: updated, receipt: null, alreadyConfirmed: false };
  }

  const caseRow = db.prepare('SELECT id, account_id, status FROM cases WHERE id = ?').get(payment.case_id) as
    | { id: string; account_id: string; status: CaseStatus }
    | undefined;

  if (!caseRow) {
    throw new Error('Case not found');
  }

  if (caseRow.status !== 'paid') {
    assertTransition(caseRow.status, 'paid');
  }

  const receiptNo = `RCP-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
  const receiptId = crypto.randomUUID();
  const maskedAccount = maskAccountId(caseRow.account_id);

  db.transaction(() => {
    db.prepare("UPDATE payments SET status = 'paid', receipt_no = ?, confirmed_at = ? WHERE id = ?").run(
      receiptNo,
      now,
      payment.id
    );

    db.prepare(
      `INSERT INTO receipts (id, payment_id, case_id, receipt_no, amount, masked_account, issued_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(receiptId, payment.id, caseRow.id, receiptNo, payment.amount, maskedAccount, now);

    db.prepare("UPDATE cases SET status = 'paid', updated_at = ? WHERE id = ?").run(now, caseRow.id);
    db.prepare("UPDATE promises SET status = 'kept', updated_at = ? WHERE case_id = ? AND status IN ('open','due')").run(
      now,
      caseRow.id
    );

    writeAuditLog({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'PAYMENT_GATEWAY_CONFIRMED',
      entityType: 'case',
      entityId: caseRow.id,
      before: { status: caseRow.status, paymentStatus: payment.status },
      after: { status: 'paid', paymentId: payment.id, receiptNo, amount: payment.amount, idempotencyKey },
    });
  })();

  const updatedPayment = db
    .prepare('SELECT * FROM payments WHERE id = ?')
    .get(payment.id) as ConfirmPaymentResult['payment'];
  const receipt = db.prepare('SELECT * FROM receipts WHERE id = ?').get(receiptId) as ConfirmPaymentResult['receipt'];

  return { payment: updatedPayment, receipt, alreadyConfirmed: false };
}
