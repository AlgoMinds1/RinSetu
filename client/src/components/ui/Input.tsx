import React from 'react';
import { cn } from '../../lib/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  rightSlot?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, rightSlot, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id || props.name || generatedId;
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-medium text-fg-secondary">
            {label}
          </label>
        )}
        <div className="relative min-w-0">
          <input
            id={inputId}
            ref={ref}
            className={cn(
              'block w-full min-w-0 max-w-full h-10 px-3 rounded-sm bg-surface border text-sm text-fg placeholder:text-fg-muted transition-[border-color,box-shadow] duration-150 ease-out focus:outline-none focus:ring-2 focus:ring-accent-border',
              props.type === 'date' || props.type === 'time' || props.type === 'datetime-local'
                ? 'appearance-none'
                : '',
              rightSlot ? 'pr-10' : '',
              error
                ? 'border-danger-dot focus:border-danger-text focus:ring-danger-border'
                : 'border-border hover:border-border-strong focus:border-accent',
              className
            )}
            {...props}
          />
          {rightSlot && <div className="absolute inset-y-0 right-2 flex items-center">{rightSlot}</div>}
        </div>
        {error && <p className="text-xs text-danger-text animate-error-in">{error}</p>}
        {!error && hint && <p className="text-xs text-fg-muted">{hint}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';
