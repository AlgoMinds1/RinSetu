import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../../lib/cn';

type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  toast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev, { id, message, tone }]);
      setTimeout(() => dismiss(id), 4000);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed top-4 right-4 z-50 flex flex-col gap-2 w-80 max-w-full px-2 sm:px-0 pointer-events-none"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className={cn(
              'pointer-events-auto relative overflow-hidden rounded-md bg-surface border shadow-overlay text-xs animate-toast-in',
              item.tone === 'error' ? 'border-danger-border text-danger-text' : 'border-border text-fg'
            )}
          >
            <div className="flex items-start gap-2.5 px-3.5 py-3">
              {item.tone === 'success' && (
                <CheckCircle2 className="h-4 w-4 text-success-dot shrink-0 mt-0.5" strokeWidth={1.75} />
              )}
              {item.tone === 'error' && (
                <AlertCircle className="h-4 w-4 text-danger-dot shrink-0 mt-0.5" strokeWidth={1.75} />
              )}
              {item.tone === 'info' && (
                <Info className="h-4 w-4 text-info-dot shrink-0 mt-0.5" strokeWidth={1.75} />
              )}
              <span className="flex-1 leading-relaxed">{item.message}</span>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="text-fg-muted hover:text-fg cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
            <div
              className={cn(
                'h-0.5 w-full animate-toast-progress',
                item.tone === 'error'
                  ? 'bg-danger-dot'
                  : item.tone === 'success'
                    ? 'bg-success-dot'
                    : 'bg-accent'
              )}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
