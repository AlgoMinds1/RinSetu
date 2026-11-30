import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Briefcase, CheckCircle2, IndianRupee, MapPin } from 'lucide-react';
import { Card, CardContent, ErrorState, Skeleton, StatTile } from '../../components/ui';
import { apiFetch } from '../../lib/api';
import { formatINR } from '../../lib/format';

interface ProfileResponse {
  profile: {
    name: string;
    email: string;
    home_pincode: string | null;
    open_cases: number;
    visits_today: number;
    paid_cases: number;
    collected_amount: number;
  };
}

export function AgentProfilePage() {
  useEffect(() => {
    document.title = 'Profile — RecoverIQ';
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['agent', 'profile'],
    queryFn: () => apiFetch<ProfileResponse>('/agent/profile'),
  });

  if (isLoading) return <Skeleton className="h-56 w-full" />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  const p = data.profile;

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-5">
          <p className="text-base font-semibold text-fg">{p.name}</p>
          <p className="text-xs text-fg-secondary mt-0.5">{p.email}</p>
          <p className="text-xs text-fg-muted mt-1 tabular-nums">Home PIN: {p.home_pincode || '—'}</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <StatTile label="Open cases" value={p.open_cases} icon={Briefcase} />
        <StatTile label="Visits today" value={p.visits_today} icon={MapPin} />
        <StatTile label="Cases paid" value={p.paid_cases} icon={CheckCircle2} />
        <StatTile label="Collected" value={formatINR(p.collected_amount)} icon={IndianRupee} />
      </div>
    </div>
  );
}
