import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity } from 'lucide-react';
import { Badge, Card, CardContent, EmptyState, ErrorState, Skeleton, Tabs } from '../../components/ui';
import { apiFetch } from '../../lib/api';
import { formatDate, formatDateTime, formatINR } from '../../lib/format';

interface ActivityResponse {
  visits: Array<{ id: string; account_id: string; borrower_name: string; distance_flagged: number; checked_in_at: string }>;
  notes: Array<{ id: string; account_id: string; borrower_name: string; outcome: string; note_text: string; created_at: string }>;
  promises: Array<{ id: string; account_id: string; borrower_name: string; promised_amount: number; due_date: string; status: string }>;
}

export function AgentActivityPage() {
  const [tab, setTab] = useState('visits');

  useEffect(() => {
    document.title = 'Activity — RecoverIQ';
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['agent', 'activity'],
    queryFn: () => apiFetch<ActivityResponse>('/agent/activity'),
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-fg">My activity</h1>
        <p className="text-xs text-fg-secondary">Recent check-ins, visit notes, and promises.</p>
      </div>

      <Tabs
        activeId={tab}
        onChange={setTab}
        items={[
          { id: 'visits', label: 'Visits', count: data.visits.length },
          { id: 'notes', label: 'Notes', count: data.notes.length },
          { id: 'promises', label: 'Promises', count: data.promises.length },
        ]}
      />

      {tab === 'visits' && (
        <div className="space-y-2.5">
          {data.visits.length === 0 ? (
            <Card>
              <EmptyState icon={Activity} title="No field check-ins recorded yet." />
            </Card>
          ) : (
            data.visits.map((v) => (
              <Card key={v.id}>
                <CardContent className="p-3.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-fg tabular-nums">
                      {v.account_id} · {v.borrower_name}
                    </p>
                    <p className="text-fg-muted mt-0.5 tabular-nums">{formatDateTime(v.checked_in_at)}</p>
                  </div>
                  <Badge dot tone={v.distance_flagged ? 'red' : 'green'}>
                    {v.distance_flagged ? 'Distance flag' : 'Verified'}
                  </Badge>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'notes' && (
        <div className="space-y-2.5">
          {data.notes.length === 0 ? (
            <Card>
              <EmptyState icon={Activity} title="No visit notes saved yet." />
            </Card>
          ) : (
            data.notes.map((n) => (
              <Card key={n.id}>
                <CardContent className="p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-fg tabular-nums">
                      {n.account_id} · {n.borrower_name}
                    </span>
                    <Badge tone="neutral">{n.outcome.replace('_', ' ')}</Badge>
                  </div>
                  <p className="text-fg-secondary">{n.note_text}</p>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'promises' && (
        <div className="space-y-2.5">
          {data.promises.length === 0 ? (
            <Card>
              <EmptyState icon={Activity} title="No promises tracked yet." />
            </Card>
          ) : (
            data.promises.map((p) => (
              <Card key={p.id}>
                <CardContent className="p-3.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-fg tabular-nums">
                      {p.account_id} · {formatINR(p.promised_amount)}
                    </p>
                    <p className="text-fg-muted mt-0.5 tabular-nums">Due {formatDate(p.due_date)}</p>
                  </div>
                  <Badge dot tone={p.status === 'kept' ? 'green' : p.status === 'broken' ? 'red' : 'amber'}>
                    {p.status}
                  </Badge>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}
