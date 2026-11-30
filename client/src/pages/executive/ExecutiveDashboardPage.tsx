import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, IndianRupee, Percent, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Column,
  EmptyState,
  ErrorState,
  Select,
  Skeleton,
  StatTile,
  Table,
} from '../../components/ui';
import { apiFetch } from '../../lib/api';
import { formatINR } from '../../lib/format';

interface ExecutiveResponse {
  summary: {
    totalCases: number;
    paidCases: number;
    totalOverdue: number;
    collectedAmount: number;
    collectionRate: number;
    costPerRecovery: number;
    costAssumptions: { costPerVisitInr: number; costPerDigitalInr: number };
  };
  ageingBuckets: Array<{ bucket: string; cases: number; amount: number }>;
  agentPerformance: Array<{ name: string; assigned: number; paid: number; collected: number }>;
  fieldActivity: Array<{ day: string; visits: number }>;
  regionTable: Array<{
    city: string;
    total_cases: number;
    paid_cases: number;
    overdue_amount: number;
    collected_amount: number;
  }>;
}

export function ExecutiveDashboardPage() {
  const [range, setRange] = useState('30d');

  useEffect(() => {
    document.title = 'Executive Dashboard — RecoverIQ';
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['analytics', 'executive', range],
    queryFn: () => apiFetch<ExecutiveResponse>(`/analytics/executive?range=${range}`),
  });

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return <ErrorState onRetry={() => refetch()} />;
  }

  const s = data.summary;

  const regionColumns: Column<ExecutiveResponse['regionTable'][number]>[] = [
    { key: 'city', header: 'City / Region', render: (r) => <span className="font-medium text-fg">{r.city}</span> },
    {
      key: 'cases',
      header: 'Cases',
      align: 'right',
      render: (r) => <span className="tabular-nums">{r.total_cases}</span>,
    },
    {
      key: 'paid',
      header: 'Paid',
      align: 'right',
      render: (r) => <span className="tabular-nums">{r.paid_cases}</span>,
    },
    {
      key: 'overdue',
      header: 'Total Overdue',
      align: 'right',
      render: (r) => <span className="tabular-nums">{formatINR(r.overdue_amount)}</span>,
    },
    {
      key: 'collected',
      header: 'Collected',
      align: 'right',
      render: (r) => <span className="font-medium text-success-text tabular-nums">{formatINR(r.collected_amount)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-fg">Executive dashboard</h1>
            <Badge tone="neutral">View-only</Badge>
          </div>
          <p className="text-xs text-fg-secondary mt-0.5">
            Portfolio recovery performance, ageing distribution, and regional breakdown.
          </p>
        </div>
        <div className="w-40">
          <Select
            aria-label="Date range"
            value={range}
            onChange={(e) => setRange(e.target.value)}
            options={[
              { value: '7d', label: 'Last 7 days' },
              { value: '30d', label: 'Last 30 days' },
              { value: '90d', label: 'Last 90 days' },
              { value: 'all', label: 'All time' },
            ]}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile
          label="Collection rate"
          value={`${s.collectionRate}%`}
          hint={`${s.paidCases} of ${s.totalCases} cases paid`}
          icon={Percent}
        />
        <StatTile label="Total collected" value={formatINR(s.collectedAmount)} icon={IndianRupee} />
        <StatTile label="Total overdue" value={formatINR(s.totalOverdue)} icon={TrendingUp} />
        <StatTile
          label="Cost per recovery (est.)"
          value={formatINR(s.costPerRecovery)}
          hint={`₹${s.costAssumptions.costPerVisitInr}/visit · ₹${s.costAssumptions.costPerDigitalInr}/digital`}
          icon={BarChart3}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Ageing buckets</CardTitle>
            <CardDescription>Overdue case count by DPD bucket</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            {data.ageingBuckets.length === 0 ? (
              <EmptyState icon={BarChart3} title="No cases in selected range." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.ageingBuckets}>
                  <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="bucket" tick={{ fontSize: 12, fill: 'var(--color-fg-muted)' }} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--color-fg-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--color-surface)',
                      borderColor: 'var(--color-border)',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="cases" fill="var(--color-ink)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Agent performance</CardTitle>
            <CardDescription>Collected amount (₹) per field agent</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            {data.agentPerformance.length === 0 ? (
              <EmptyState icon={BarChart3} title="No agent data in selected range." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.agentPerformance}>
                  <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-fg-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--color-fg-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--color-surface)',
                      borderColor: 'var(--color-border)',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="collected" fill="var(--color-accent)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Field activity over time</CardTitle>
          </CardHeader>
          <CardContent className="h-56">
            {data.fieldActivity.length === 0 ? (
              <EmptyState icon={BarChart3} title="No field visits recorded in this range." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.fieldActivity}>
                  <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--color-fg-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--color-fg-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--color-surface)',
                      borderColor: 'var(--color-border)',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="visits" stroke="var(--color-accent)" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>City &amp; State Sentiment</CardTitle>
              <Badge tone="neutral">Coming in Phase 2</Badge>
            </div>
            <CardDescription>Aggregated repayment mood from verified borrower notes</CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-fg-secondary leading-relaxed">
            In Phase 2, confirmed visit notes (`eligible_for_sentiment = true`) will feed the FastAPI NLP pipeline to
            display city- and state-level repayment sentiment here. Unconfirmed and disputed notes are excluded.
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Regional breakdown</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {data.regionTable.length === 0 ? (
            <EmptyState icon={BarChart3} title="No regional data in selected range." />
          ) : (
            <Table columns={regionColumns} data={data.regionTable} rowKey={(r) => r.city} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
