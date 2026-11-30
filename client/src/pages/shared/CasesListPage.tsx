import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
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
  Select,
  Table,
  TableSkeleton,
  useToast,
} from '../../components/ui';
import { CaseStatusBadge, RiskBadge } from '../../components/cases/StatusBadge';
import { apiFetch } from '../../lib/api';
import { formatINR } from '../../lib/format';

export interface CaseRow {
  id: string;
  account_id: string;
  borrower_name: string;
  borrower_phone: string;
  city: string;
  pincode: string;
  loan_type: string;
  overdue_amount: number;
  days_overdue: number;
  missed_emis: number;
  bucket: string;
  status: string;
  risk_score: number | null;
  channel: 'field' | 'digital' | null;
  assigned_agent_name: string | null;
  is_default_flagged: number;
}

interface CasesResponse {
  data: CaseRow[];
  page: number;
  pageSize: number;
  total: number;
}

export function CasesListPage({ basePath }: { basePath: '/l1' | '/l2' }) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [bucket, setBucket] = useState('');
  const [risk, setRisk] = useState('');
  const [sort, setSort] = useState('risk_score');
  const [dir, setDir] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    document.title = 'Portfolio cases — RecoverIQ';
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['cases', page, pageSize, q, status, bucket, risk, sort, dir],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        sort,
        dir,
      });
      if (q) params.set('q', q);
      if (status) params.set('status', status);
      if (bucket) params.set('bucket', bucket);
      if (risk) params.set('risk', risk);
      return apiFetch<CasesResponse>(`/cases?${params.toString()}`);
    },
  });

  const scorePendingMutation = useMutation({
    mutationFn: () => apiFetch<{ scoredCount: number }>('/cases/score-pending', { method: 'POST' }),
    onSuccess: (res) => {
      toast(`Scored ${res.scoredCount} pending case(s).`, 'success');
      queryClient.invalidateQueries({ queryKey: ['cases'] });
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Scoring failed', 'error'),
  });

  const handleSort = (key: string) => {
    if (sort === key) {
      setDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSort(key);
      setDir('desc');
    }
    setPage(1);
  };

  const columns: Column<CaseRow>[] = [
    {
      key: 'account_id',
      header: 'Account',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-medium text-fg tabular-nums">{row.account_id}</p>
          <p className="text-xs text-fg-muted">{row.loan_type}</p>
        </div>
      ),
    },
    {
      key: 'borrower',
      header: 'Borrower',
      render: (row) => (
        <div>
          <p className="text-fg">{row.borrower_name}</p>
          <p className="text-xs text-fg-muted tabular-nums">
            {row.borrower_phone} · {row.pincode}
          </p>
        </div>
      ),
    },
    {
      key: 'overdue_amount',
      header: 'Overdue',
      sortable: true,
      align: 'right',
      render: (row) => <span className="font-medium text-fg tabular-nums">{formatINR(row.overdue_amount)}</span>,
    },
    {
      key: 'days_overdue',
      header: 'DPD',
      sortable: true,
      render: (row) => (
        <span className="tabular-nums">
          {row.days_overdue}d <span className="text-xs text-fg-muted">({row.bucket})</span>
        </span>
      ),
    },
    {
      key: 'risk_score',
      header: 'Risk',
      sortable: true,
      render: (row) => <RiskBadge score={row.risk_score} />,
    },
    {
      key: 'channel',
      header: 'Channel',
      render: (row) =>
        row.channel ? (
          <Badge dot tone={row.channel === 'field' ? 'accent' : 'neutral'}>
            {row.channel}
          </Badge>
        ) : (
          <span className="text-xs text-fg-muted">—</span>
        ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (row) => <CaseStatusBadge status={row.status} />,
    },
    {
      key: 'agent',
      header: 'Assigned Agent',
      render: (row) => row.assigned_agent_name || <span className="text-xs text-fg-muted">Unassigned</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">Portfolio cases</h1>
          <p className="text-xs text-fg-secondary mt-0.5">
            One shared record per overdue account across field and digital channels.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          loading={scorePendingMutation.isPending}
          onClick={() => scorePendingMutation.mutate()}
        >
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
          Score all new
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <CardTitle>All cases</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              placeholder="Account ID, name, PIN..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              className="w-48 h-9"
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
                { value: 'new', label: 'New' },
                { value: 'scored', label: 'Scored' },
                { value: 'assigned', label: 'Assigned' },
                { value: 'visited', label: 'Visited' },
                { value: 'noted', label: 'Noted' },
                { value: 'verified', label: 'Verified' },
                { value: 'unconfirmed', label: 'Unconfirmed' },
                { value: 'paused', label: 'Paused' },
                { value: 'promised', label: 'Promised' },
                { value: 'paid', label: 'Paid' },
                { value: 'escalated', label: 'Escalated' },
              ]}
            />
            <Select
              value={bucket}
              onChange={(e) => {
                setBucket(e.target.value);
                setPage(1);
              }}
              className="w-32 h-9"
              placeholder="All buckets"
              options={[
                { value: '1-30', label: '1-30 d' },
                { value: '31-60', label: '31-60 d' },
                { value: '61-90', label: '61-90 d' },
                { value: '90+', label: '90+ d' },
              ]}
            />
            <Select
              value={risk}
              onChange={(e) => {
                setRisk(e.target.value);
                setPage(1);
              }}
              className="w-32 h-9"
              placeholder="All risk"
              options={[
                { value: 'high', label: 'High (70+)' },
                { value: 'medium', label: 'Med (40-69)' },
                { value: 'low', label: 'Low (<40)' },
              ]}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <TableSkeleton cols={8} rows={8} />
          ) : isError ? (
            <div className="p-4">
              <ErrorState onRetry={() => refetch()} />
            </div>
          ) : !data || data.data.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No cases match the current filters."
              actionLabel="Reset filters"
              onAction={() => {
                setQ('');
                setStatus('');
                setBucket('');
                setRisk('');
                setPage(1);
              }}
            />
          ) : (
            <Table
              columns={columns}
              data={data.data}
              rowKey={(r) => r.id}
              onRowClick={(r) => navigate(`${basePath}/cases/${r.id}`)}
              sortKey={sort}
              sortDir={dir}
              onSort={handleSort}
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
              showDensityToggle
              showColumnToggle
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
