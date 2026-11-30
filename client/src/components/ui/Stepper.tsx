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
                'h-6 w-6 rounded-full text-xs font-medium flex items-center justify-center border',
                done && 'bg-emerald-50 border-emerald-300 text-emerald-800',
                active && 'bg-[#EA580C] border-[#EA580C] text-white',
                !done && !active && 'bg-white border-[#E7E5E4] text-stone-500'
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
            </span>
            <span
              className={cn(
                'text-xs whitespace-nowrap',
                active ? 'font-semibold text-stone-900' : 'text-stone-600'
              )}
            >
              {label}
            </span>
            {idx < steps.length - 1 && <span className="w-6 h-px bg-[#E7E5E4]" />}
          </li>
        );
      })}
    </ol>
  );
}
