import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { db } from '../db/index.js';
import { checkContactHours } from '../services/compliance.js';
import { confirmPaymentIdempotent } from '../services/payments.js';
import { scoringService } from '../services/scoring.js';
import { assertTransition, canTransition } from '../services/stateMachine.js';
import { maskAuditObject, sanitizeCsvCell } from '../utils/auditMask.js';
import { maskAccountId, maskPhone } from '../utils/masking.js';

test('state machine enforces legal transitions', () => {
  assert.equal(canTransition('new', 'scored'), true);
  assert.equal(canTransition('new', 'paid'), false);
  assert.equal(canTransition('visited', 'noted'), true);
  assert.equal(canTransition('noted', 'verified'), true);
  assert.equal(canTransition('noted', 'paused'), true);
  assert.equal(canTransition('closed', 'assigned'), false);
  assert.throws(() => assertTransition('new', 'paid'), /Illegal case status transition/);
});

test('scoring service computes bounded score, reasons, and channel', async () => {
  const highRisk = await scoringService.scoreCase({
    daysOverdue: 95,
    overdueAmount: 75000,
    missedEmis: 4,
    brokenPromisesCount: 2,
  });
  assert.ok(highRisk.score >= 70 && highRisk.score <= 100);
  assert.equal(highRisk.channel, 'field');
  assert.equal(highRisk.isDefaultFlagged, true);
  assert.ok(highRisk.reasons.length >= 2);

  const lowRisk = await scoringService.scoreCase({
    daysOverdue: 10,
    overdueAmount: 3000,
    missedEmis: 1,
    brokenPromisesCount: 0,
  });
  assert.ok(lowRisk.score >= 1 && lowRisk.score < 55);
  assert.equal(lowRisk.channel, 'digital');
  assert.equal(lowRisk.isDefaultFlagged, false);
});

test('compliance hours blocks outside configured window and allows inside', () => {
  const allowedTime = new Date('2026-11-30T11:30:00');
  const blockedTime = new Date('2026-11-30T22:30:00');

  const ok = checkContactHours({ id: 'test', name: 'Tester', role: 'agent' }, 'case-test', 'visit', allowedTime);
  assert.equal(ok.allowed, true);

  const blocked = checkContactHours({ id: 'test', name: 'Tester', role: 'agent' }, 'case-test', 'visit', blockedTime);
  assert.equal(blocked.allowed, false);
  assert.match(blocked.reason || '', /outside permitted contact hours/);
});

test('masking and CSV formula-injection helpers sanitize sensitive values', () => {
  assert.equal(maskPhone('9820110001'), '98****0001');
  assert.equal(maskAccountId('LN20260001'), 'LN****0001');

  const masked = maskAuditObject({
    phone: '9820110001',
    account_id: 'LN20260001',
    otp_code: '123456',
    safe: 'ok',
  }) as Record<string, unknown>;

  assert.equal(masked.phone, '98****0001');
  assert.equal(masked.account_id, 'LN****0001');
  assert.equal(masked.otp_code, '[REDACTED]');
  assert.equal(masked.safe, 'ok');

  assert.equal(sanitizeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(sanitizeCsvCell('+123'), "'+123");
  assert.equal(sanitizeCsvCell('@SUM(A1)'), "'@SUM(A1)");
});

test('payment gateway confirm is idempotent and creates a single receipt', () => {
  const anyCase = db.prepare("SELECT id FROM cases WHERE status IN ('assigned','verified','promised') LIMIT 1").get() as { id: string } | undefined;
  assert.ok(anyCase, 'Seeded case required for payment idempotency test');

  const paymentId = crypto.randomUUID();
  const idemKey = `unit-idem-${crypto.randomBytes(4).toString('hex')}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO payments (id, case_id, idempotency_key, amount, method, status, created_at)
     VALUES (?, ?, ?, 5000, 'link', 'pending', ?)`
  ).run(paymentId, anyCase.id, idemKey, now);

  const first = confirmPaymentIdempotent(idemKey, 'paid', { id: null, name: 'Test Gateway', role: 'gateway' });
  assert.equal(first.alreadyConfirmed, false);
  assert.equal(first.payment.status, 'paid');
  assert.ok(first.receipt?.receipt_no);

  const second = confirmPaymentIdempotent(idemKey, 'paid', { id: null, name: 'Test Gateway', role: 'gateway' });
  assert.equal(second.alreadyConfirmed, true);
  assert.equal(second.receipt?.receipt_no, first.receipt?.receipt_no);

  const receiptCount = (
    db.prepare('SELECT COUNT(*) AS c FROM receipts WHERE payment_id = ?').get(paymentId) as { c: number }
  ).c;
  assert.equal(receiptCount, 1);
});
