import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Info, Sparkles } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Skeleton,
  Stepper,
  Timeline,
  TimelineEntry,
  useToast,
} from '../../components/ui';
import { CaseStatusBadge, RiskBadge } from '../../components/cases/StatusBadge';
import { apiFetch } from '../../lib/api';
import { formatDateTime, formatINR } from '../../lib/format';

interface CaseDetailResponse {
  case: {
    id: string;
    account_id: string;
    borrower_name: string;
    borrower_phone: string;
    borrower_address: string;
    city: string;
    state: string;
    pincode: string;
    loan_type: string;
    principal_amount: number;
    overdue_amount: number;
    days_overdue: number;
    missed_emis: number;
    broken_promises_count: number;
    bucket: string;
    status: string;
    risk_score: number | null;
    risk_reasons: string[];
    channel: 'field' | 'digital' | null;
    assigned_agent_name: string | null;
    is_default_flagged: number;
    created_at: string;
  };
  visits: Array<{ id: string; agent_name: string; lat: number | null; lng: number | null; checked_in_at: string }>;
  notes: Array<{
    id: string;
    agent_name: string;
    note_text: string;
    outcome: string;
    promise_date: string | null;
    confirmed_for_learning: number;
    created_at: string;
  }>;
  verifications: Array<{
    id: string;
    token: string;
    otp_code: string;
    status: string;
    borrower_comment: string | null;
    responded_at: string | null;
    created_at: string;
  }>;
  payments: Array<{ id: string; amount: number; method: string; status: string; receipt_no: string | null; created_at: string }>;
  messages: Array<{ id: string; channel: string; recipient_masked: string; body: string; status: string; created_at: string }>;
  audit: Array<{ id: string; actor_name: string | null; actor_role: string; action: string; created_at: string }>;
}

const SHOW_AI_SLOT = import.meta.env.VITE_ENABLE_AI_SUGGESTIONS === 'true';

const LIFECYCLE_STEPS = ['New', 'Scored', 'Assigned', 'Visited', 'Noted', 'Verified', 'Resolved'];

function statusToStepIndex(status: string): number {
  switch (status) {
    case 'new':
      return 0;
    case 'scored':
      return 1;
    case 'assigned':
      return 2;
    case 'visited':
      return 3;
    case 'noted':
    case 'unconfirmed':
    case 'paused':
      return 4;
    case 'verified':
    case 'promised':
      return 5;
    case 'paid':
    case 'closed':
      return 6;
    default:
      return 2;
  }
}

