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

export const allocationRouter = Router();
allocationRouter.use(requireAuth, requireRole('l2_manager', 'l1_manager'));

interface AgentStatsRow {
  id: string;
  name: string;
  home_pincode: string | null;
  pin_lat: number | null;
  pin_lng: number | null;
  open_cases: number;
  paid_cases: number;
  total_cases: number;
}

function getActiveAgentsWithStats(): AgentStatsRow[] {
  return db
    .prepare(
      `SELECT u.id, u.name, u.home_pincode, p.lat AS pin_lat, p.lng AS pin_lng,
              (SELECT COUNT(*) FROM cases c WHERE c.assigned_agent_id = u.id AND c.status NOT IN ('paid','closed')) AS open_cases,
              (SELECT COUNT(*) FROM cases c WHERE c.assigned_agent_id = u.id AND c.status = 'paid') AS paid_cases,
              (SELECT COUNT(*) FROM cases c WHERE c.assigned_agent_id = u.id) AS total_cases
       FROM users u
       LEFT JOIN pincode_table p ON p.pincode = u.home_pincode
       WHERE u.role = 'agent' AND u.status = 'active'
       ORDER BY u.name ASC`
    )
    .all() as AgentStatsRow[];
}

function suggestAgentForCase(
  caseRow: { pincode: string; bucket: string; pin_lat: number | null; pin_lng: number | null },
  agents: AgentStatsRow[],
  rules: ReturnType<typeof getLatestRulesConfig>
) {
  const eligible = agents.filter((a) => a.open_cases < rules.agent_capacity_limit);
  const pool = eligible.length > 0 ? eligible : agents;
  if (pool.length === 0) return null;

  const scored = pool.map((agent) => {
    let pinScore = 25;
    let distanceKm: number | null = null;
    if (agent.home_pincode === caseRow.pincode) {
      pinScore = 100;
      distanceKm = 0;
    } else if (agent.pin_lat && agent.pin_lng && caseRow.pin_lat && caseRow.pin_lng) {
      distanceKm = Number(haversineKm(agent.pin_lat, agent.pin_lng, caseRow.pin_lat, caseRow.pin_lng).toFixed(1));
      pinScore = Math.max(10, Math.round(100 - distanceKm * 3.5));
    }

    const bucketScore = caseRow.bucket === '90+' || caseRow.bucket === '61-90' ? 90 : 80;
    const workloadScore = Math.max(
      0,
      Math.round(100 - (agent.open_cases / Math.max(1, rules.agent_capacity_limit)) * 100)
    );
    const perfRate = agent.total_cases > 0 ? (agent.paid_cases / agent.total_cases) * 100 : 50;
    const performanceScore = Math.min(100, Math.max(20, Math.round(perfRate * 1.5)));

    const totalScore = Math.round(
      pinScore * rules.alloc_weight_pin +
        bucketScore * rules.alloc_weight_bucket +
        workloadScore * rules.alloc_weight_workload +
        performanceScore * rules.alloc_weight_performance
    );

    return {
      id: agent.id,
      name: agent.name,
      score: totalScore,
      open_cases: agent.open_cases,
      capacity_limit: rules.agent_capacity_limit,
      distance_km: distanceKm,
      at_capacity: agent.open_cases >= rules.agent_capacity_limit,
      breakdown: {
        pin: { raw: pinScore, weight: rules.alloc_weight_pin },
        bucket: { raw: bucketScore, weight: rules.alloc_weight_bucket },
        workload: { raw: workloadScore, weight: rules.alloc_weight_workload },
        performance: { raw: performanceScore, weight: rules.alloc_weight_performance },
      },
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0];
}

allocationRouter.get('/queue', (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 15)));
  const bucket = typeof req.query.bucket === 'string' ? req.query.bucket : '';
  const risk = typeof req.query.risk === 'string' ? req.query.risk : '';
  const pincode = typeof req.query.pincode === 'string' ? req.query.pincode.trim() : '';
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

  const where: string[] = ["c.status = 'scored'"];
  const params: unknown[] = [];

  if (bucket) {
    where.push('c.bucket = ?');
    params.push(bucket);
  }
  if (pincode) {
    where.push('c.pincode = ?');
    params.push(pincode);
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
              c.pincode, c.status, c.risk_score, c.channel,
              b.full_name AS borrower_name, b.phone AS borrower_phone, b.city,
              p.lat AS pin_lat, p.lng AS pin_lng
       FROM cases c
       JOIN borrowers b ON b.id = c.borrower_id
       LEFT JOIN pincode_table p ON p.pincode = c.pincode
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
    channel: 'field' | 'digital' | null;
    borrower_name: string;
    borrower_phone: string;
    city: string;
    pin_lat: number | null;
    pin_lng: number | null;
  }>;

  const rules = getLatestRulesConfig();
  const agents = getActiveAgentsWithStats();

  const data = rows.map((row) => ({
    ...row,
    borrower_phone: maskPhone(row.borrower_phone),
    suggested_agent: suggestAgentForCase(row, agents, rules),
  }));

  res.json({
    data,
    agents: agents.map((a) => ({
      id: a.id,
      name: a.name,
      home_pincode: a.home_pincode,
      open_cases: a.open_cases,
      capacity_limit: rules.agent_capacity_limit,
    })),
    page,
    pageSize,
    total: totalRow.count,
  });
});

