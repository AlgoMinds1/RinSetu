import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, PhoneCall, ShieldAlert } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Column,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Table,
  TableSkeleton,
  Tabs,
  useToast,
} from '../../components/ui';
import { apiFetch } from '../../lib/api';
import { formatDate, formatINR } from '../../lib/format';

interface PromiseRow {
  id: string;
  case_id: string;
  account_id: string;
  borrower_name: string;
  borrower_phone: string;
  agent_name: string | null;
  promised_amount: number;
  due_date: string;
  status: string;
  case_status: string;
  broken_promises_count: number;
  contacted_at: string | null;
}

interface PromisesResponse {
  data: PromiseRow[];
  page: number;
  pageSize: number;
  total: number;
}

export function PromisesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState('due_soon');
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [escalateTarget, setEscalateTarget] = useState<PromiseRow | null>(null);
  const [escalateReason, setEscalateReason] = useState('');

  useEffect(() => {
    document.title = 'Promises — RecoverIQ';
  }, []);

  const queryKey = ['promises', tab, page, q];

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey,
    queryFn: () => {
      const params = new URLSearchParams({ tab, page: String(page), pageSize: '15' });
      if (q) params.set('q', q);
      return apiFetch<PromisesResponse>(`/promises?${params.toString()}`);
    },
  });

  const contactedMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/promises/${id}/contacted`, { method: 'POST' }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey });
      const prev = queryClient.getQueryData<PromisesResponse>(queryKey);
      if (prev) {
        queryClient.setQueryData<PromisesResponse>(queryKey, {
          ...prev,
          data: prev.data.map((r) => (r.id === id ? { ...r, contacted_at: new Date().toISOString() } : r)),
        });
      }
      return { prev };
    },
    onError: (err, _id, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(queryKey, ctx.prev);
      toast(err instanceof Error ? err.message : 'Failed to mark contacted', 'error');
    },
    onSuccess: () => {
      toast('Marked as contacted.', 'success');
      queryClient.invalidateQueries({ queryKey: ['promises'] });
    },
  });

  const escalateMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiFetch(`/promises/${id}/escalate`, { method: 'POST', body: JSON.stringify({ reason }) }),
    onSuccess: () => {
      toast('Case escalated to L1 Manager.', 'success');
      setEscalateTarget(null);
      setEscalateReason('');
      queryClient.invalidateQueries({ queryKey: ['promises'] });
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Escalation failed', 'error'),
  });

  const columns: Column<PromiseRow>[] = [
    {
      key: 'account',
      header: 'Account',
      render: (row) => (
        <div>
          <p className="font-medium text-fg tabular-nums">{row.account_id}</p>
          <p className="text-xs text-fg-muted">{row.borrower_name}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Promised',
      align: 'right',
      render: (row) => <span className="font-medium tabular-nums">{formatINR(row.promised_amount)}</span>,
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (row) => <span className="tabular-nums">{formatDate(row.due_date)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge dot tone={row.status === 'kept' ? 'green' : row.status === 'broken' ? 'red' : 'amber'}>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'agent',
      header: 'Agent',
      render: (row) => row.agent_name || <span className="text-xs text-fg-muted">—</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={Boolean(row.contacted_at)}
            onClick={() => contactedMutation.mutate(row.id)}
          >
            <PhoneCall className="h-3.5 w-3.5" strokeWidth={1.75} />
            {row.contacted_at ? 'Contacted' : 'Mark contacted'}
          </Button>
          {row.case_status !== 'escalated' && row.status !== 'kept' && (
            <Button size="sm" variant="secondary" onClick={() => setEscalateTarget(row)}>
              <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
              Escalate
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-fg">Promise-to-Pay tracker</h1>
        <p className="text-xs text-fg-secondary mt-0.5">
          Overdue promises are automatically flagged broken and escalated when past the rules threshold.
        </p>
      </div>

      <Tabs
        activeId={tab}
        onChange={(id) => {
          setTab(id);
          setPage(1);
        }}
        items={[
          { id: 'due_soon', label: 'Due soon' },
          { id: 'kept', label: 'Kept' },
          { id: 'broken', label: 'Broken' },
          { id: 'all', label: 'All' },
        ]}
      />

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CardTitle>Promises</CardTitle>
          <Input
            placeholder="Search account or borrower..."
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            className="w-56 h-9"
          />
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <TableSkeleton cols={6} rows={6} />
          ) : isError ? (
            <div className="p-4">
              <ErrorState onRetry={() => refetch()} />
            </div>
          ) : !data || data.data.length === 0 ? (
            <EmptyState icon={CalendarClock} title="No promises in this view." />
          ) : (
            <Table
              columns={columns}
              data={data.data}
              rowKey={(r) => r.id}
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              onPageChange={setPage}
            />
          )}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(escalateTarget)}
        onClose={() => setEscalateTarget(null)}
        title={`Escalate ${escalateTarget?.account_id || 'case'} to L1`}
      >
        {escalateTarget && (
          <div className="space-y-4">
            <p className="text-sm text-fg-secondary">
              Escalate <span className="font-semibold text-fg">{escalateTarget.borrower_name}</span> (
              {formatINR(escalateTarget.promised_amount)}) to Senior L1 Manager review?
            </p>
            <Input
              label="Escalation reason"
              value={escalateReason}
              onChange={(e) => setEscalateReason(e.target.value)}
              placeholder="e.g. Repeated missed promise dates"
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEscalateTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                loading={escalateMutation.isPending}
                onClick={() => escalateMutation.mutate({ id: escalateTarget.id, reason: escalateReason })}
              >
                Escalate to L1
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
