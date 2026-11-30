import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  Input,
  Skeleton,
  useToast,
} from '../../components/ui';
import { apiFetch } from '../../lib/api';
import { formatDateTime } from '../../lib/format';

interface RulesVersion {
  id: string;
  version: number;
  weight_days_overdue: number;
  weight_overdue_amount: number;
  weight_missed_emis: number;
  weight_broken_promises: number;
  field_threshold: number;
  default_missed_emis_threshold: number;
  contact_start_hour: number;
  contact_end_hour: number;
  alloc_weight_pin: number;
  alloc_weight_bucket: number;
  alloc_weight_workload: number;
  alloc_weight_performance: number;
  agent_capacity_limit: number;
  distance_threshold_km: number;
  link_expiry_hours: number;
  verification_deadline_hours: number;
  promise_break_threshold: number;
  cost_per_visit_inr: number;
  cost_per_digital_inr: number;
  change_reason: string | null;
  updated_by_name?: string | null;
  created_at: string;
}

interface RulesResponse {
  current: RulesVersion | null;
  previous: RulesVersion | null;
  versions: RulesVersion[];
}

const RULE_FIELDS: Array<{ key: keyof RulesVersion; label: string; step?: string }> = [
  { key: 'weight_days_overdue', label: 'Score weight: Days overdue', step: '0.05' },
  { key: 'weight_overdue_amount', label: 'Score weight: Overdue amount', step: '0.05' },
  { key: 'weight_missed_emis', label: 'Score weight: Missed EMIs', step: '0.05' },
  { key: 'weight_broken_promises', label: 'Score weight: Broken promises', step: '0.05' },
  { key: 'field_threshold', label: 'Field track threshold (0–100)' },
  { key: 'default_missed_emis_threshold', label: 'Default flag missed EMIs' },
  { key: 'contact_start_hour', label: 'Contact window start (0–23)' },
  { key: 'contact_end_hour', label: 'Contact window end (1–24)' },
  { key: 'alloc_weight_pin', label: 'Allocation weight: PIN match', step: '0.05' },
  { key: 'alloc_weight_bucket', label: 'Allocation weight: Bucket fit', step: '0.05' },
  { key: 'alloc_weight_workload', label: 'Allocation weight: Workload', step: '0.05' },
  { key: 'alloc_weight_performance', label: 'Allocation weight: Performance', step: '0.05' },
  { key: 'agent_capacity_limit', label: 'Agent capacity limit (open cases)' },
  { key: 'distance_threshold_km', label: 'GPS distance flag threshold (km)' },
  { key: 'link_expiry_hours', label: 'Borrower link expiry (hours)' },
  { key: 'verification_deadline_hours', label: 'Verification deadline (hours)' },
  { key: 'promise_break_threshold', label: 'Promise-break escalation threshold' },
  { key: 'cost_per_visit_inr', label: 'Assumed cost per field visit (₹)' },
  { key: 'cost_per_digital_inr', label: 'Assumed cost per digital nudge (₹)' },
];

export function RulesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<Record<string, string>>({});
  const [changeReason, setChangeReason] = useState('');

  useEffect(() => {
    document.title = 'Rules & Compliance — RecoverIQ';
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['rules'],
    queryFn: () => apiFetch<RulesResponse>('/rules'),
  });

  useEffect(() => {
    if (data?.current) {
      const next: Record<string, string> = {};
      for (const f of RULE_FIELDS) {
        next[f.key] = String(data.current[f.key] ?? '');
      }
      setForm(next);
    }
  }, [data?.current]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiFetch('/rules', {
        method: 'POST',
        body: JSON.stringify({ ...form, change_reason: changeReason }),
      }),
    onSuccess: () => {
      toast('Saved new rules version.', 'success');
      setChangeReason('');
      queryClient.invalidateQueries({ queryKey: ['rules'] });
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Unable to save rules', 'error'),
  });

  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (isError || !data?.current) return <ErrorState onRetry={() => refetch()} />;

  const diffs = data.previous
    ? RULE_FIELDS.filter((f) => String(data.current![f.key]) !== String(data.previous![f.key]))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">Scoring &amp; compliance rules</h1>
          <p className="text-xs text-fg-secondary mt-0.5">
            Every save creates a new immutable version with an audit log entry.
          </p>
        </div>
        <Badge dot tone="accent" className="tabular-nums">
          Active version v{data.current.version}
        </Badge>
      </div>

      {data.previous && (
        <Card>
          <CardHeader>
            <CardTitle className="tabular-nums">
              Changes from v{data.previous.version} to v{data.current.version}
            </CardTitle>
            <CardDescription>
              {data.current.change_reason || 'No reason recorded'} · {formatDateTime(data.current.created_at)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {diffs.length === 0 ? (
              <p className="text-xs text-fg-muted">No parameter values changed in the latest version.</p>
            ) : (
              <div className="divide-y divide-border border border-border rounded-sm">
                {diffs.map((f) => (
                  <div key={f.key} className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                    <span className="font-medium text-fg">{f.label}</span>
                    <span className="tabular-nums text-fg-secondary">
                      <span className="text-danger-text line-through mr-2">{String(data.previous![f.key])}</span>
                      <span className="text-success-text font-semibold">{String(data.current![f.key])}</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Edit parameters</CardTitle>
          <CardDescription>Religion, caste, and gender are permanently excluded from scoring.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {RULE_FIELDS.map((f) => (
              <Input
                key={f.key}
                label={f.label}
                type="number"
                step={f.step || '1'}
                value={form[f.key] ?? ''}
                onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
              />
            ))}
          </div>

          <div className="pt-3 border-t border-border space-y-3">
            <Input
              label="Change reason (required)"
              value={changeReason}
              onChange={(e) => setChangeReason(e.target.value)}
              placeholder="e.g. Adjusted contact hours and lowered distance threshold for Mumbai suburban"
            />
            <div className="flex justify-end">
              <Button
                disabled={changeReason.trim().length < 4}
                loading={saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
              >
                Save rules v{data.current.version + 1}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
