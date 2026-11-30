import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Column,
  EmptyState,
  ErrorState,
  Input,
  Select,
  Table,
  TableSkeleton,
} from '../../components/ui';
import { apiFetch } from '../../lib/api';
import { formatDateTime, formatINR } from '../../lib/format';

interface DisputeRow {
  id: string;
  case_id: string;
  account_id: string;
  borrower_name: string;
  agent_name: string | null;
  mismatch_type: string;
  overdue_amount: number;
  status: string;
  created_at: string;
}

interface DisputesResponse {
  data: DisputeRow[];
  page: number;
  pageSize: number;
  total: number;
}

export function DisputesPage({ basePath }: { basePath: '/l1' | '/l2' }) {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('open');
  const [mismatchType, setMismatchType] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {
    document.title = 'Disputes — RecoverIQ';
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['disputes', page, status, mismatchType, q],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: '15' });
      if (status) params.set('status', status);
      if (mismatchType) params.set('mismatch_type', mismatchType);
      if (q) params.set('q', q);
      return apiFetch<DisputesResponse>(`/disputes?${params.toString()}`);
    },
  });

  const columns: Column<DisputeRow>[] = [
    {
      key: 'account',
      header: 'Case',
      render: (row) => (
        <div>
          <p className="font-medium text-fg tabular-nums">{row.account_id}</p>
          <p className="text-xs text-fg-muted">{row.borrower_name}</p>
        </div>
      ),
    },
    {
      key: 'mismatch',
      header: 'Mismatch',
      render: (row) => <Badge tone="red">{row.mismatch_type.replace('_', ' ')}</Badge>,
    },
    {
      key: 'overdue',
      header: 'Overdue',
      align: 'right',
      render: (row) => <span className="font-medium tabular-nums">{formatINR(row.overdue_amount)}</span>,
    },
    {
      key: 'agent',
      header: 'Agent',
      render: (row) => row.agent_name || '—',
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge dot tone={row.status === 'open' || row.status === 'in_review' ? 'amber' : 'green'}>
          {row.status.replace('_', ' ')}
        </Badge>
      ),
    },
    {
      key: 'created_at',
      header: 'Flagged',
      render: (row) => <span className="text-xs text-fg-muted tabular-nums">{formatDateTime(row.created_at)}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-fg">Disputes queue</h1>
        <p className="text-xs text-fg-secondary mt-0.5">
          Cases paused when a borrower corrects, denies, or reports cash paid on a visit note.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <CardTitle>Borrower mismatches</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              placeholder="Search account, borrower, agent..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              className="w-52 h-9"
            />
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-36 h-9"
              placeholder="All statuses"
              options={[
                { value: 'open', label: 'Open' },
                { value: 'resolved', label: 'Resolved' },
              ]}
            />
            <Select
              value={mismatchType}
              onChange={(e) => {
                setMismatchType(e.target.value);
                setPage(1);
              }}
              className="w-36 h-9"
              placeholder="All types"
              options={[
                { value: 'corrected', label: 'Corrected' },
                { value: 'denied', label: 'Denied' },
                { value: 'paid_cash', label: 'Paid cash' },
              ]}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <TableSkeleton cols={6} rows={6} />
          ) : isError ? (
            <div className="p-4">
              <ErrorState onRetry={() => refetch()} />
            </div>
          ) : !data || data.data.length === 0 ? (
            <EmptyState icon={AlertTriangle} title="No disputes match your filters." />
          ) : (
            <Table
              columns={columns}
              data={data.data}
              rowKey={(r) => r.id}
              onRowClick={(r) => navigate(`${basePath}/disputes/${r.id}`)}
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              onPageChange={setPage}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
