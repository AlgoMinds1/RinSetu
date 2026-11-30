import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { checkContactHours } from '../services/compliance.js';
import { getLatestRulesConfig } from '../services/scoring.js';
import { assertTransition, type CaseStatus } from '../services/stateMachine.js';
import { writeAuditLog } from '../utils/audit.js';
import { haversineKm } from '../utils/geo.js';
import { maskPhone } from '../utils/masking.js';

export const agentRouter = Router();
agentRouter.use(requireAuth, requireRole('agent'));

agentRouter.get('/worklist', (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize || 12)));
  const risk = typeof req.query.risk === 'string' ? req.query.risk : '';
  const bucket = typeof req.query.bucket === 'string' ? req.query.bucket : '';
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

  const where: string[] = ['c.assigned_agent_id = ?', "c.status NOT IN ('closed')"];
  const params: unknown[] = [req.user!.id];

  if (status) {
    where.push('c.status = ?');
    params.push(status);
  }
  if (bucket) {
    where.push('c.bucket = ?');
    params.push(bucket);
  }
  if (risk === 'high') where.push('c.risk_score >= 70');
  else if (risk === 'medium') where.push('c.risk_score >= 40 AND c.risk_score < 70');
  else if (risk === 'low') where.push('c.risk_score < 40');
  if (q) {
    where.push('(LOWER(c.account_id) LIKE ? OR LOWER(b.full_name) LIKE ? OR c.pincode LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  const whereSql = `WHERE ${where.join(' AND ')}`;
  const totalRow = db
    .prepare(`SELECT COUNT(*) AS count FROM cases c JOIN borrowers b ON b.id = c.borrower_id ${whereSql}`)
    .get(...params) as { count: number };

  const rows = db
    .prepare(
      `SELECT c.id, c.account_id, c.loan_type, c.overdue_amount, c.days_overdue, c.bucket,
              c.pincode, c.status, c.risk_score, c.risk_reasons_json,
              b.full_name AS borrower_name, b.phone AS borrower_phone, b.city
       FROM cases c
       JOIN borrowers b ON b.id = c.borrower_id
       ${whereSql}
       ORDER BY COALESCE(c.risk_score, 0) DESC, c.overdue_amount DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, (page - 1) * pageSize) as Array<{
    id: string;
    account_id: string;
    loan_type: string;
    overdue_amount: number;
    days_overdue: number;
    bucket: string;
    pincode: string;
    status: string;
    risk_score: number | null;
    risk_reasons_json: string | null;
    borrower_name: string;
    borrower_phone: string;
    city: string;
  }>;

  res.json({
    data: rows.map((r) => ({
      ...r,
      borrower_phone: maskPhone(r.borrower_phone),
      risk_reasons: r.risk_reasons_json ? (JSON.parse(r.risk_reasons_json) as string[]) : [],
    })),
    page,
    pageSize,
    total: totalRow.count,
  });
});

agentRouter.get('/map', (req, res) => {
  const rows = db
    .prepare(
      `SELECT c.id, c.account_id, c.overdue_amount, c.status, c.risk_score, c.pincode,
              b.full_name AS borrower_name, b.address AS borrower_address,
              p.lat, p.lng
       FROM cases c
       JOIN borrowers b ON b.id = c.borrower_id
       LEFT JOIN pincode_table p ON p.pincode = c.pincode
       WHERE c.assigned_agent_id = ? AND c.status NOT IN ('paid','closed')
       ORDER BY COALESCE(c.risk_score, 0) DESC`
    )
    .all(req.user!.id);
  res.json({ data: rows });
});

agentRouter.get('/activity', (req, res) => {
  const visits = db
    .prepare(
      `SELECT v.*, c.account_id, b.full_name AS borrower_name
       FROM visits v
       JOIN cases c ON c.id = v.case_id
       JOIN borrowers b ON b.id = c.borrower_id
       WHERE v.agent_id = ? ORDER BY v.checked_in_at DESC LIMIT 20`
    )
    .all(req.user!.id);

  const notes = db
    .prepare(
      `SELECT n.*, c.account_id, b.full_name AS borrower_name
       FROM notes n
       JOIN cases c ON c.id = n.case_id
       JOIN borrowers b ON b.id = c.borrower_id
       WHERE n.agent_id = ? ORDER BY n.created_at DESC LIMIT 20`
    )
    .all(req.user!.id);

  const promises = db
    .prepare(
      `SELECT p.*, c.account_id, b.full_name AS borrower_name
       FROM promises p
       JOIN cases c ON c.id = p.case_id
       JOIN borrowers b ON b.id = c.borrower_id
       WHERE p.agent_id = ? ORDER BY p.due_date ASC LIMIT 20`
    )
    .all(req.user!.id);

  res.json({ visits, notes, promises });
});

agentRouter.get('/profile', (req, res) => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayIso = todayStart.toISOString();

  const stats = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM cases WHERE assigned_agent_id = ? AND status NOT IN ('paid','closed')) AS open_cases,
        (SELECT COUNT(*) FROM visits WHERE agent_id = ? AND checked_in_at >= ?) AS visits_today,
        (SELECT COUNT(*) FROM cases WHERE assigned_agent_id = ? AND status = 'paid') AS paid_cases,
        (SELECT COALESCE(SUM(overdue_amount), 0) FROM cases WHERE assigned_agent_id = ? AND status = 'paid') AS collected_amount,
        (SELECT home_pincode FROM users WHERE id = ?) AS home_pincode`
    )
    .get(req.user!.id, req.user!.id, todayIso, req.user!.id, req.user!.id, req.user!.id);

  res.json({ profile: { ...req.user, ...(stats as object) } });
});

const checkinSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracy: z.number().nonnegative().optional(),
});

agentRouter.post('/cases/:id/checkin', (req, res) => {
  const parsed = checkinSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Valid GPS coordinates are required' } });
    return;
  }

  const caseId = String(req.params.id);
  const c = db
    .prepare(
      `SELECT c.id, c.status, c.assigned_agent_id, c.pincode, p.lat AS pin_lat, p.lng AS pin_lng
       FROM cases c LEFT JOIN pincode_table p ON p.pincode = c.pincode WHERE c.id = ?`
    )
    .get(caseId) as
    | { id: string; status: CaseStatus; assigned_agent_id: string | null; pincode: string; pin_lat: number | null; pin_lng: number | null }
    | undefined;

  if (!c) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Case not found' } });
    return;
  }
  if (c.assigned_agent_id !== req.user!.id) {
    res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You are not assigned to this case' } });
    return;
  }

  const compliance = checkContactHours(req.user!, c.id, 'visit');
  if (!compliance.allowed) {
    res.status(403).json({ error: { code: 'COMPLIANCE_BLOCKED', message: compliance.reason! } });
    return;
  }

  const rules = getLatestRulesConfig();
  let distanceKm: number | null = null;
  let distanceFlagged = 0;
  if (c.pin_lat && c.pin_lng) {
    distanceKm = Number(haversineKm(parsed.data.lat, parsed.data.lng, c.pin_lat, c.pin_lng).toFixed(2));
    if (distanceKm > rules.distance_threshold_km) {
      distanceFlagged = 1;
    }
  }

  try {
    assertTransition(c.status, 'visited');
    const visitId = crypto.randomUUID();
    const now = new Date().toISOString();

    db.transaction(() => {
      db.prepare(
        `INSERT INTO visits (id, case_id, agent_id, lat, lng, accuracy, distance_km, distance_flagged, checked_in_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        visitId,
        c.id,
        req.user!.id,
        parsed.data.lat,
        parsed.data.lng,
        parsed.data.accuracy ?? null,
        distanceKm,
        distanceFlagged,
        now
      );

      db.prepare('UPDATE cases SET status = ?, updated_at = ? WHERE id = ?').run('visited', now, c.id);

      writeAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        action: 'AGENT_CHECKIN',
        entityType: 'case',
        entityId: c.id,
        before: { status: c.status },
        after: { status: 'visited', visitId, distanceKm, distanceFlagged },
      });
    })();

    res.status(201).json({ ok: true, visitId, distanceKm, distanceFlagged });
  } catch (err) {
    res.status(400).json({ error: { code: 'CHECKIN_ERROR', message: err instanceof Error ? err.message : 'Check-in failed' } });
  }
});

const noteSchema = z.object({
  note_text: z.string().min(5, 'Visit note must be at least 5 characters'),
  outcome: z.enum(['met', 'not_home', 'refused', 'paid_cash']),
  promise_date: z.string().optional().nullable(),
  promised_amount: z.coerce.number().positive().optional().nullable(),
});

agentRouter.post('/cases/:id/note', (req, res) => {
  const parsed = noteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message || 'Invalid note input' },
    });
    return;
  }

  const caseId = String(req.params.id);
  const c = db
    .prepare(
      `SELECT c.id, c.account_id, c.status, c.assigned_agent_id, c.overdue_amount, b.phone AS borrower_phone
       FROM cases c JOIN borrowers b ON b.id = c.borrower_id WHERE c.id = ?`
    )
    .get(caseId) as
    | {
        id: string;
        account_id: string;
        status: CaseStatus;
        assigned_agent_id: string | null;
        overdue_amount: number;
        borrower_phone: string;
      }
    | undefined;

  if (!c) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Case not found' } });
    return;
  }
  if (c.assigned_agent_id !== req.user!.id) {
    res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You are not assigned to this case' } });
    return;
  }

  const latestVisit = db
    .prepare('SELECT id FROM visits WHERE case_id = ? AND agent_id = ? ORDER BY checked_in_at DESC LIMIT 1')
    .get(c.id, req.user!.id) as { id: string } | undefined;

  try {
    assertTransition(c.status, 'noted');
    const rules = getLatestRulesConfig();
    const now = new Date();
    const nowIso = now.toISOString();
    const expiresAt = new Date(now.getTime() + rules.link_expiry_hours * 3600_000).toISOString();
    const noteId = crypto.randomUUID();
    const verificationId = crypto.randomUUID();
    const token = crypto.randomBytes(8).toString('hex');
    const otpCode = String(100000 + Math.floor(Math.random() * 900000));

    db.transaction(() => {
      db.prepare(
        `INSERT INTO notes (id, case_id, visit_id, agent_id, note_text, outcome, promise_date, confirmed_for_learning, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`
      ).run(
        noteId,
        c.id,
        latestVisit?.id ?? null,
        req.user!.id,
        parsed.data.note_text.trim(),
        parsed.data.outcome,
        parsed.data.promise_date || null,
        nowIso
      );

      db.prepare(
        `INSERT INTO verifications (id, case_id, note_id, token, otp_code, otp_verified, attempts, status, expires_at, created_at)
         VALUES (?, ?, ?, ?, ?, 0, 0, 'pending', ?, ?)`
      ).run(verificationId, c.id, noteId, token, otpCode, expiresAt, nowIso);

      db.prepare('UPDATE cases SET status = ?, updated_at = ? WHERE id = ?').run('noted', nowIso, c.id);

      const compliance = checkContactHours(req.user!, c.id, 'message');
      db.prepare(
        `INSERT INTO messages_simulated (id, case_id, channel, type, recipient_masked, body, verification_token, otp_code, status, created_at)
         VALUES (?, ?, 'sms', 'verification', ?, ?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        c.id,
        maskPhone(c.borrower_phone),
        `Verify visit note for ${c.account_id}: open /b/${token} and enter OTP ${otpCode}.`,
        token,
        otpCode,
        compliance.allowed ? 'sent' : 'blocked_quiet_hours',
        nowIso
      );

      if (parsed.data.outcome === 'paid_cash') {
        db.prepare(
          `INSERT INTO payments (id, case_id, idempotency_key, amount, method, status, created_at)
           VALUES (?, ?, ?, ?, 'cash', 'pending', ?)`
        ).run(crypto.randomUUID(), c.id, `cash-${noteId}`, parsed.data.promised_amount || c.overdue_amount, nowIso);
      }

      writeAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        action: 'VISIT_NOTE_SAVED',
        entityType: 'case',
        entityId: c.id,
        before: { status: c.status },
        after: { status: 'noted', noteId, outcome: parsed.data.outcome, verificationToken: token },
      });
    })();

    res.status(201).json({ ok: true, noteId, verificationToken: token, otpCode });
  } catch (err) {
    res.status(400).json({ error: { code: 'NOTE_ERROR', message: err instanceof Error ? err.message : 'Unable to save note' } });
  }
});

