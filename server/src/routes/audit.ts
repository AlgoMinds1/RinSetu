import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { writeAuditLog } from '../utils/audit.js';
import { maskAuditObject, sanitizeCsvCell } from '../utils/auditMask.js';

export const auditRouter = Router();
auditRouter.use(requireAuth, requireRole('l1_manager'));

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(['created_at', 'action', 'actor_role', 'entity_type']).default('created_at'),
  dir: z.enum(['asc', 'desc']).default('desc'),
  q: z.string().optional(),
  actor: z.string().optional(),
  role: z.string().optional(),
  action: z.string().optional(),
  entity_type: z.string().optional(),
  entity_id: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

interface AuditRow {
  id: string;
  actor_id: string | null;
  actor_name: string | null;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string;
  before_json: string | null;
  after_json: string | null;
  created_at: string;
}

function buildWhere(qParams: z.infer<typeof querySchema>) {
  const where: string[] = [];
  const params: unknown[] = [];

  if (qParams.q && qParams.q.trim()) {
    const term = `%${qParams.q.trim().toLowerCase()}%`;
    where.push(
      '(LOWER(COALESCE(actor_name, \'\')) LIKE ? OR LOWER(action) LIKE ? OR LOWER(entity_id) LIKE ? OR LOWER(COALESCE(after_json, \'\')) LIKE ?)'
    );
    params.push(term, term, term, term);
  }
  if (qParams.actor && qParams.actor.trim()) {
    where.push("LOWER(COALESCE(actor_name, '')) LIKE ?");
    params.push(`%${qParams.actor.trim().toLowerCase()}%`);
  }
  if (qParams.role) {
    where.push('actor_role = ?');
    params.push(qParams.role);
  }
  if (qParams.action) {
    where.push('action = ?');
    params.push(qParams.action);
  }
  if (qParams.entity_type) {
    where.push('entity_type = ?');
    params.push(qParams.entity_type);
  }
  if (qParams.entity_id && qParams.entity_id.trim()) {
    where.push('entity_id = ?');
    params.push(qParams.entity_id.trim());
  }
  if (qParams.from) {
    where.push('created_at >= ?');
    params.push(qParams.from);
  }
  if (qParams.to) {
    where.push('created_at <= ?');
    params.push(`${qParams.to}T23:59:59.999Z`);
  }

  return {
    whereSql: where.length > 0 ? `WHERE ${where.join(' AND ')}` : '',
    params,
  };
}

function safeParseAndMask(jsonStr: string | null): Record<string, unknown> | null {
  if (!jsonStr) return null;
  try {
    return maskAuditObject(JSON.parse(jsonStr)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

auditRouter.get('/', (req, res) => {
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid audit query parameters' } });
    return;
  }

  const qParams = parsed.data;
  const { whereSql, params } = buildWhere(qParams);
  const sortCol = qParams.sort;
  const dir = qParams.dir === 'asc' ? 'ASC' : 'DESC';

  const totalRow = db
    .prepare(`SELECT COUNT(*) AS count FROM audit_log ${whereSql}`)
    .get(...params) as { count: number };

  const rows = db
    .prepare(
      `SELECT * FROM audit_log ${whereSql}
       ORDER BY ${sortCol} ${dir}
       LIMIT ? OFFSET ?`
    )
    .all(...params, qParams.pageSize, (qParams.page - 1) * qParams.pageSize) as AuditRow[];

  const actions = (
    db.prepare('SELECT DISTINCT action FROM audit_log ORDER BY action ASC').all() as Array<{ action: string }>
  ).map((r) => r.action);

  res.json({
    data: rows.map((r) => ({
      ...r,
      before: safeParseAndMask(r.before_json),
      after: safeParseAndMask(r.after_json),
    })),
    actions,
    page: qParams.page,
    pageSize: qParams.pageSize,
    total: totalRow.count,
  });
});

auditRouter.get('/export', (req, res) => {
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid export query parameters' } });
    return;
  }

  const { whereSql, params } = buildWhere(parsed.data);

  writeAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.name,
    actorRole: req.user!.role,
    action: 'AUDIT_LOG_EXPORTED',
    entityType: 'system',
    entityId: 'audit_log',
    after: { filters: parsed.data },
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="recoveriq-audit-log.csv"');

  const header = ['id', 'created_at', 'actor_name', 'actor_role', 'action', 'entity_type', 'entity_id', 'before', 'after'];
  res.write(`${header.join(',')}\n`);

  const stmt = db.prepare(`SELECT * FROM audit_log ${whereSql} ORDER BY created_at DESC`);
  for (const row of stmt.iterate(...params) as IterableIterator<AuditRow>) {
    const maskedBefore = safeParseAndMask(row.before_json);
    const maskedAfter = safeParseAndMask(row.after_json);
    const line = [
      sanitizeCsvCell(row.id),
      sanitizeCsvCell(row.created_at),
      sanitizeCsvCell(row.actor_name || 'System'),
      sanitizeCsvCell(row.actor_role),
      sanitizeCsvCell(row.action),
      sanitizeCsvCell(row.entity_type),
      sanitizeCsvCell(row.entity_id),
      sanitizeCsvCell(maskedBefore ? JSON.stringify(maskedBefore) : ''),
      sanitizeCsvCell(maskedAfter ? JSON.stringify(maskedAfter) : ''),
    ].join(',');
    res.write(`${line}\n`);
  }
  res.end();
});
