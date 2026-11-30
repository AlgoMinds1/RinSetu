import { getLatestRulesConfig } from './scoring.js';
import { writeAuditLog } from '../utils/audit.js';

export interface ComplianceCheckResult {
  allowed: boolean;
  reason?: string;
  windowLabel: string;
}

export function checkContactHours(
  actor: { id?: string; name?: string; role: string },
  entityId: string,
  actionType: 'visit' | 'message',
  now = new Date()
): ComplianceCheckResult {
  const rules = getLatestRulesConfig();
  const hour = now.getHours();
  const windowLabel = `${String(rules.contact_start_hour).padStart(2, '0')}:00–${String(rules.contact_end_hour).padStart(2, '0')}:00`;

  if (hour < rules.contact_start_hour || hour >= rules.contact_end_hour) {
    const reason = `Blocked ${actionType}: outside permitted contact hours (${windowLabel}).`;
    writeAuditLog({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'COMPLIANCE_BLOCKED_CONTACT',
      entityType: 'case',
      entityId,
      after: { actionType, hour, windowLabel, reason },
    });
    return { allowed: false, reason, windowLabel };
  }

  return { allowed: true, windowLabel };
}
