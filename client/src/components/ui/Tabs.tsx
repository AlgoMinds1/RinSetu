import { useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/cn';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

interface TabsProps {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}

export function Tabs({ items, activeId, onChange, className }: TabsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const activeEl = container.querySelector<HTMLButtonElement>(`[data-tab-id="${activeId}"]`);
    if (activeEl) {
      setIndicator({ left: activeEl.offsetLeft, width: activeEl.offsetWidth });
    }
  }, [activeId, items]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      className={cn('relative flex items-center gap-1 border-b border-border overflow-x-auto', className)}
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            data-tab-id={item.id}
            role="tab"
            aria-selected={active}
            type="button"
            onClick={() => onChange(item.id)}
            className={cn(
              'px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer',
              active ? 'text-accent-text' : 'text-fg-secondary hover:text-fg'
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-sm bg-subtle text-fg-secondary text-xs tabular-nums">
                {item.count}
              </span>
            )}
          </button>
        );
      })}
      <span
        aria-hidden="true"
        className="absolute bottom-0 h-0.5 bg-accent transition-[left,width] duration-150 ease-out"
        style={{ left: indicator.left, width: indicator.width }}
      />
    </div>
  );
}