const assignSchema = z.object({
  caseIds: z.array(z.string().min(1)).min(1, 'Select at least one case'),
  agentId: z.string().min(1, 'Select an agent'),
  reason: z.string().optional(),
  isOverride: z.boolean().optional(),
  forceField: z.boolean().optional(),
});

allocationRouter.post('/assign', (req, res) => {
  const parsed = assignSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message || 'Invalid assignment request' },
    });
    return;
  }

  if (parsed.data.isOverride && (!parsed.data.reason || parsed.data.reason.trim().length < 3)) {
    res.status(400).json({
      error: { code: 'REASON_REQUIRED', message: 'A reason is required when overriding the suggested agent.' },
    });
    return;
  }

  const agent = db
    .prepare("SELECT id, name FROM users WHERE id = ? AND role = 'agent' AND status = 'active'")
    .get(parsed.data.agentId) as { id: string; name: string } | undefined;

  if (!agent) {
    res.status(404).json({ error: { code: 'AGENT_NOT_FOUND', message: 'Active agent not found' } });
    return;
  }

  const rules = getLatestRulesConfig();
  const currentOpen = (
    db
      .prepare("SELECT COUNT(*) AS count FROM cases WHERE assigned_agent_id = ? AND status NOT IN ('paid','closed')")
      .get(agent.id) as { count: number }
  ).count;

  if (currentOpen + parsed.data.caseIds.length > rules.agent_capacity_limit) {
    res.status(400).json({
      error: {
        code: 'CAPACITY_EXCEEDED',
        message: `${agent.name} has ${currentOpen}/${rules.agent_capacity_limit} open cases. Capacity limit reached.`,
      },
    });
    return;
  }

  const now = new Date().toISOString();
  const actor = req.user!;
  let assignedCount = 0;
  let digitalSkippedCount = 0;

  try {
    db.transaction(() => {
      for (const caseId of parsed.data.caseIds) {
        const c = db
          .prepare(
            `SELECT c.id, c.account_id, c.status, c.channel, c.overdue_amount, c.assigned_agent_id, b.phone AS borrower_phone
             FROM cases c JOIN borrowers b ON b.id = c.borrower_id WHERE c.id = ?`
          )
          .get(caseId) as
          | {
              id: string;
              account_id: string;
              status: CaseStatus;
              channel: 'field' | 'digital' | null;
              overdue_amount: number;
              assigned_agent_id: string | null;
              borrower_phone: string;
            }
          | undefined;

        if (!c) continue;

        // Low-risk digital cases skip field assignment and create a simulated reminder
        if (c.channel === 'digital' && !parsed.data.forceField && c.status === 'scored') {
          const compliance = checkContactHours(actor, c.id, 'message');
          db.prepare(
            `INSERT INTO messages_simulated (id, case_id, channel, type, recipient_masked, body, status, created_at)
             VALUES (?, ?, 'whatsapp', 'reminder', ?, ?, ?, ?)`
          ).run(
            crypto.randomUUID(),
            c.id,
            maskPhone(c.borrower_phone),
            `Digital reminder (simulated): Loan ${c.account_id} has ₹${Math.round(c.overdue_amount).toLocaleString('en-IN')} overdue.`,
            compliance.allowed ? 'sent' : 'blocked_quiet_hours',
            now
          );
          digitalSkippedCount++;
          writeAuditLog({
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            action: 'CHANNEL_DIGITAL_REMINDER',
            entityType: 'case',
            entityId: c.id,
            after: { channel: 'digital', complianceAllowed: compliance.allowed },
          });
          continue;
        }

        assertTransition(c.status, 'assigned');

        db.prepare('UPDATE assignments SET active = 0 WHERE case_id = ?').run(c.id);
        db.prepare(
          `INSERT INTO assignments (id, case_id, agent_id, assigned_by, reason, active, created_at)
           VALUES (?, ?, ?, ?, ?, 1, ?)`
        ).run(
          crypto.randomUUID(),
          c.id,
          agent.id,
          actor.id,
          parsed.data.reason?.trim() || 'Assigned via allocation queue',
          now
        );

        db.prepare('UPDATE cases SET status = ?, assigned_agent_id = ?, updated_at = ? WHERE id = ?').run(
          'assigned',
          agent.id,
          now,
          c.id
        );

        writeAuditLog({
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.role,
          action: c.assigned_agent_id ? 'CASE_REASSIGNED' : 'CASE_ASSIGNED',
          entityType: 'case',
          entityId: c.id,
          before: { status: c.status, assigned_agent_id: c.assigned_agent_id },
          after: { status: 'assigned', assigned_agent_id: agent.id, reason: parsed.data.reason || null },
        });
        assignedCount++;
      }
    })();

    res.json({ ok: true, assignedCount, digitalSkippedCount });
  } catch (err) {
    res.status(400).json({
      error: { code: 'ASSIGN_ERROR', message: err instanceof Error ? err.message : 'Unable to assign cases' },
    });
  }
});
