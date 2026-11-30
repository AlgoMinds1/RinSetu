import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GitBranch, Info, UserCheck } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Column,
  Drawer,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Select,
  Table,
  TableSkeleton,
  useToast,
} from '../../components/ui';
import { RiskBadge } from '../../components/cases/StatusBadge';
import { apiFetch } from '../../lib/api';
import { formatINR } from '../../lib/format';

interface SuggestedAgent {
  id: string;
  name: string;
  score: number;
  open_cases: number;
  capacity_limit: number;
  distance_km: number | null;
  at_capacity: boolean;
  breakdown: {
    pin: { raw: number; weight: number };
    bucket: { raw: number; weight: number };
    workload: { raw: number; weight: number };
    performance: { raw: number; weight: number };
  };
}

interface QueueRow {
  id: string;
  account_id: string;
  borrower_name: string;
  pincode: string;
  city: string;
  bucket: string;
  days_overdue: number;
  overdue_amount: number;
  risk_score: number | null;
  channel: 'field' | 'digital' | null;
  suggested_agent: SuggestedAgent | null;
}

interface AgentOption {
  id: string;
  name: string;
  home_pincode: string | null;
  open_cases: number;
  capacity_limit: number;
}

interface QueueResponse {
  data: QueueRow[];
  agents: AgentOption[];
  page: number;
  pageSize: number;
  total: number;
}