export function CaseDetailPage({ backTo }: { backTo: string }) {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['case', id],
    queryFn: () => apiFetch<CaseDetailResponse>(`/cases/${id}`),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (data?.case.account_id) {
      document.title = `${data.case.account_id} — RecoverIQ`;
    }
  }, [data?.case.account_id]);

  const scoreMutation = useMutation({
    mutationFn: () => apiFetch(`/cases/${id}/score`, { method: 'POST' }),
    onSuccess: () => {
      toast('Case scored and channel updated.', 'success');
      queryClient.invalidateQueries({ queryKey: ['case', id] });
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Unable to score case', 'error'),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return <ErrorState message="Could not load case details." onRetry={() => refetch()} />;
  }

  const c = data.case;

  const timelineEntries: TimelineEntry[] = [
    ...data.visits.map((v) => ({
      id: `v-${v.id}`,
      title: `Field check-in by ${v.agent_name || 'Agent'}`,
      subtitle: v.lat && v.lng ? `GPS: ${v.lat.toFixed(4)}, ${v.lng.toFixed(4)}` : 'Location recorded',
      timestamp: v.checked_in_at,
      badge: 'Visit',
      tone: 'info' as const,
    })),
    ...data.notes.map((n) => ({
      id: `n-${n.id}`,
      title: `Visit note (${n.outcome.replace('_', ' ')})`,
      subtitle: n.note_text,
      timestamp: n.created_at,
      badge: n.confirmed_for_learning ? 'Confirmed' : 'Note',
      tone: (n.confirmed_for_learning ? 'green' : 'amber') as 'green' | 'amber',
    })),
    ...data.verifications.map((ver) => ({
      id: `ver-${ver.id}`,
      title: `Borrower verification: ${ver.status}`,
      subtitle: ver.borrower_comment || `Link token: /b/${ver.token}`,
      timestamp: ver.responded_at || ver.created_at,
      badge: ver.status,
      tone: (ver.status === 'confirmed' ? 'green' : ver.status === 'pending' ? 'amber' : 'red') as
        | 'green'
        | 'amber'
        | 'red',
    })),
    ...data.payments.map((p) => ({
      id: `pay-${p.id}`,
      title: `Payment ${p.status} · ${formatINR(p.amount)}`,
      subtitle: p.receipt_no ? `Receipt ${p.receipt_no} via ${p.method}` : `Method: ${p.method}`,
      timestamp: p.created_at,
      badge: p.status,
      tone: (p.status === 'paid' ? 'green' : 'amber') as 'green' | 'amber',
    })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to={backTo}
            className="h-9 px-3 rounded-md border border-border bg-surface text-xs font-medium text-fg-secondary inline-flex items-center gap-1.5 hover:bg-subtle hover:text-fg transition-colors duration-150"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-fg-muted" strokeWidth={1.75} />
            Back to cases
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-fg tabular-nums">{c.account_id}</h1>
              <CaseStatusBadge status={c.status} />
              {c.is_default_flagged === 1 && (
                <Badge dot tone="red">
                  Default flagged
                </Badge>
              )}
            </div>
            <p className="text-xs text-fg-muted mt-0.5">
              {c.loan_type} · Created {formatDateTime(c.created_at)}
            </p>
          </div>
        </div>
      </div>

      {/* Status Stepper */}
      <Card>
        <CardContent className="py-3 px-5">
          <Stepper steps={LIFECYCLE_STEPS} currentStep={statusToStepIndex(c.status)} />
        </CardContent>
      </Card>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column */}
        <div className="lg:col-span-8 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Loan & overdue summary</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <span className="text-xs uppercase tracking-wider text-fg-muted block">Overdue</span>
                <span className="text-lg font-semibold text-fg tabular-nums mt-1 block">
                  {formatINR(c.overdue_amount)}
                </span>
              </div>
              <div>
                <span className="text-xs uppercase tracking-wider text-fg-muted block">Principal</span>
                <span className="text-sm font-medium text-fg tabular-nums mt-1 block">
                  {formatINR(c.principal_amount)}
                </span>
              </div>
              <div>
                <span className="text-xs uppercase tracking-wider text-fg-muted block">Days overdue</span>
                <span className="text-sm font-medium text-fg tabular-nums mt-1 block">
                  {c.days_overdue}d ({c.bucket})
                </span>
              </div>
              <div>
                <span className="text-xs uppercase tracking-wider text-fg-muted block">Missed EMIs</span>
                <span className="text-sm font-medium text-fg tabular-nums mt-1 block">{c.missed_emis}</span>
              </div>
            </CardContent>
          </Card>

          {SHOW_AI_SLOT && (
            <Card>
              <CardHeader>
                <CardTitle>AI Suggestion (Phase 2)</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-fg-muted">
                Note-analysis extension slot ready for FastAPI integration.
              </CardContent>
            </Card>
          )}

          {data.messages.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Messages (simulated)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {data.messages.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-sm border border-border bg-subtle text-xs flex justify-between gap-3"
                  >
                    <div>
                      <span className="font-medium text-fg uppercase">{m.channel}</span> ·{' '}
                      <span className="text-fg-muted tabular-nums">{m.recipient_masked}</span>
                      <p className="text-fg-secondary mt-1">{m.body}</p>
                    </div>
                    <Badge dot tone={m.status === 'sent' ? 'green' : 'amber'}>
                      {m.status}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Case activity timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <Timeline entries={timelineEntries} />
            </CardContent>
          </Card>
        </div>

        {/* Sticky right action panel */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
          <Card>
            <CardHeader>
              <CardTitle>Actions & risk</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <RiskBadge score={c.risk_score} />
                {c.channel && (
                  <Badge dot tone={c.channel === 'field' ? 'accent' : 'neutral'}>
                    {c.channel} track
                  </Badge>
                )}
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-fg-muted mb-2 flex items-center gap-1">
                  <span>Score factors</span>
                  <span title="Rule-based risk score excludes religion, caste, and gender.">
                    <Info className="h-3.5 w-3.5 text-fg-muted" strokeWidth={1.75} />
                  </span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {c.risk_reasons.map((reason) => (
                    <span
                      key={reason}
                      title="Contributing factor from active scoring rules"
                      className="px-2 py-1 rounded-sm bg-subtle border border-border text-xs text-fg-secondary"
                    >
                      {reason}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-border">
                <p className="text-xs text-fg-muted">
                  Assigned agent:{' '}
                  <span className="text-fg font-medium">{c.assigned_agent_name || 'Unassigned'}</span>
                </p>
              </div>

              <Button
                variant="primary"
                className="w-full"
                loading={scoreMutation.isPending}
                onClick={() => scoreMutation.mutate()}
              >
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                {c.risk_score === null ? 'Score case' : 'Re-score case'}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Borrower</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              <p className="font-medium text-fg">{c.borrower_name}</p>
              <p className="text-xs text-fg-secondary tabular-nums">Phone: {c.borrower_phone}</p>
              <p className="text-xs text-fg-secondary">{c.borrower_address}</p>
              <p className="text-xs text-fg-muted tabular-nums">
                {c.city}, {c.state} · PIN {c.pincode}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
