import { LucideIcon } from 'lucide-react';
import { Card, CardContent } from './Card';

interface StatTileProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
}

export function StatTile({ label, value, hint, icon: Icon }: StatTileProps) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-stone-500">{label}</p>
            <p className="text-2xl font-semibold text-stone-900 mt-1 tracking-tight">{value}</p>
            {hint && <p className="text-xs text-stone-500 mt-1">{hint}</p>}
          </div>
          {Icon && (
            <div className="h-8 w-8 rounded-lg bg-stone-100 border border-[#E7E5E4] flex items-center justify-center text-stone-600">
              <Icon className="h-4 w-4" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
