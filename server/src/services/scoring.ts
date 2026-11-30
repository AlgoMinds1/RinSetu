import { db } from '../db/index.js';

export interface ScoringInput {
  daysOverdue: number;
  overdueAmount: number;
  missedEmis: number;
  brokenPromisesCount: number;
}

export interface ScoringResult {
  score: number;
  reasons: string[];
  channel: 'field' | 'digital';
  bucket: string;
  isDefaultFlagged: boolean;
}

export interface ScoringService {
  scoreCase(input: ScoringInput): Promise<ScoringResult>;
}

export interface RulesConfigRow {
  id: string;
  version: number;
  weight_days_overdue: number;
  weight_overdue_amount: number;
  weight_missed_emis: number;
  weight_broken_promises: number;
  field_threshold: number;
  default_missed_emis_threshold: number;
  contact_start_hour: number;
  contact_end_hour: number;
  alloc_weight_pin: number;
  alloc_weight_bucket: number;
  alloc_weight_workload: number;
  alloc_weight_performance: number;
  agent_capacity_limit: number;
  distance_threshold_km: number;
  link_expiry_hours: number;
  verification_deadline_hours: number;
  promise_break_threshold: number;
  cost_per_visit_inr: number;
  cost_per_digital_inr: number;
  change_reason?: string | null;
}

export function getLatestRulesConfig(): RulesConfigRow {
  const row = db
    .prepare('SELECT * FROM rules_config ORDER BY version DESC LIMIT 1')
    .get() as RulesConfigRow | undefined;

  return (
    row ?? {
      id: 'default',
      version: 1,
      weight_days_overdue: 0.35,
      weight_overdue_amount: 0.25,
      weight_missed_emis: 0.25,
      weight_broken_promises: 0.15,
      field_threshold: 55,
      default_missed_emis_threshold: 3,
      contact_start_hour: 8,
      contact_end_hour: 19,
      alloc_weight_pin: 0.4,
      alloc_weight_bucket: 0.25,
      alloc_weight_workload: 0.2,
      alloc_weight_performance: 0.15,
      agent_capacity_limit: 25,
      distance_threshold_km: 15,
      link_expiry_hours: 48,
      verification_deadline_hours: 24,
      promise_break_threshold: 2,
      cost_per_visit_inr: 350,
      cost_per_digital_inr: 12,
    }
  );
}

export function computeBucket(daysOverdue: number): string {
  if (daysOverdue <= 30) return '1-30';
  if (daysOverdue <= 60) return '31-60';
  if (daysOverdue <= 90) return '61-90';
  return '90+';
}

// Rule-based ScoringService implementation (Phase 1).
// Excludes religion, caste, and gender from any scoring input.
export class RuleBasedScoringService implements ScoringService {
  async scoreCase(input: ScoringInput): Promise<ScoringResult> {
    const rules = getLatestRulesConfig();

    const daysNorm = Math.min(Math.max(input.daysOverdue, 0), 120) / 120;
    const amountNorm = Math.min(Math.max(input.overdueAmount, 0), 100000) / 100000;
    const emisNorm = Math.min(Math.max(input.missedEmis, 0), 5) / 5;
    const brokenNorm = Math.min(Math.max(input.brokenPromisesCount, 0), 3) / 3;

    const raw =
      (daysNorm * rules.weight_days_overdue +
        amountNorm * rules.weight_overdue_amount +
        emisNorm * rules.weight_missed_emis +
        brokenNorm * rules.weight_broken_promises) *
      100;

    const score = Math.min(100, Math.max(1, Math.round(raw)));
    const bucket = computeBucket(input.daysOverdue);
    const channel: 'field' | 'digital' = score >= rules.field_threshold ? 'field' : 'digital';
    const isDefaultFlagged = input.missedEmis >= rules.default_missed_emis_threshold;

    const reasons: string[] = [];
    if (input.daysOverdue >= 60) {
      reasons.push(`${input.daysOverdue} days overdue (${bucket} bucket)`);
    }
    if (input.overdueAmount >= 25000) {
      reasons.push(`High overdue ₹${Math.round(input.overdueAmount).toLocaleString('en-IN')}`);
    }
    if (input.missedEmis >= rules.default_missed_emis_threshold) {
      reasons.push(`${input.missedEmis} missed EMIs (default threshold)`);
    } else if (input.missedEmis > 0) {
      reasons.push(`${input.missedEmis} missed EMI(s)`);
    }
    if (input.brokenPromisesCount > 0) {
      reasons.push(`${input.brokenPromisesCount} broken promise(s)`);
    }
    if (reasons.length === 0) {
      reasons.push(`${input.daysOverdue} days overdue (${bucket} bucket)`);
    }

    return {
      score,
      reasons,
      channel,
      bucket,
      isDefaultFlagged,
    };
  }
}

export const scoringService: ScoringService = new RuleBasedScoringService();
