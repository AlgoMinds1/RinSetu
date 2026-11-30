import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Briefcase, ChevronRight, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Input,
  Select,
  Skeleton,
} from '../../components/ui';
import { CaseStatusBadge, RiskBadge } from '../../components/cases/StatusBadge';
import { apiFetch } from '../../lib/api';
import { cn } from '../../lib/cn';
import { formatINR } from '../../lib/format';

interface WorklistItem {
  id: string;
  account_id: string;
  loan_type: string;
  overdue_amount: number;
  days_overdue: number;
  bucket: string;
  pincode: string;
  status: string;
  risk_score: number | null;
  risk_reasons: string[];
  borrower_name: string;
  borrower_phone: string;
  city: string;
}

interface WorklistResponse {
  data: WorklistItem[];
  page: number;
  pageSize: number;
  total: number;
}

function leftRiskBorder(score: number | null): string {
  if (score === null) return 'border-l-border-strong';
  if (score >= 70) return 'border-l-danger-dot';
  if (score >= 40) return 'border-l-warning-dot';
  return 'border-l-success-dot';
}

export function AgentWorklistPage() {
  const navigate = useNavigate();
  const [pageSize, setPageSize] = useState(12);
  const [q, setQ] = useState('');
  const [risk, setRisk] = useState('');
  const [bucket, setBucket] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    document.title = 'Worklist — RecoverIQ';
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['agent', 'worklist', pageSize, q, risk, bucket, status],
    queryFn: () => {
      const params = new URLSearchParams({ page: '1', pageSize: String(pageSize) });
      if (q) params.set('q', q);
      if (risk) params.set('risk', risk);
      if (bucket) params.set('bucket', bucket);
      if (status) params.set('status', status);
      return apiFetch<WorklistResponse>(`/agent/worklist?${params.toString()}`);
    },
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-fg">Field worklist</h1>
        <p className="text-xs text-fg-secondary">Ranked by risk score and overdue amount.</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Input
          placeholder="Account, name, PIN..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="col-span-2 h-10"
        />
        <Select
          value={risk}
          onChange={(e) => setRisk(e.target.value)}
          placeholder="All risk"
          options={[
            { value: 'high', label: 'High (70+)' },
            { value: 'medium', label: 'Med (40-69)' },
            { value: 'low', label: 'Low (<40)' },
          ]}
        />
        <Select
          value={bucket}
          onChange={(e) => setBucket(e.target.value)}
          placeholder="All buckets"
          options={[
            { value: '1-30', label: '1-30 d' },
            { value: '31-60', label: '31-60 d' },
            { value: '61-90', label: '61-90 d' },
            { value: '90+', label: '90+ d' },
          ]}
        />
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          placeholder="All statuses"
          className="col-span-2"
          options={[
            { value: 'assigned', label: 'Assigned' },
            { value: 'visited', label: 'Visited' },
            { value: 'noted', label: 'Noted' },
            { value: 'verified', label: 'Verified' },
            { value: 'promised', label: 'Promised' },
            { value: 'paused', label: 'Paused' },
          ]}
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !data || data.data.length === 0 ? (
        <Card>
          <EmptyState
            icon={Briefcase}
            title="No assigned cases match your filters."
            actionLabel="Clear filters"
            onAction={() => {
              setQ('');
              setRisk('');
              setBucket('');
              setStatus('');
            }}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {data.data.map((item) => (
            <Card
              key={item.id}
              interactive
              onClick={() => navigate(`/agent/cases/${item.id}`)}
              className={cn('border-l-4', leftRiskBorder(item.risk_score))}
            >
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-fg-muted tabular-nums">{item.account_id}</span>
                      <CaseStatusBadge status={item.status} />
                    </div>
                    <p className="text-base font-semibold text-fg mt-1">{item.borrower_name}</p>
                    <p className="text-xs text-fg-muted flex items-center gap-1 mt-0.5 tabular-nums">
                      <MapPin className="h-3 w-3" strokeWidth={1.75} />
                      <span>
                        {item.city} · PIN {item.pincode} · {item.days_overdue}d ({item.bucket})
                      </span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-fg tabular-nums">{formatINR(item.overdue_amount)}</p>
                    <div className="mt-1">
                      <RiskBadge score={item.risk_score} />
                    </div>
                  </div>
                </div>

                {item.risk_reasons.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {item.risk_reasons.slice(0, 3).map((r) => (
                      <Badge key={r} tone="neutral">
                        {r}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-border text-xs text-fg-secondary">
                  <span className="tabular-nums">{item.borrower_phone}</span>
                  <span className="inline-flex items-center gap-1 font-medium text-accent-text">
                    Open case
                    <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}

          {data.data.length < data.total && (
            <Button
              variant="secondary"
              className="w-full h-11"
              onClick={() => setPageSize((s) => s + 12)}
            >
              Load more ({data.data.length} of {data.total})
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
