import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { syncBrokenPromises } from '../services/promises.js';
import { getLatestRulesConfig } from '../services/scoring.js';
import { assertTransition, type CaseStatus } from '../services/stateMachine.js';
import { writeAuditLog } from '../utils/audit.js';
import { maskPhone } from '../utils/masking.js';

export const analyticsRouter = Router();
analyticsRouter.use(requireAuth);

analyticsRouter.get('/manager-overview', requireRole('l2_manager', 'l1_manager'), async (_req, res) => {
  await syncBrokenPromises();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayIso = todayStart.toISOString();

  const monthStart = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1).toISOString();

  const openCases = (
    db.prepare("SELECT COUNT(*) AS c FROM cases WHERE status NOT IN ('paid','closed')").get() as { c: number }
  ).c;
  const visitsToday = (
    db.prepare('SELECT COUNT(*) AS c FROM visits WHERE checked_in_at >= ?').get(todayIso) as { c: number }
  ).c;
  const promisesDue = (
    db.prepare("SELECT COUNT(*) AS c FROM promises WHERE status IN ('open','due')").get() as { c: number }
  ).c;
  const openDisputes = (
    db.prepare("SELECT COUNT(*) AS c FROM disputes WHERE status IN ('open','in_review')").get() as { c: number }
  ).c;
  const collectedThisMonth = (
    db
      .prepare("SELECT COALESCE(SUM(amount), 0) AS s FROM payments WHERE status = 'paid' AND confirmed_at >= ?")
      .get(monthStart) as { s: number }
  ).s;

  const ageingBuckets = db
    .prepare(
      `SELECT bucket, COUNT(*) AS count, COALESCE(SUM(overdue_amount), 0) AS amount
       FROM cases GROUP BY bucket ORDER BY bucket ASC`
    )
    .all();

  const recentActivity = db
    .prepare('SELECT id, actor_name, actor_role, action, entity_type, entity_id, created_at FROM audit_log ORDER BY created_at DESC LIMIT 12')
    .all();

  res.json({
    stats: { openCases, visitsToday, promisesDue, openDisputes, collectedThisMonth },
    ageingBuckets,
    recentActivity,
  });
});

analyticsRouter.get('/team', requireRole('l2_manager', 'l1_manager'), (_req, res) => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayIso = todayStart.toISOString();

  const rows = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.home_pincode,
              (SELECT COUNT(*) FROM cases c WHERE c.assigned_agent_id = u.id AND c.status NOT IN ('paid','closed')) AS open_cases,
              (SELECT COUNT(*) FROM visits v WHERE v.agent_id = u.id AND v.checked_in_at >= ?) AS visits_today,
              (SELECT COUNT(*) FROM verifications ver JOIN notes n ON n.id = ver.note_id WHERE n.agent_id = u.id AND ver.status = 'confirmed') AS confirmed_notes,
              (SELECT COUNT(*) FROM verifications ver JOIN notes n ON n.id = ver.note_id WHERE n.agent_id = u.id AND ver.status != 'pending') AS total_verified_attempts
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
    open_cases: number;
    visits_today: number;
    confirmed_notes: number;
    total_verified_attempts: number;
  }>;

  res.json({
    data: rows.map((r) => ({
      ...r,
      phone: maskPhone(r.phone),
      confirmation_rate:
        r.total_verified_attempts > 0 ? Math.round((r.confirmed_notes / r.total_verified_attempts) * 100) : null,
    })),
  });
});

