import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Briefcase, CalendarClock, IndianRupee, MapPin } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Skeleton,
  StatTile,
  Timeline,
} from '../../components/ui';
import { apiFetch } from '../../lib/api';
import { formatINR } from '../../lib/format';

interface OverviewResponse {
  stats: {
    openCases: number;
    visitsToday: number;
    promisesDue: number;
    openDisputes: number;
    collectedThisMonth: number;
  };
  ageingBuckets: Array<{ bucket: string; count: number; amount: number }>;
  recentActivity: Array<{
    id: string;
    actor_name: string | null;
    actor_role: string;
    action: string;
    entity_type: string;
    entity_id: string;
    created_at: string;
  }>;
}

export function ManagerOverviewPage({ title }: { title: string }) {
  useEffect(() => {
    document.title = `${title} — RecoverIQ`;
  }, [title]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['analytics', 'manager-overview'],
    queryFn: () => apiFetch<OverviewResponse>('/analytics/manager-overview'),
  });

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return <ErrorState onRetry={() => refetch()} />;
  }

  const s = data.stats;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-fg">{title}</h1>
        <p className="text-xs text-fg-secondary mt-0.5">Live portfolio snapshot across field and digital recovery.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <StatTile label="Open cases" value={s.openCases} icon={Briefcase} />
        <StatTile label="Visits today" value={s.visitsToday} icon={MapPin} />
        <StatTile label="Promises due" value={s.promisesDue} icon={CalendarClock} />
        <StatTile label="Open disputes" value={s.openDisputes} icon={AlertTriangle} />
        <StatTile label="Collected (month)" value={formatINR(s.collectedThisMonth)} icon={IndianRupee} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Cases by ageing bucket</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.ageingBuckets} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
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
                <Bar dataKey="count" fill="var(--color-ink)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
          </CardHeader>
          <CardContent className="max-h-64 overflow-y-auto">
            <Timeline
              entries={data.recentActivity.map((a) => ({
                id: a.id,
                title: a.action.replace(/_/g, ' '),
                subtitle: `${a.actor_name || 'System'} (${a.actor_role})`,
                timestamp: a.created_at,
                tone: 'neutral',
              }))}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
