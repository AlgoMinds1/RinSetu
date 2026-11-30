import { Badge, BadgeTone } from '../ui';

const STATUS_TONE: Record<string, BadgeTone> = {
  new: 'neutral',
  scored: 'info',
  assigned: 'accent',
  visited: 'amber',
  noted: 'amber',
  verified: 'green',
  unconfirmed: 'amber',
  paused: 'red',
  promised: 'info',
  paid: 'green',
  escalated: 'red',
  closed: 'neutral',
};

export function CaseStatusBadge({ status }: { status: string }) {
  return (
    <Badge dot tone={STATUS_TONE[status] || 'neutral'}>
      {status.replace('_', ' ')}
    </Badge>
  );
}

export function RiskBadge({ score }: { score: number | null }) {
  if (score === null || score === undefined) {
    return (
      <Badge dot tone="neutral">
        Unscored
      </Badge>
    );
  }
  if (score >= 70) {
    return (
      <Badge dot tone="red" className="tabular-nums">
        High · {score}
      </Badge>
    );
  }
  if (score >= 40) {
    return (
      <Badge dot tone="amber" className="tabular-nums">
        Med · {score}
      </Badge>
    );
  }
  return (
    <Badge dot tone="green" className="tabular-nums">
      Low · {score}
    </Badge>
  );
}