analyticsRouter.get('/visits-map', requireRole('l2_manager', 'l1_manager'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT v.id, v.case_id, v.lat, v.lng, v.distance_km, v.distance_flagged, v.checked_in_at,
              c.account_id, c.pincode, b.full_name AS borrower_name, u.name AS agent_name
       FROM visits v
       JOIN cases c ON c.id = v.case_id
       JOIN borrowers b ON b.id = c.borrower_id
       LEFT JOIN users u ON u.id = v.agent_id
       WHERE v.lat IS NOT NULL AND v.lng IS NOT NULL
       ORDER BY v.checked_in_at DESC
       LIMIT 100`
    )
    .all();

  res.json({ data: rows });
});

analyticsRouter.get('/escalations', requireRole('l1_manager'), async (req, res) => {
  await syncBrokenPromises();
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 15)));

  const totalRow = db
    .prepare("SELECT COUNT(*) AS count FROM cases WHERE status = 'escalated'")
    .get() as { count: number };

  const rows = db
    .prepare(
      `SELECT c.id, c.account_id, c.overdue_amount, c.days_overdue, c.broken_promises_count, c.risk_score, c.pincode, c.updated_at,
              b.full_name AS borrower_name, u.name AS agent_name
       FROM cases c
       JOIN borrowers b ON b.id = c.borrower_id
       LEFT JOIN users u ON u.id = c.assigned_agent_id
       WHERE c.status = 'escalated'
       ORDER BY COALESCE(c.risk_score, 0) DESC, c.updated_at DESC
       LIMIT ? OFFSET ?`
    )
    .all(pageSize, (page - 1) * pageSize);

  const agents = db
    .prepare("SELECT id, name, home_pincode FROM users WHERE role = 'agent' AND status = 'active' ORDER BY name ASC")
    .all();

  res.json({ data: rows, agents, page, pageSize, total: totalRow.count });
});

const escalationResolveSchema = z.object({
  action: z.enum(['reassign', 'close']),
  reason: z.string().min(4, 'Reason is required'),
  agentId: z.string().optional(),
});

analyticsRouter.post('/escalations/:caseId/resolve', requireRole('l1_manager'), (req, res) => {
  const parsed = escalationResolveSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message || 'Invalid input' } });
    return;
  }

  const caseId = String(req.params.caseId);
  const c = db.prepare('SELECT id, status, assigned_agent_id FROM cases WHERE id = ?').get(caseId) as
    | { id: string; status: CaseStatus; assigned_agent_id: string | null }
    | undefined;

  if (!c) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Case not found' } });
    return;
  }

  const now = new Date().toISOString();
  const nextStatus: CaseStatus = parsed.data.action === 'close' ? 'closed' : 'assigned';

  try {
    assertTransition(c.status, nextStatus);
    db.transaction(() => {
      if (parsed.data.action === 'reassign') {
        if (!parsed.data.agentId) throw new Error('Select an agent to reassign');
        db.prepare('UPDATE assignments SET active = 0 WHERE case_id = ?').run(c.id);
        db.prepare(
          `INSERT INTO assignments (id, case_id, agent_id, assigned_by, reason, active, created_at)
           VALUES (?, ?, ?, ?, ?, 1, ?)`
        ).run(crypto.randomUUID(), c.id, parsed.data.agentId, req.user!.id, parsed.data.reason.trim(), now);
        db.prepare('UPDATE cases SET status = ?, assigned_agent_id = ?, updated_at = ? WHERE id = ?').run(
          'assigned',
          parsed.data.agentId,
          now,
          c.id
        );
      } else {
        db.prepare("UPDATE cases SET status = 'closed', updated_at = ? WHERE id = ?").run(now, c.id);
      }

      writeAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        action: 'ESCALATION_RESOLVED',
        entityType: 'case',
        entityId: c.id,
        before: { status: c.status },
        after: { status: nextStatus, reason: parsed.data.reason.trim() },
      });
    })();
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: { code: 'RESOLVE_ERROR', message: err instanceof Error ? err.message : 'Failed' } });
  }
});

// View-only Executive Dashboard endpoint (no write routes for executive role)
analyticsRouter.get('/executive', requireRole('executive', 'l1_manager'), async (req, res) => {
  await syncBrokenPromises();

  const range = typeof req.query.range === 'string' ? req.query.range : '30d';
  const daysBack = range === '7d' ? 7 : range === '90d' ? 90 : range === 'all' ? 3650 : 30;
  const sinceIso = new Date(Date.now() - daysBack * 86400_000).toISOString();

  const totals = db
    .prepare(
      `SELECT COUNT(*) AS total_cases,
              SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid_cases,
              COALESCE(SUM(overdue_amount), 0) AS total_overdue,
              COALESCE(SUM(CASE WHEN status = 'paid' THEN overdue_amount ELSE 0 END), 0) AS collected_amount
       FROM cases WHERE created_at >= ?`
    )
    .get(sinceIso) as {
    total_cases: number;
    paid_cases: number;
    total_overdue: number;
    collected_amount: number;
  };

  const rules = getLatestRulesConfig();
  const visitCount = (
    db.prepare('SELECT COUNT(*) AS c FROM visits WHERE checked_in_at >= ?').get(sinceIso) as { c: number }
  ).c;
  const digitalCount = (
    db.prepare("SELECT COUNT(*) AS c FROM messages_simulated WHERE created_at >= ? AND status = 'sent'").get(sinceIso) as {
      c: number;
    }
  ).c;

  const estimatedTotalCost = visitCount * rules.cost_per_visit_inr + digitalCount * rules.cost_per_digital_inr;
  const paidCount = Math.max(1, totals.paid_cases || 0);
  const costPerRecovery = totals.paid_cases > 0 ? Math.round(estimatedTotalCost / paidCount) : 0;
  const collectionRate =
    totals.total_overdue > 0 ? Number(((totals.collected_amount / totals.total_overdue) * 100).toFixed(1)) : 0;

  const ageingBuckets = db
    .prepare(
      `SELECT bucket, COUNT(*) AS cases, COALESCE(SUM(overdue_amount), 0) AS amount
       FROM cases WHERE created_at >= ? GROUP BY bucket ORDER BY bucket ASC`
    )
    .all(sinceIso);

  const agentPerformance = db
    .prepare(
      `SELECT u.name,
              COUNT(c.id) AS assigned,
              SUM(CASE WHEN c.status = 'paid' THEN 1 ELSE 0 END) AS paid,
              COALESCE(SUM(CASE WHEN c.status = 'paid' THEN c.overdue_amount ELSE 0 END), 0) AS collected
       FROM users u
       LEFT JOIN cases c ON c.assigned_agent_id = u.id AND c.created_at >= ?
       WHERE u.role = 'agent' AND u.status = 'active'
       GROUP BY u.id, u.name
       ORDER BY collected DESC`
    )
    .all(sinceIso);

  const fieldActivity = db
    .prepare(
      `SELECT substr(checked_in_at, 1, 10) AS day, COUNT(*) AS visits
       FROM visits WHERE checked_in_at >= ?
       GROUP BY substr(checked_in_at, 1, 10)
       ORDER BY day ASC LIMIT 14`
    )
    .all(sinceIso);

  const regionTable = db
    .prepare(
      `SELECT b.city, COUNT(*) AS total_cases,
              SUM(CASE WHEN c.status = 'paid' THEN 1 ELSE 0 END) AS paid_cases,
              COALESCE(SUM(c.overdue_amount), 0) AS overdue_amount,
              COALESCE(SUM(CASE WHEN c.status = 'paid' THEN c.overdue_amount ELSE 0 END), 0) AS collected_amount
       FROM cases c
       JOIN borrowers b ON b.id = c.borrower_id
       WHERE c.created_at >= ?
       GROUP BY b.city
       ORDER BY overdue_amount DESC`
    )
    .all(sinceIso);

  res.json({
    summary: {
      totalCases: totals.total_cases,
      paidCases: totals.paid_cases,
      totalOverdue: totals.total_overdue,
      collectedAmount: totals.collected_amount,
      collectionRate,
      costPerRecovery,
      costAssumptions: {
        costPerVisitInr: rules.cost_per_visit_inr,
        costPerDigitalInr: rules.cost_per_digital_inr,
      },
    },
    ageingBuckets,
    agentPerformance,
    fieldActivity,
    regionTable,
  });
});
