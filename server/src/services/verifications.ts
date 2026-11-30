import { db } from '../db/index.js';
import { getLatestRulesConfig } from './scoring.js';
import { assertTransition, type CaseStatus } from './stateMachine.js';
import { writeAuditLog } from '../utils/audit.js';

/**
 * On-read check: any pending verification past its deadline or expiry
 * becomes 'unconfirmed', moving the case to 'unconfirmed' while keeping
 * note eligibility flags false.
 */
export function syncUnconfirmedVerifications(): number {
  const rules = getLatestRulesConfig();
  const now = new Date();
  const deadlineCutoff = new Date(now.getTime() - rules.verification_deadline_hours * 3600_000).toISOString();
  const nowIso = now.toISOString();

  const expired = db
    .prepare(
      `SELECT v.id, v.case_id, c.status AS case_status
       FROM verifications v
       JOIN cases c ON c.id = v.case_id
       WHERE v.status = 'pending' AND (v.expires_at < ? OR v.created_at < ?)`
    )
    .all(nowIso, deadlineCutoff) as Array<{ id: string; case_id: string; case_status: CaseStatus }>;

  if (expired.length === 0) return 0;

  db.transaction(() => {
    for (const item of expired) {
      db.prepare("UPDATE verifications SET status = 'unconfirmed' WHERE id = ?").run(item.id);
      if (item.case_status === 'noted') {
        assertTransition(item.case_status, 'unconfirmed');
        db.prepare('UPDATE cases SET status = ?, updated_at = ? WHERE id = ?').run('unconfirmed', nowIso, item.case_id);
      }
      writeAuditLog({
        actorId: null,
        actorName: 'System',
        actorRole: 'system',
        action: 'VERIFICATION_EXPIRED_UNCONFIRMED',
        entityType: 'case',
        entityId: item.case_id,
        before: { status: item.case_status },
        after: { status: 'unconfirmed', verificationId: item.id },
      });
    }
  })();

  return expired.length;
}