export function AllocationPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [bucket, setBucket] = useState('');
  const [risk, setRisk] = useState('');
  const [pincode, setPincode] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [whyRow, setWhyRow] = useState<QueueRow | null>(null);
  const [overrideTarget, setOverrideTarget] = useState<{ caseIds: string[]; label: string } | null>(null);
  const [overrideAgentId, setOverrideAgentId] = useState('');
  const [overrideReason, setOverrideReason] = useState('');

  useEffect(() => {
    document.title = 'Allocation — RecoverIQ';
  }, []);

  const queryKey = ['allocation', 'queue', page, bucket, risk, pincode];

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey,
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: '15' });
      if (bucket) params.set('bucket', bucket);
      if (risk) params.set('risk', risk);
      if (pincode) params.set('pincode', pincode);
      return apiFetch<QueueResponse>(`/allocation/queue?${params.toString()}`);
    },
  });

  const assignMutation = useMutation({
    mutationFn: (payload: { caseIds: string[]; agentId: string; reason?: string; isOverride?: boolean }) =>
      apiFetch<{ assignedCount: number; digitalSkippedCount: number }>('/allocation/assign', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey });
      const prev = queryClient.getQueryData<QueueResponse>(queryKey);
      if (prev) {
        queryClient.setQueryData<QueueResponse>(queryKey, {
          ...prev,
          data: prev.data.filter((r) => !payload.caseIds.includes(r.id)),
          total: Math.max(0, prev.total - payload.caseIds.length),
        });
      }
      return { prev };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(queryKey, ctx.prev);
      }
      toast(err instanceof Error ? err.message : 'Assignment failed', 'error');
    },
    onSuccess: (res) => {
      const msg =
        res.digitalSkippedCount > 0
          ? `Assigned ${res.assignedCount} field case(s); ${res.digitalSkippedCount} low-risk case(s) routed to digital reminder.`
          : `Assigned ${res.assignedCount} case(s) to agent.`;
      toast(msg, 'success');
      setSelectedIds([]);
      setOverrideTarget(null);
      setOverrideReason('');
      queryClient.invalidateQueries({ queryKey: ['allocation'] });
      queryClient.invalidateQueries({ queryKey: ['cases'] });
    },
  });

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const columns: Column<QueueRow>[] = [
    {
      key: 'select',
      header: '',
      render: (row) => (
        <input
          type="checkbox"
          aria-label={`Select ${row.account_id}`}
          checked={selectedIds.includes(row.id)}
          onChange={() => toggleSelect(row.id)}
          onClick={(e) => e.stopPropagation()}
          className="accent-accent"
        />
      ),
    },
    {
      key: 'account',
      header: 'Case',
      render: (row) => (
        <div>
          <p className="font-medium text-fg tabular-nums">{row.account_id}</p>
          <p className="text-xs text-fg-muted">
            {row.borrower_name} · PIN {row.pincode}
          </p>
        </div>
      ),
    },
    {
      key: 'overdue',
      header: 'Overdue',
      align: 'right',
      render: (row) => <span className="font-medium tabular-nums">{formatINR(row.overdue_amount)}</span>,
    },
    {
      key: 'risk',
      header: 'Risk & Channel',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <RiskBadge score={row.risk_score} />
          {row.channel && (
            <Badge dot tone={row.channel === 'field' ? 'accent' : 'neutral'}>
              {row.channel}
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: 'suggested',
      header: 'Suggested Agent',
      render: (row) =>
        row.suggested_agent ? (
          <div className="flex items-center gap-2">
            <div>
              <p className="text-xs font-medium text-fg">{row.suggested_agent.name}</p>
              <p className="text-xs text-fg-muted tabular-nums">
                Fit {row.suggested_agent.score}% · {row.suggested_agent.open_cases}/{row.suggested_agent.capacity_limit} open
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setWhyRow(row);
              }}
              className="p-1 rounded-sm text-fg-muted hover:text-fg hover:bg-subtle cursor-pointer"
              title="Why this agent"
              aria-label="Why this agent"
            >
              <Info className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        ) : (
          <span className="text-xs text-fg-muted">No agent available</span>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          {row.suggested_agent && (
            <Button
              size="sm"
              onClick={() =>
                assignMutation.mutate({
                  caseIds: [row.id],
                  agentId: row.suggested_agent!.id,
                })
              }
            >
              <UserCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
              {row.channel === 'digital' ? 'Send reminder' : 'Assign'}
            </Button>
          )}
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setOverrideTarget({ caseIds: [row.id], label: row.account_id });
              setOverrideAgentId(row.suggested_agent?.id || data?.agents[0]?.id || '');
            }}
          >
            Override
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">Case allocation</h1>
          <p className="text-xs text-fg-secondary mt-0.5">
            Scored queue matched by PIN proximity, bucket, workload, and recovery history.
          </p>
        </div>
        {selectedIds.length > 0 && (
          <Button
            size="sm"
            onClick={() => {
              setOverrideTarget({ caseIds: selectedIds, label: `${selectedIds.length} selected case(s)` });
              setOverrideAgentId(data?.agents[0]?.id || '');
            }}
          >
            Bulk assign ({selectedIds.length})
          </Button>
        )}
      </div>

      <Card>
        <CardHeader className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <CardTitle>Unassigned queue</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              placeholder="PIN code..."
              value={pincode}
              onChange={(e) => {
                setPincode(e.target.value);
                setPage(1);
              }}
              className="w-32 h-9"
            />
            <Select
              value={bucket}
              onChange={(e) => {
                setBucket(e.target.value);
                setPage(1);
              }}
              className="w-32 h-9"
              placeholder="All buckets"
              options={[
                { value: '1-30', label: '1-30 d' },
                { value: '31-60', label: '31-60 d' },
                { value: '61-90', label: '61-90 d' },
                { value: '90+', label: '90+ d' },
              ]}
            />
            <Select
              value={risk}
              onChange={(e) => {
                setRisk(e.target.value);
                setPage(1);
              }}
              className="w-32 h-9"
              placeholder="All risk"
              options={[
                { value: 'high', label: 'High (70+)' },
                { value: 'medium', label: 'Med (40-69)' },
                { value: 'low', label: 'Low (<40)' },
              ]}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <TableSkeleton cols={6} rows={6} />
          ) : isError ? (
            <div className="p-4">
              <ErrorState onRetry={() => refetch()} />
            </div>
          ) : !data || data.data.length === 0 ? (
            <EmptyState icon={GitBranch} title="No scored cases waiting for allocation." />
          ) : (
            <Table
              columns={columns}
              data={data.data}
              rowKey={(r) => r.id}
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              onPageChange={setPage}
            />
          )}
        </CardContent>
      </Card>

      <Drawer
        open={Boolean(whyRow)}
        onClose={() => setWhyRow(null)}
        title={whyRow ? `Match breakdown · ${whyRow.account_id}` : 'Match breakdown'}
      >
        {whyRow?.suggested_agent && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-md bg-subtle border border-border">
              <p className="text-xs text-fg-muted">Recommended agent</p>
              <p className="text-base font-semibold text-fg mt-0.5">{whyRow.suggested_agent.name}</p>
              <p className="text-xs text-fg-secondary mt-1 tabular-nums">
                Composite score: {whyRow.suggested_agent.score}% · Distance:{' '}
                {whyRow.suggested_agent.distance_km !== null ? `${whyRow.suggested_agent.distance_km} km` : 'N/A'}
              </p>
            </div>
            <div className="space-y-2.5 text-xs">
              {(
                [
                  ['PIN proximity', whyRow.suggested_agent.breakdown.pin],
                  ['DPD bucket fit', whyRow.suggested_agent.breakdown.bucket],
                  ['Open workload', whyRow.suggested_agent.breakdown.workload],
                  ['Historical recovery', whyRow.suggested_agent.breakdown.performance],
                ] as const
              ).map(([label, item]) => (
                <div key={label} className="p-3 rounded-sm border border-border flex items-center justify-between">
                  <div>
                    <p className="font-medium text-fg">{label}</p>
                    <p className="text-fg-muted tabular-nums">Weight {Math.round(item.weight * 100)}%</p>
                  </div>
                  <span className="font-semibold text-fg tabular-nums">{item.raw}/100</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={Boolean(overrideTarget)}
        onClose={() => setOverrideTarget(null)}
        title={`Assign ${overrideTarget?.label || 'case'}`}
      >
        {overrideTarget && (
          <div className="space-y-4">
            <Select
              label="Select agent"
              value={overrideAgentId}
              onChange={(e) => setOverrideAgentId(e.target.value)}
              options={(data?.agents || []).map((a) => ({
                value: a.id,
                label: `${a.name} (${a.open_cases}/${a.capacity_limit} open · PIN ${a.home_pincode || '—'})`,
              }))}
            />
            <Input
              label="Reason for assignment / override"
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="e.g. Agent already covering Dadar West cluster today"
              hint="Required for manual override; recorded in audit log."
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setOverrideTarget(null)}>
                Cancel
              </Button>
              <Button
                loading={assignMutation.isPending}
                onClick={() =>
                  assignMutation.mutate({
                    caseIds: overrideTarget.caseIds,
                    agentId: overrideAgentId,
                    reason: overrideReason,
                    isOverride: true,
                  })
                }
              >
                Assign to agent
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
