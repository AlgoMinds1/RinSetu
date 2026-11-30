import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Column,
  EmptyState,
  ErrorState,
  Table,
  TableSkeleton,
} from '../../components/ui';
import { apiFetch } from '../../lib/api';

interface TeamRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  home_pincode: string | null;
  open_cases: number;
  visits_today: number;
  confirmation_rate: number | null;
}

export function TeamPage() {
  useEffect(() => {
    document.title = 'Team — RecoverIQ';
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['analytics', 'team'],
    queryFn: () => apiFetch<{ data: TeamRow[] }>('/analytics/team'),
  });

  const columns: Column<TeamRow>[] = [
    {
      key: 'name',
      header: 'Agent',
      render: (row) => (
        <div>
          <p className="font-medium text-fg">{row.name}</p>
          <p className="text-xs text-fg-muted">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'pincode',
      header: 'Home PIN',
      render: (row) => <span className="tabular-nums">{row.home_pincode || '—'}</span>,
    },
    {
      key: 'open_cases',
      header: 'Open Cases',
      align: 'right',
      render: (row) => <span className="font-medium tabular-nums">{row.open_cases}</span>,
    },
    {
      key: 'visits_today',
      header: 'Visits Today',
      align: 'right',
      render: (row) => <span className="tabular-nums">{row.visits_today}</span>,
    },
    {
      key: 'confirmation_rate',
      header: 'Confirmation Rate',
      align: 'right',
      render: (row) =>
        row.confirmation_rate !== null ? (
          <Badge dot tone={row.confirmation_rate >= 70 ? 'green' : 'amber'} className="tabular-nums">
            {row.confirmation_rate}%
          </Badge>
        ) : (
          <span className="text-xs text-fg-muted">No data</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-fg">Field team</h1>
        <p className="text-xs text-fg-secondary mt-0.5">Active agents, open workload, daily visits, and borrower confirmation rate.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active agents</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <TableSkeleton cols={5} rows={6} />
          ) : isError ? (
            <div className="p-4">
              <ErrorState onRetry={() => refetch()} />
            </div>
          ) : !data || data.data.length === 0 ? (
            <EmptyState icon={Users} title="No active field agents found." />
          ) : (
            <Table columns={columns} data={data.data} rowKey={(r) => r.id} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
