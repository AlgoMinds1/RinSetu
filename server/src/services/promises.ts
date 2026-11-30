import { db } from '../db/index.js';
import { getLatestRulesConfig, scoringService } from './scoring.js';
import { assertTransition, type CaseStatus } from './stateMachine.js';
import { writeAuditLog } from '../utils/audit.js';

/**
 * On-read check: any open/due promise whose due_date has passed and whose case
 * is not paid/closed is flagged 'broken', increments broken_promises_count,
 * re-scores the case via rule-based scoring, and escalates to L1 if past threshold.
 */
export async function syncBrokenPromises(): Promise<number> {
  const todayStr = new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();
  const rules = getLatestRulesConfig();

  const overduePromises = db
    .prepare(
      `SELECT p.id, p.case_id, c.status AS case_status, c.days_overdue, c.overdue_amount,
              c.missed_emis, c.broken_promises_count
       FROM promises p
       JOIN cases c ON c.id = p.case_id
       WHERE p.status IN ('open','due') AND p.due_date < ? AND c.status NOT IN ('paid','closed')`
    )
    .all(todayStr) as Array<{
    id: string;
    case_id: string;
    case_status: CaseStatus;
    days_overdue: number;
    overdue_amount: number;
    missed_emis: number;
    broken_promises_count: number;
  }>;

  if (overduePromises.length === 0) return 0;

  for (const item of overduePromises) {
    const nextBrokenCount = item.broken_promises_count + 1;
    const scoreResult = await scoringService.scoreCase({
      daysOverdue: item.days_overdue,
      overdueAmount: item.overdue_amount,
      missedEmis: item.missed_emis,
      brokenPromisesCount: nextBrokenCount,
    });

    const shouldEscalate =
      nextBrokenCount >= rules.promise_break_threshold &&
      !['escalated', 'paid', 'closed'].includes(item.case_status);

    let nextStatus: CaseStatus = item.case_status;
    if (shouldEscalate) {
      assertTransition(item.case_status, 'escalated');
      nextStatus = 'escalated';
    }

    db.transaction(() => {
      db.prepare("UPDATE promises SET status = 'broken', updated_at = ? WHERE id = ?").run(nowIso, item.id);
      db.prepare(
        `UPDATE cases
         SET broken_promises_count = ?, risk_score = ?, risk_reasons_json = ?, status = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        nextBrokenCount,
        scoreResult.score,
        JSON.stringify(scoreResult.reasons),
        nextStatus,
        nowIso,
        item.case_id
      );

      writeAuditLog({
        actorId: null,
        actorName: 'System',
        actorRole: 'system',
        action: shouldEscalate ? 'PROMISE_BROKEN_ESCALATED' : 'PROMISE_BROKEN_FLAGGED',
        entityType: 'case',
        entityId: item.case_id,
        before: { status: item.case_status, broken_promises_count: item.broken_promises_count },
        after: {
          status: nextStatus,
          broken_promises_count: nextBrokenCount,
          risk_score: scoreResult.score,
          promiseId: item.id,
        },
      });
    })();
  }

  return overduePromises.length;
}
