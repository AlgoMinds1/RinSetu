import { cn } from '../../lib/cn';
import { formatDateTime } from '../../lib/format';
import { Badge, BadgeTone } from './Badge';

export interface TimelineEntry {
  id: string;
  title: string;
  subtitle?: string;
  timestamp: string;
  tone?: BadgeTone;
  badge?: string;
}

const dotRingTone: Record<BadgeTone, string> = {
  neutral: 'border-neutral-dot',
  green: 'border-success-dot',
  amber: 'border-warning-dot',
  red: 'border-danger-dot',
  info: 'border-info-dot',
  accent: 'border-accent',
};

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-xs text-fg-muted py-4">No activity recorded yet.</p>;
  }

  return (
    <ol className="relative border-l border-border ml-2 space-y-5 pl-5">
      {entries.map((entry) => {
        const tone = entry.tone || 'neutral';
        return (
          <li key={entry.id} className="relative">
            <span
              className={cn(
                'absolute -left-6 top-1.5 h-2.5 w-2.5 rounded-full bg-surface border-2',
                dotRingTone[tone]
              )}
            />
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-fg">{entry.title}</p>
                {entry.subtitle && <p className="text-xs text-fg-secondary mt-0.5">{entry.subtitle}</p>}
              </div>
              {entry.badge && (
                <Badge dot tone={tone}>
                  {entry.badge}
                </Badge>
              )}
            </div>
            <p className="text-xs text-fg-muted mt-1 tabular-nums">{formatDateTime(entry.timestamp)}</p>
          </li>
        );
      })}
    </ol>
  );
}
