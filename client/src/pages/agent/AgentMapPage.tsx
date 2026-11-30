import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapPin } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, EmptyState, ErrorState, Skeleton } from '../../components/ui';
import { LeafletMap } from '../../components/map/LeafletMap';
import { apiFetch } from '../../lib/api';
import { formatINR } from '../../lib/format';

interface MapCase {
  id: string;
  account_id: string;
  borrower_name: string;
  overdue_amount: number;
  pincode: string;
  lat: number | null;
  lng: number | null;
}

export function AgentMapPage() {
  useEffect(() => {
    document.title = 'Field Map — RecoverIQ';
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['agent', 'map'],
    queryFn: () => apiFetch<{ data: MapCase[] }>('/agent/map'),
  });

  if (isLoading) return <Skeleton className="h-80 w-full" />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  const markers = (data?.data || [])
    .filter((c) => c.lat !== null && c.lng !== null)
    .map((c) => ({
      id: c.id,
      lat: c.lat!,
      lng: c.lng!,
      title: `${c.account_id} · ${c.borrower_name}`,
      subtitle: `${formatINR(c.overdue_amount)} · PIN ${c.pincode}`,
    }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-fg">Today&apos;s route map</h1>
        <p className="text-xs text-fg-secondary">Assigned open cases plotted by borrower PIN coordinates.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="tabular-nums">{markers.length} pinned case(s)</CardTitle>
        </CardHeader>
        <CardContent>
          {markers.length === 0 ? (
            <EmptyState icon={MapPin} title="No open cases with coordinates." />
          ) : (
            <LeafletMap className="h-96" markers={markers} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
