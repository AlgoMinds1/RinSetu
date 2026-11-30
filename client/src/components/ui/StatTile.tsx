import { useEffect, useState } from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Card, CardContent } from './Card';

interface StatTileProps {
  label: string;
  value: string | number;
  hint?: string;
  delta?: string;
  deltaTone?: 'green' | 'red' | 'neutral';
  sparkline?: number[];
  icon?: LucideIcon;
}

export function StatTile({
  label,
  value,
  hint,
  delta,
  deltaTone = 'neutral',
  sparkline,
  icon: Icon,
}: StatTileProps) {
  const numericValue = typeof value === 'number' ? value : null;
  const [displayNum, setDisplayNum] = useState(numericValue ?? 0);

  useEffect(() => {
    if (numericValue === null) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplayNum(numericValue);
      return;
    }
    const start = performance.now();
    const duration = 600;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayNum(Math.round(numericValue * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [numericValue]);

  const sparkPoints =
    sparkline && sparkline.length > 1
      ? sparkline
          .map((v, i) => {
            const min = Math.min(...sparkline);
            const max = Math.max(...sparkline);
            const range = max - min || 1;
            const x = (i / (sparkline.length - 1)) * 64;
            const y = 20 - ((v - min) / range) * 16;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ')
      : null;

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">{label}</p>
            <div className="flex items-baseline gap-2 mt-1.5">
              <p className="text-2xl font-semibold text-fg tracking-tight tabular-nums">
                {numericValue !== null ? displayNum.toLocaleString('en-IN') : value}
              </p>
              {delta && (
                <span
                  className={cn(
                    'text-xs font-medium tabular-nums',
                    deltaTone === 'green' && 'text-success-text',
                    deltaTone === 'red' && 'text-danger-text',
                    deltaTone === 'neutral' && 'text-fg-muted'
                  )}
                >
                  {delta}
                </span>
              )}
            </div>
            {hint && <p className="text-xs text-fg-muted mt-1">{hint}</p>}
          </div>
          <div className="flex flex-col items-end gap-2">
            {Icon && (
              <div className="h-8 w-8 rounded-md bg-subtle border border-border flex items-center justify-center text-fg-muted">
                <Icon className="h-4 w-4" strokeWidth={1.75} />
              </div>
            )}
            {sparkPoints && (
              <svg width="64" height="22" viewBox="0 0 64 22" className="text-border-strong" aria-hidden="true">
                <polyline fill="none" stroke="currentColor" strokeWidth="1.5" points={sparkPoints} />
              </svg>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
