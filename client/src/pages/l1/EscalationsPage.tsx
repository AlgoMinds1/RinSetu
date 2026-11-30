import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertOctagon } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Column,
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

interface EscalationRow {
  id: string;
  account_id: string;
  borrower_name: string;
  agent_name: string | null;
  overdue_amount: number;
  days_overdue: number;
  broken_promises_count: number;
  risk_score: number | null;
  pincode: string;
}

interface EscalationsResponse {
  data: EscalationRow[];
  agents: Array<{ id: string; name: string; home_pincode: string | null }>;
  page: number;
  pageSize: number;
  total: number;
}

export function EscalationsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<EscalationRow | null>(null);
  const [action, setAction] = useState<'reassign' | 'close'>('reassign');
  const [agentId, setAgentId] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    document.title = 'Escalations — RecoverIQ';
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['escalations', page],
    queryFn: () => apiFetch<EscalationsResponse>(`/analytics/escalations?page=${page}&pageSize=15`),
  });

  const resolveMutation = useMutation({
    mutationFn: () => {
      if (!target) throw new Error('No case selected');
      return apiFetch(`/analytics/escalations/${target.id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          reason,
          agentId: action === 'reassign' ? agentId : undefined,
        }),
      });
    },
    onSuccess: () => {
      toast('Escalation resolved.', 'success');
      setTarget(null);
      setReason('');
      queryClient.invalidateQueries({ queryKey: ['escalations'] });
      queryClient.invalidateQueries({ queryKey: ['cases'] });
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Unable to resolve escalation', 'error'),
  });

  const columns: Column<EscalationRow>[] = [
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
      key: 'broken',
      header: 'Broken Promises',
      render: (row) => (
        <Badge dot tone="red" className="tabular-nums">
          {row.broken_promises_count} broken
        </Badge>
      ),
    },
    {
      key: 'risk',
      header: 'Risk',
      render: (row) => <RiskBadge score={row.risk_score} />,
    },
    {
      key: 'agent',
      header: 'Last Agent',
      render: (row) => row.agent_name || 'Unassigned',
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (row) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setTarget(row);
            setAction('reassign');
            setAgentId(data?.agents[0]?.id || '');
          }}
        >
          Resolve
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-fg">Escalations</h1>
        <p className="text-xs text-fg-secondary mt-0.5">
          Cases escalated manually or automatically after exceeding broken-promise thresholds.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Escalated queue</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <TableSkeleton cols={6} rows={6} />
          ) : isError ? (
            <div className="p-4">
              <ErrorState onRetry={() => refetch()} />
            </div>
          ) : !data || data.data.length === 0 ? (
            <EmptyState icon={AlertOctagon} title="No escalated cases right now." />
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

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={target ? `Resolve escalation · ${target.account_id}` : 'Resolve escalation'}
      >
        {target && (
          <div className="space-y-4">
            <Select
              label="Resolution action"
              value={action}
              onChange={(e) => setAction(e.target.value as 'reassign' | 'close')}
              options={[
                { value: 'reassign', label: 'Reassign to senior field agent' },
                { value: 'close', label: 'Close case (write-off / legal handoff)' },
              ]}
            />
            {action === 'reassign' && (
              <Select
                label="Assign to agent"
                value={agentId}
                onChange={(e) => setAgentId(e.target.value)}
                options={(data?.agents || []).map((a) => ({
                  value: a.id,
                  label: `${a.name} (PIN ${a.home_pincode || '—'})`,
                }))}
              />
            )}
            <Input
              label="Resolution reason (required)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Document decision for audit trail..."
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setTarget(null)}>
                Cancel
              </Button>
              <Button
                variant={action === 'close' ? 'danger' : 'primary'}
                disabled={reason.trim().length < 4}
                loading={resolveMutation.isPending}
                onClick={() => resolveMutation.mutate()}
              >
                {action === 'close' ? 'Close case' : 'Reassign case'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
