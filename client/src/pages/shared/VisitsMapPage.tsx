import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapPin } from 'lucide-react';
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, ErrorState, Skeleton } from '../../components/ui';
import { LeafletMap } from '../../components/map/LeafletMap';
import { apiFetch } from '../../lib/api';
import { formatDateTime } from '../../lib/format';

interface VisitMarker {
  id: string;
  account_id: string;
  borrower_name: string;
  agent_name: string | null;
  lat: number;
  lng: number;
  distance_km: number | null;
  distance_flagged: number;
  checked_in_at: string;
}

export function VisitsMapPage() {
  useEffect(() => {
    document.title = 'Visits Map — RecoverIQ';
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['analytics', 'visits-map'],
    queryFn: () => apiFetch<{ data: VisitMarker[] }>('/analytics/visits-map'),
  });

  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  const visits = data?.data || [];
  const flaggedCount = visits.filter((v) => v.distance_flagged === 1).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">Field visits map</h1>
          <p className="text-xs text-fg-secondary mt-0.5">
            GPS check-ins plotted against borrower PINs. Flagged markers indicate distance beyond rules threshold.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge dot tone="neutral" className="tabular-nums">
            {visits.length} check-ins
          </Badge>
          {flaggedCount > 0 && (
            <Badge dot tone="red" className="tabular-nums">
              {flaggedCount} distance flagged
            </Badge>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Check-in locations</CardTitle>
        </CardHeader>
        <CardContent>
          {visits.length === 0 ? (
            <EmptyState icon={MapPin} title="No GPS check-ins recorded yet." />
          ) : (
            <LeafletMap
              className="h-96"
              markers={visits.map((v) => ({
                id: v.id,
                lat: v.lat,
                lng: v.lng,
                flagged: v.distance_flagged === 1,
                title: `${v.account_id} · ${v.agent_name || 'Agent'}`,
                subtitle: `${formatDateTime(v.checked_in_at)}${
                  v.distance_km !== null ? ` · ${v.distance_km} km from PIN` : ''
                }`,
              }))}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
