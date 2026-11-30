import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { writeAuditLog } from '../utils/audit.js';

export const rulesRouter = Router();
rulesRouter.use(requireAuth, requireRole('l1_manager', 'l2_manager'));

rulesRouter.get('/', (_req, res) => {
  const versions = db
    .prepare(
      `SELECT r.*, u.name AS updated_by_name
       FROM rules_config r
       LEFT JOIN users u ON u.id = r.updated_by
       ORDER BY r.version DESC
       LIMIT 20`
    )
    .all();

  res.json({
    current: versions[0] ?? null,
    previous: versions[1] ?? null,
    versions,
  });
});

const rulesSchema = z.object({
  weight_days_overdue: z.coerce.number().min(0).max(1),
  weight_overdue_amount: z.coerce.number().min(0).max(1),
  weight_missed_emis: z.coerce.number().min(0).max(1),
  weight_broken_promises: z.coerce.number().min(0).max(1),
  field_threshold: z.coerce.number().int().min(1).max(100),
  default_missed_emis_threshold: z.coerce.number().int().min(1).max(12),
  contact_start_hour: z.coerce.number().int().min(0).max(23),
  contact_end_hour: z.coerce.number().int().min(1).max(24),
  alloc_weight_pin: z.coerce.number().min(0).max(1),
  alloc_weight_bucket: z.coerce.number().min(0).max(1),
  alloc_weight_workload: z.coerce.number().min(0).max(1),
  alloc_weight_performance: z.coerce.number().min(0).max(1),
  agent_capacity_limit: z.coerce.number().int().min(1).max(200),
  distance_threshold_km: z.coerce.number().min(1).max(200),
  link_expiry_hours: z.coerce.number().int().min(1).max(168),
  verification_deadline_hours: z.coerce.number().int().min(1).max(168),
  promise_break_threshold: z.coerce.number().int().min(1).max(10),
  cost_per_visit_inr: z.coerce.number().min(0).max(10000),
  cost_per_digital_inr: z.coerce.number().min(0).max(1000),
  change_reason: z.string().min(4, 'Change reason is required'),
});

rulesRouter.post('/', requireRole('l1_manager'), (req, res) => {
  const parsed = rulesSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message || 'Invalid rules configuration' },
    });
    return;
  }

  const d = parsed.data;
  if (d.contact_start_hour >= d.contact_end_hour) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Contact start hour must be before end hour' },
    });
    return;
  }

  const current = db.prepare('SELECT * FROM rules_config ORDER BY version DESC LIMIT 1').get() as
    | { version: number }
    | undefined;
  const nextVersion = (current?.version ?? 0) + 1;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO rules_config (
      id, version, weight_days_overdue, weight_overdue_amount, weight_missed_emis, weight_broken_promises,
      field_threshold, default_missed_emis_threshold, contact_start_hour, contact_end_hour,
      alloc_weight_pin, alloc_weight_bucket, alloc_weight_workload, alloc_weight_performance,
      agent_capacity_limit, distance_threshold_km, link_expiry_hours, verification_deadline_hours,
      promise_break_threshold, cost_per_visit_inr, cost_per_digital_inr, change_reason, updated_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    nextVersion,
    d.weight_days_overdue,
    d.weight_overdue_amount,
    d.weight_missed_emis,
    d.weight_broken_promises,
    d.field_threshold,
    d.default_missed_emis_threshold,
    d.contact_start_hour,
    d.contact_end_hour,
    d.alloc_weight_pin,
    d.alloc_weight_bucket,
    d.alloc_weight_workload,
    d.alloc_weight_performance,
    d.agent_capacity_limit,
    d.distance_threshold_km,
    d.link_expiry_hours,
    d.verification_deadline_hours,
    d.promise_break_threshold,
    d.cost_per_visit_inr,
    d.cost_per_digital_inr,
    d.change_reason.trim(),
    req.user!.id,
    now
  );

  writeAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.name,
    actorRole: req.user!.role,
    action: 'RULES_CONFIG_UPDATED',
    entityType: 'rules_config',
    entityId: id,
    before: current ?? null,
    after: { version: nextVersion, change_reason: d.change_reason.trim() },
  });

  res.status(201).json({ ok: true, version: nextVersion });
});
