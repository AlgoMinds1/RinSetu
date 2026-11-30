import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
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
import { formatDateTime } from '../../lib/format';

interface MessageRow {
  id: string;
  case_id: string;
  account_id: string;
  borrower_name: string;
  channel: string;
  type: string;
  recipient_masked: string;
  body: string;
  verification_token: string | null;
  otp_code: string | null;
  status: string;
  created_at: string;
}

interface MessagesResponse {
  data: MessageRow[];
  page: number;
  pageSize: number;
  total: number;
}

export function MessagesPage() {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    document.title = 'Messages (simulated) — RecoverIQ';
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['messages', page, q, type, status],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: '15' });
      if (q) params.set('q', q);
      if (type) params.set('type', type);
      if (status) params.set('status', status);
      return apiFetch<MessagesResponse>(`/messages?${params.toString()}`);
    },
  });

  const columns: Column<MessageRow>[] = [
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
      key: 'channel',
      header: 'Channel',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Badge tone="neutral">{row.channel.toUpperCase()}</Badge>
          <Badge tone="info">{row.type}</Badge>
        </div>
      ),
    },
    {
      key: 'body',
      header: 'Message (SIMULATED)',
      render: (row) => (
        <div className="max-w-md whitespace-normal">
          <p className="text-xs text-fg">{row.body}</p>
          {row.verification_token && (
            <div className="flex items-center gap-3 mt-1 text-xs">
              <Link
                to={`/b/${row.verification_token}`}
                className="text-accent-text font-medium hover:underline underline-offset-4"
              >
                Open /b/{row.verification_token}
              </Link>
              {row.otp_code && <span className="text-fg-muted tabular-nums">OTP: {row.otp_code}</span>}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge dot tone={row.status === 'sent' ? 'green' : 'amber'}>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'created_at',
      header: 'Time',
      render: (row) => <span className="text-xs text-fg-muted tabular-nums">{formatDateTime(row.created_at)}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-fg">Messages (simulated)</h1>
            <Badge tone="info">SIMULATED</Badge>
          </div>
          <p className="text-xs text-fg-secondary mt-0.5">
            Outbound SMS/WhatsApp reminders, payment links, and borrower verification links with demo OTPs.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CardTitle>Message log</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              placeholder="Search account or text..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              className="w-48 h-9"
            />
            <Select
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setPage(1);
              }}
              className="w-36 h-9"
              placeholder="All types"
              options={[
                { value: 'reminder', label: 'Reminder' },
                { value: 'verification', label: 'Verification' },
                { value: 'payment_link', label: 'Payment link' },
              ]}
            />
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-40 h-9"
              placeholder="All statuses"
              options={[
                { value: 'sent', label: 'Sent' },
                { value: 'blocked_quiet_hours', label: 'Blocked (quiet hrs)' },
              ]}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <TableSkeleton cols={5} rows={6} />
          ) : isError ? (
            <div className="p-4">
              <ErrorState onRetry={() => refetch()} />
            </div>
          ) : !data || data.data.length === 0 ? (
            <EmptyState icon={MessageSquare} title="No simulated messages match your filter." />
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
    </div>
  );
}
