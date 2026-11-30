import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading = false, disabled, children, ...props }, ref) => {
    const base =
      'inline-flex items-center justify-center gap-2 font-medium rounded-md transition-[color,background-color,border-color,transform] duration-150 ease-out active:translate-y-px disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0 cursor-pointer select-none whitespace-nowrap';

    const variants = {
      primary: 'bg-accent text-white hover:bg-accent-hover border border-transparent',
      secondary: 'bg-surface text-fg border border-border hover:bg-subtle hover:border-border-strong',
      ghost: 'bg-transparent text-fg-secondary border border-transparent hover:bg-subtle hover:text-fg',
      danger: 'bg-danger-text text-white border border-transparent hover:opacity-90',
    };

    const sizes = {
      sm: 'h-8 px-3 text-xs',
      md: 'h-10 px-4 text-sm',
      lg: 'h-11 px-5 text-sm',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(base, variants[variant], sizes[size], className)}
        {...props}
      >
        {loading && (
          <span className="inline-flex w-4 justify-center shrink-0">
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
          </span>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
