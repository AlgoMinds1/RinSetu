import { LucideIcon } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon: Icon, title, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="h-11 w-11 rounded-full bg-subtle border border-border flex items-center justify-center text-fg-muted mb-3">
        <Icon className="h-5 w-5" strokeWidth={1.5} />
      </div>
      <p className="text-sm text-fg-secondary mb-4 max-w-sm">{title}</p>
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
