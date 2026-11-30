import React from 'react';
import { cn } from '../../lib/cn';

export type BadgeTone = 'neutral' | 'green' | 'amber' | 'red' | 'accent';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-stone-100 text-stone-700 border-stone-200',
  green: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-red-50 text-red-800 border-red-200',
  accent: 'bg-orange-50 text-orange-800 border-orange-200',
};

export function Badge({ tone = 'neutral', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap',
        tones[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
