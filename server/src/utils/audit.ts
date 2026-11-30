import crypto from 'node:crypto';
import { db } from '../db/index.js';

export interface AuditInput {
  actorId?: string | null;
  actorName?: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
}

export function writeAuditLog(input: AuditInput): void {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO audit_log (id, actor_id, actor_name, actor_role, action, entity_type, entity_id, before_json, after_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.actorId ?? null,
    input.actorName ?? null,
    input.actorRole,
    input.action,
    input.entityType,
    input.entityId,
    input.before !== undefined ? JSON.stringify(input.before) : null,
    input.after !== undefined ? JSON.stringify(input.after) : null,
    now
  );
}
