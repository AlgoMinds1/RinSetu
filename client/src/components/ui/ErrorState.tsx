import { AlertCircle } from 'lucide-react';
import { Button } from './Button';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message = 'Unable to load data.', onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center border border-border rounded-md bg-surface">
      <div className="h-10 w-10 rounded-full bg-danger-bg border border-danger-border flex items-center justify-center text-danger-text mb-3">
        <AlertCircle className="h-5 w-5" strokeWidth={1.75} />
      </div>
      <p className="text-sm text-fg-secondary mb-4">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}
