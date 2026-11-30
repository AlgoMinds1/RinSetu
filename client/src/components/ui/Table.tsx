import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Columns3, Rows3 } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from './Button';

export interface Column<T> {
  key: string;
  header: string;
  sortable?: boolean;
  align?: 'left' | 'right';
  hideable?: boolean;
  render: (row: T) => React.ReactNode;
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  rowKey: (row: T) => string;
  selectedRowKey?: string | null;
  onRowClick?: (row: T) => void;
  sortKey?: string;
  sortDir?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  page?: number;
  pageSize?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  showDensityToggle?: boolean;
  showColumnToggle?: boolean;
}

export function Table<T>({
  columns,
  data,
  rowKey,
  selectedRowKey,
  onRowClick,
  sortKey,
  sortDir,
  onSort,
  page = 1,
  pageSize = 20,
  total = data.length,
  onPageChange,
  onPageSizeChange,
  showDensityToggle = false,
  showColumnToggle = false,
}: TableProps<T>) {
  const [compact, setCompact] = useState(false);
  const [hiddenCols, setHiddenCols] = useState<Record<string, boolean>>({});
  const [colMenuOpen, setColMenuOpen] = useState(false);

  const visibleColumns = columns.filter((c) => !hiddenCols[c.key]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(total, page * pageSize);

  return (
    <div className="w-full">
      {(showDensityToggle || showColumnToggle) && (
        <div className="flex items-center justify-end gap-2 px-4 py-2 border-b border-border bg-subtle">
          {showDensityToggle && (
            <button
              type="button"
              onClick={() => setCompact((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium text-fg-secondary hover:text-fg hover:bg-surface border border-transparent hover:border-border transition-colors duration-150 cursor-pointer"
            >
              <Rows3 className="h-3.5 w-3.5 text-fg-muted" strokeWidth={1.75} />
              <span>{compact ? 'Compact' : 'Comfortable'}</span>
            </button>
          )}
          {showColumnToggle && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setColMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium text-fg-secondary hover:text-fg hover:bg-surface border border-transparent hover:border-border transition-colors duration-150 cursor-pointer"
              >
                <Columns3 className="h-3.5 w-3.5 text-fg-muted" strokeWidth={1.75} />
                <span>Columns</span>
              </button>
              {colMenuOpen && (
                <div className="absolute right-0 mt-1 w-44 bg-surface border border-border rounded-md shadow-overlay p-2 z-20 space-y-1">
                  {columns.map((col) => (
                    <label
                      key={col.key}
                      className="flex items-center gap-2 px-2 py-1 rounded-sm text-xs text-fg hover:bg-subtle cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={!hiddenCols[col.key]}
                        onChange={() =>
                          setHiddenCols((prev) => ({ ...prev, [col.key]: !prev[col.key] }))
                        }
                        className="accent-accent"
                      />
                      <span>{col.header}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-subtle border-b border-border">
            <tr>
              {visibleColumns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    'px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-fg-muted whitespace-nowrap',
                    col.align === 'right' && 'text-right'
                  )}
                >
                  {col.sortable && onSort ? (
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-fg transition-colors duration-150 cursor-pointer uppercase tracking-wider"
                    >
                      <span>{col.header}</span>
                      {sortKey === col.key ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
                        )
                      ) : (
                        <ArrowUpDown className="h-3.5 w-3.5 text-fg-muted" strokeWidth={1.75} />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
              {onRowClick && <th className="w-8 px-2" aria-label="Details" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((row) => {
              const key = rowKey(row);
              const isSelected = selectedRowKey === key;
              return (
                <tr
                  key={key}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                  className={cn(
                    'group transition-colors duration-150 ease-out',
                    isSelected ? 'bg-accent-tint' : 'bg-surface',
                    onRowClick && 'cursor-pointer hover:bg-subtle'
                  )}
                >
                  {visibleColumns.map((col, idx) => (
                    <td
                      key={col.key}
                      className={cn(
                        'px-4 text-sm text-fg whitespace-nowrap',
                        compact ? 'py-2' : 'py-3',
                        col.align === 'right' && 'text-right',
                        idx === 0 && isSelected && 'border-l-2 border-l-accent'
                      )}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                  {onRowClick && (
                    <td className={cn('px-3 text-right', compact ? 'py-2' : 'py-3')}>
                      <ChevronRight
                        className="h-4 w-4 text-fg-muted opacity-0 group-hover:opacity-100 transition-opacity duration-150 inline-block"
                        strokeWidth={1.75}
                      />
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {onPageChange && total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-border text-xs text-fg-secondary">
          <div className="flex items-center gap-3">
            <span className="tabular-nums">
              {startItem}–{endItem} of {total}
            </span>
            {onPageSizeChange && (
              <select
                aria-label="Rows per page"
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="h-7 px-2 rounded-sm border border-border bg-surface text-xs text-fg"
              >
                <option value={15}>15 / page</option>
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
              </select>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              Prev
            </Button>
            <span className="px-1 text-fg font-medium tabular-nums">
              {page} / {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              aria-label="Next page"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
