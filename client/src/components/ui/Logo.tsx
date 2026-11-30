import { cn } from '../../lib/cn';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-7 w-7 shrink-0', className)}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="var(--color-ink)" />
      <path d="M9.5 9.5H18a4.75 4.75 0 0 1 0 9.5H9.5V9.5Z" stroke="var(--color-ink-fg)" strokeWidth="2.4" />
      <path d="M16 19L22 23.5" stroke="var(--color-accent)" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="22.5" cy="23.5" r="2" fill="var(--color-accent)" />
    </svg>
  );
}
