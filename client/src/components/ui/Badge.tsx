import React from 'react';
import { cn } from '../../lib/cn';

export type BadgeTone = 'neutral' | 'green' | 'amber' | 'red' | 'info' | 'accent';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  dot?: boolean;
}

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-neutral-bg text-neutral-text border-neutral-border',
  green: 'bg-success-bg text-success-text border-success-border',
  amber: 'bg-warning-bg text-warning-text border-warning-border',
  red: 'bg-danger-bg text-danger-text border-danger-border',
  info: 'bg-info-bg text-info-text border-info-border',
  accent: 'bg-accent-tint text-accent-text border-accent-border',
};

const dotColors: Record<BadgeTone, string> = {
  neutral: 'bg-neutral-dot',
  green: 'bg-success-dot',
  amber: 'bg-warning-dot',
  red: 'bg-danger-dot',
  info: 'bg-info-dot',
  accent: 'bg-accent',
};

export function Badge({ tone = 'neutral', dot = false, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-xs font-medium border whitespace-nowrap',
        tones[tone],
        className
      )}
      {...props}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', dotColors[tone])} />}
      {children}
    </span>
  );
}
