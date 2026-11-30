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

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-xs text-stone-500 py-4">No activity recorded yet.</p>;
  }

  return (
    <ol className="relative border-l border-[#E7E5E4] ml-2 space-y-5 pl-5">
      {entries.map((entry) => (
        <li key={entry.id} className="relative">
          <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-white border-2 border-stone-400" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-stone-900">{entry.title}</p>
              {entry.subtitle && <p className="text-xs text-stone-600 mt-0.5">{entry.subtitle}</p>}
            </div>
            {entry.badge && <Badge tone={entry.tone || 'neutral'}>{entry.badge}</Badge>}
          </div>
          <p className="text-[11px] text-stone-500 mt-1">{formatDateTime(entry.timestamp)}</p>
        </li>
      ))}
    </ol>
  );
}