agentRouter.post('/cases/:id/payment-link', (req, res) => {
  const caseId = String(req.params.id);
  const c = db
    .prepare(
      `SELECT c.id, c.account_id, c.overdue_amount, c.assigned_agent_id, b.phone AS borrower_phone
       FROM cases c JOIN borrowers b ON b.id = c.borrower_id WHERE c.id = ?`
    )
    .get(caseId) as
    | { id: string; account_id: string; overdue_amount: number; assigned_agent_id: string | null; borrower_phone: string }
    | undefined;

  if (!c) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Case not found' } });
    return;
  }
  if (c.assigned_agent_id !== req.user!.id) {
    res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You are not assigned to this case' } });
    return;
  }

  const amount = Number(req.body?.amount || c.overdue_amount);
  const paymentId = crypto.randomUUID();
  const idempotencyKey = `link-${c.id}-${Date.now()}`;
  const now = new Date().toISOString();
  const compliance = checkContactHours(req.user!, c.id, 'message');

  db.transaction(() => {
    db.prepare(
      `INSERT INTO payments (id, case_id, idempotency_key, amount, method, status, created_at)
       VALUES (?, ?, ?, ?, 'link', 'pending', ?)`
    ).run(paymentId, c.id, idempotencyKey, amount, now);

    db.prepare(
      `INSERT INTO messages_simulated (id, case_id, channel, type, recipient_masked, body, status, created_at)
       VALUES (?, ?, 'whatsapp', 'payment_link', ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      c.id,
      maskPhone(c.borrower_phone),
      `Payment link (simulated) for ${c.account_id}: ₹${Math.round(amount).toLocaleString('en-IN')} pending gateway confirmation.`,
      compliance.allowed ? 'sent' : 'blocked_quiet_hours',
      now
    );

    writeAuditLog({
      actorId: req.user!.id,
      actorName: req.user!.name,
      actorRole: req.user!.role,
      action: 'PAYMENT_LINK_CREATED',
      entityType: 'case',
      entityId: c.id,
      after: { paymentId, amount, method: 'link', status: 'pending' },
    });
  })();

  res.status(201).json({ ok: true, paymentId, idempotencyKey, amount });
});
