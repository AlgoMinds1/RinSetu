import { AlertCircle } from 'lucide-react';
import { Button } from './Button';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message = 'Unable to load data.', onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center border border-[#E7E5E4] rounded-lg bg-white">
      <div className="h-10 w-10 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-700 mb-3">
        <AlertCircle className="h-5 w-5" />
      </div>
      <p className="text-sm text-stone-700 mb-4">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}
