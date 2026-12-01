import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileCheck2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Column,
  Drawer,
  EmptyState,
  ErrorState,
  Input,
  Select,
  Table,
  TableSkeleton,
} from '../../components/ui';
import { API_BASE_URL, apiFetch } from '../../lib/api';
import { cn } from '../../lib/cn';
import { formatDateTime } from '../../lib/format';

interface AuditEntry {
  id: string;
  actor_id: string | null;
  actor_name: string | null;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  created_at: string;
}

interface AuditResponse {
  data: AuditEntry[];
  actions: string[];
  page: number;
  pageSize: number;
  total: number;
}

function buildDiffRows(before: Record<string, unknown> | null, after: Record<string, unknown> | null) {
  const keys = Array.from(new Set([...Object.keys(before || {}), ...Object.keys(after || {})]));
  return keys.map((k) => {
    const bVal = before?.[k];
    const aVal = after?.[k];
    const bStr = bVal === undefined ? '—' : typeof bVal === 'object' ? JSON.stringify(bVal) : String(bVal);
    const aStr = aVal === undefined ? '—' : typeof aVal === 'object' ? JSON.stringify(aVal) : String(aVal);
    return { key: k, before: bStr, after: aStr, changed: bStr !== aStr };
  });
}

export function AuditLogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedEntry, setSelectedEntry] = useState<AuditEntry | null>(null);

  const page = Math.max(1, Number(searchParams.get('page') || 1));
  const q = searchParams.get('q') || '';
  const role = searchParams.get('role') || '';
  const action = searchParams.get('action') || '';
  const entityType = searchParams.get('entity_type') || '';
  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';
  const sort = searchParams.get('sort') || 'created_at';
  const dir = (searchParams.get('dir') === 'asc' ? 'asc' : 'desc') as 'asc' | 'desc';

  useEffect(() => {
    document.title = 'Audit Log — RecoverIQ';
  }, []);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['audit', page, q, role, action, entityType, from, to, sort, dir],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: '20', sort, dir });
      if (q) params.set('q', q);
      if (role) params.set('role', role);
      if (action) params.set('action', action);
      if (entityType) params.set('entity_type', entityType);
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      return apiFetch<AuditResponse>(`/audit?${params.toString()}`);
    },
  });

  const exportUrl = (() => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (role) params.set('role', role);
    if (action) params.set('action', action);
    if (entityType) params.set('entity_type', entityType);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    return `${API_BASE_URL}/audit/export?${params.toString()}`;
  })();

  const handleSort = (key: string) => {
    const next = new URLSearchParams(searchParams);
    if (sort === key) next.set('dir', dir === 'asc' ? 'desc' : 'asc');
    else {
      next.set('sort', key);
      next.set('dir', 'desc');
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const columns: Column<AuditEntry>[] = [
    {
      key: 'created_at',
      header: 'Timestamp',
      sortable: true,
      render: (row) => <span className="text-xs text-fg-secondary tabular-nums">{formatDateTime(row.created_at)}</span>,
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (row) => (
        <div>
          <p className="font-medium text-fg">{row.actor_name || 'System'}</p>
          <Badge tone="neutral" className="mt-0.5">
            {row.actor_role}
          </Badge>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      sortable: true,
      render: (row) => <span className="text-xs font-medium text-fg">{row.action.replace(/_/g, ' ')}</span>,
    },
    {
      key: 'entity_type',
      header: 'Entity',
      sortable: true,
      render: (row) => (
        <div className="text-xs">
          <span className="text-fg-muted uppercase">{row.entity_type}</span> ·{' '}
          {row.entity_type === 'case' ? (
            <Link
              to={`/l1/cases/${row.entity_id}`}
              onClick={(e) => e.stopPropagation()}
              className="text-accent-text hover:underline font-medium tabular-nums"
            >
              {row.entity_id.slice(0, 12)}
            </Link>
          ) : row.entity_type === 'user' ? (
            <Link
              to="/l1/users"
              onClick={(e) => e.stopPropagation()}
              className="text-accent-text hover:underline font-medium tabular-nums"
            >
              {row.entity_id.slice(0, 12)}
            </Link>
          ) : (
            <span className="text-fg-secondary tabular-nums">{row.entity_id.slice(0, 12)}</span>
          )}
        </div>
      ),
    },
  ];

  const diffRows = selectedEntry ? buildDiffRows(selectedEntry.before, selectedEntry.after) : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">Audit log</h1>
          <p className="text-xs text-fg-secondary mt-0.5">
            Append-only trail of every state-changing action across all portals.
          </p>
        </div>
        <a
          href={exportUrl}
          className="h-9 px-3.5 rounded-md border border-border bg-surface text-xs font-medium text-fg inline-flex items-center gap-1.5 hover:bg-subtle transition-colors duration-150 self-start sm:self-auto"
        >
          <Download className="h-3.5 w-3.5 text-fg-muted" strokeWidth={1.75} />
          Export CSV
        </a>
      </div>

      <Card>
        <CardHeader className="space-y-3">
          <CardTitle>Filter entries</CardTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <Input
              placeholder="Search actor, action, ID..."
              value={q}
              onChange={(e) => updateParam('q', e.target.value)}
            />
            <Select
              value={role}
              onChange={(e) => updateParam('role', e.target.value)}
              placeholder="All roles"
              options={[
                { value: 'l1_manager', label: 'L1 Manager' },
                { value: 'l2_manager', label: 'L2 Manager' },
                { value: 'agent', label: 'Agent' },
                { value: 'borrower', label: 'Borrower' },
                { value: 'gateway', label: 'Gateway' },
                { value: 'system', label: 'System' },
              ]}
            />
            <Select
              value={action}
              onChange={(e) => updateParam('action', e.target.value)}
              placeholder="All actions"
              options={(data?.actions || []).map((a) => ({ value: a, label: a.replace(/_/g, ' ') }))}
            />
            <Select
              value={entityType}
              onChange={(e) => updateParam('entity_type', e.target.value)}
              placeholder="All entities"
              options={[
                { value: 'case', label: 'Case' },
                { value: 'user', label: 'User' },
                { value: 'rules_config', label: 'Rules' },
                { value: 'system', label: 'System' },
              ]}
            />
            <Input
              type="date"
              aria-label="From date"
              value={from}
              onChange={(e) => updateParam('from', e.target.value)}
            />
            <Input
              type="date"
              aria-label="To date"
              value={to}
              onChange={(e) => updateParam('to', e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <TableSkeleton cols={4} rows={8} />
          ) : isError ? (
            <div className="p-4">
              <ErrorState onRetry={() => refetch()} />
            </div>
          ) : !data || data.data.length === 0 ? (
            <EmptyState
              icon={FileCheck2}
              title="No audit entries match your filters."
              actionLabel="Reset filters"
              onAction={() => setSearchParams(new URLSearchParams())}
            />
          ) : (
            <Table
              columns={columns}
              data={data.data}
              rowKey={(r) => r.id}
              selectedRowKey={selectedEntry?.id}
              onRowClick={(r) => setSelectedEntry(r)}
              sortKey={sort}
              sortDir={dir}
              onSort={handleSort}
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              onPageChange={(p) => updateParam('page', String(p))}
            />
          )}
        </CardContent>
      </Card>

      <Drawer
        open={Boolean(selectedEntry)}
        onClose={() => setSelectedEntry(null)}
        title={selectedEntry ? selectedEntry.action.replace(/_/g, ' ') : 'Audit detail'}
      >
        {selectedEntry && (
          <div className="space-y-4">
            <div className="p-3 rounded-sm bg-subtle border border-border text-xs space-y-1">
              <p className="font-medium text-fg">
                {selectedEntry.actor_name || 'System'} ({selectedEntry.actor_role})
              </p>
              <p className="text-fg-muted tabular-nums">{formatDateTime(selectedEntry.created_at)}</p>
              <p className="text-fg-secondary break-all">
                Entity: {selectedEntry.entity_type} · {selectedEntry.entity_id}
              </p>
            </div>

            {diffRows.length === 0 ? (
              <p className="text-xs text-fg-muted">No before/after payload recorded for this event.</p>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">Field diff</p>
                <div className="border border-border rounded-sm divide-y divide-border">
                  {diffRows.map((row) => (
                    <div
                      key={row.key}
                      className={cn('p-3 text-xs space-y-1.5', row.changed && 'bg-warning-bg')}
                    >
                      <p className="font-medium text-fg">{row.key}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="min-w-0">
                          <span className="text-fg-muted block">Before</span>
                          <p className="text-fg-secondary break-words">{row.before}</p>
                        </div>
                        <div className="min-w-0">
                          <span className="text-fg-muted block">After</span>
                          <p className="text-fg break-words font-medium">{row.after}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
