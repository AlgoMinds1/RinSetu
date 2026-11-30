import { Badge, BadgeTone } from '../ui';

const STATUS_TONE: Record<string, BadgeTone> = {
  new: 'neutral',
  scored: 'neutral',
  assigned: 'accent',
  visited: 'amber',
  noted: 'amber',
  verified: 'green',
  unconfirmed: 'amber',
  paused: 'red',
  promised: 'amber',
  paid: 'green',
  escalated: 'red',
  closed: 'neutral',
};

export function CaseStatusBadge({ status }: { status: string }) {
  return <Badge tone={STATUS_TONE[status] || 'neutral'}>{status.replace('_', ' ')}</Badge>;
}

export function RiskBadge({ score }: { score: number | null }) {
  if (score === null || score === undefined) {
    return <Badge tone="neutral">Unscored</Badge>;
  }
  if (score >= 70) {
    return <Badge tone="red">High · {score}</Badge>;
  }
  if (score >= 40) {
    return <Badge tone="amber">Med · {score}</Badge>;
  }
  return <Badge tone="green">Low · {score}</Badge>;
}
