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
  return (
    <div className={cn('flex items-center gap-1 border-b border-[#E7E5E4] overflow-x-auto', className)}>
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={cn(
              'px-3 py-2.5 text-xs font-medium whitespace-nowrap border-b-2 transition-colors duration-150 cursor-pointer',
              active
                ? 'border-[#EA580C] text-[#EA580C]'
                : 'border-transparent text-stone-600 hover:text-stone-900 hover:border-stone-300'
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded bg-stone-100 text-stone-700 text-[11px]">
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
