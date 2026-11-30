import { Check } from 'lucide-react';
import { cn } from '../../lib/cn';

interface StepperProps {
  steps: string[];
  currentStep: number; // 0-indexed
}

export function Stepper({ steps, currentStep }: StepperProps) {
  return (
    <ol className="flex items-center w-full gap-2 overflow-x-auto py-1">
      {steps.map((label, idx) => {
        const done = idx < currentStep;
        const active = idx === currentStep;
        return (
          <li key={label} className="flex items-center gap-2 shrink-0">
            <span
              className={cn(
                'h-6 w-6 rounded-full text-xs font-medium flex items-center justify-center border tabular-nums transition-colors duration-150',
                done && 'bg-success-bg border-success-border text-success-text',
                active && 'bg-accent border-accent text-white',
                !done && !active && 'bg-surface border-border text-fg-muted'
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : idx + 1}
            </span>
            <span
              className={cn(
                'text-xs whitespace-nowrap',
                active ? 'font-semibold text-fg' : 'text-fg-secondary'
              )}
            >
              {label}
            </span>
            {idx < steps.length - 1 && <span className="w-6 h-px bg-border" />}
          </li>
        );
      })}
    </ol>
  );
}
