import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, MapPin } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Input,
  Modal,
  Select,
  Skeleton,
  Timeline,
  useToast,
} from '../../components/ui';
import { apiFetch } from '../../lib/api';
import { formatDateTime, formatINR } from '../../lib/format';

type ResolveAction =
  | 'favour_borrower'
  | 'favour_agent'
  | 'request_revisit'
  | 'reassign'
  | 'escalate_l1'
  | 'verify_cash';

interface DisputeDetailResponse {
  dispute: {
    id: string;
    case_id: string;
    account_id: string;
    borrower_name: string;
    borrower_phone: string;
    city: string;
    pincode: string;
    overdue_amount: number;
    case_status: string;
    mismatch_type: string;
    borrower_statement: string | null;
    claimed_amount: number | null;
    claimed_date: string | null;
    claimed_reference: string | null;
    note_text: string | null;
    note_outcome: string | null;
    note_created_at: string | null;
    agent_name: string | null;
    status: string;
    resolution_note: string | null;
  };
  latestVisit: {
    lat: number | null;
    lng: number | null;
    distance_km: number | null;
    distance_flagged: number;
    checked_in_at: string;
  } | null;
  agents: Array<{ id: string; name: string; home_pincode: string | null }>;
  audit: Array<{ id: string; actor_name: string | null; actor_role: string; action: string; created_at: string }>;
}

const ACTION_LABELS: Record<ResolveAction, string> = {
  favour_borrower: 'Resolve in favour of borrower',
  favour_agent: 'Resolve in favour of agent',
  request_revisit: 'Request re-visit',
  reassign: 'Reassign to another agent',
  escalate_l1: 'Escalate to L1 Manager',
  verify_cash: 'Verify & record cash payment',
};

export function DisputeDetailPage({ backTo }: { backTo: string }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [modalAction, setModalAction] = useState<ResolveAction | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [reassignAgentId, setReassignAgentId] = useState('');
  const [cashAmount, setCashAmount] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['dispute', id],
    queryFn: () => apiFetch<DisputeDetailResponse>(`/disputes/${id}`),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (data?.dispute.account_id) {
      document.title = `Dispute ${data.dispute.account_id} — RecoverIQ`;
    }
  }, [data?.dispute.account_id]);

  const resolveMutation = useMutation({
    mutationFn: () => {
      if (!modalAction) throw new Error('Select an action');
      return apiFetch(`/disputes/${id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({
          action: modalAction,
          resolutionNote,
          reassignAgentId: modalAction === 'reassign' ? reassignAgentId : undefined,
          cashAmount: modalAction === 'verify_cash' && cashAmount ? Number(cashAmount) : undefined,
        }),
      });
    },
    onSuccess: () => {
      toast('Dispute updated.', 'success');
      setModalAction(null);
      setResolutionNote('');
      queryClient.invalidateQueries({ queryKey: ['dispute', id] });
      queryClient.invalidateQueries({ queryKey: ['disputes'] });
      navigate(backTo);
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Unable to resolve dispute', 'error'),
  });

  if (isLoading) return <Skeleton className="h-72 w-full" />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  const d = data.dispute;
  const isOpen = d.status === 'open' || d.status === 'in_review';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to={backTo}
            className="h-9 px-3 rounded-md border border-border bg-surface text-xs font-medium text-fg-secondary inline-flex items-center gap-1.5 hover:bg-subtle"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Back to disputes
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-fg tabular-nums">{d.account_id}</h1>
              <Badge dot tone="red">
                {d.mismatch_type.replace('_', ' ')}
              </Badge>
              <Badge dot tone={isOpen ? 'amber' : 'green'}>
                {d.status.replace('_', ' ')}
              </Badge>
            </div>
            <p className="text-xs text-fg-muted mt-0.5">
              {d.borrower_name} ({d.borrower_phone}) · Overdue {formatINR(d.overdue_amount)}
            </p>
          </div>
        </div>
      </div>

      {/* Side-by-side comparison (stacks vertically on mobile with borrower statement first) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Borrower statement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-fg leading-relaxed">{d.borrower_statement || 'No statement provided.'}</p>
            {d.claimed_amount && (
              <p className="text-xs text-fg-secondary tabular-nums">
                Claimed cash: {formatINR(d.claimed_amount)} on {d.claimed_date || '—'}
                {d.claimed_reference ? ` · Ref: ${d.claimed_reference}` : ''}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Agent visit note ({d.agent_name || 'Agent'})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-fg leading-relaxed">{d.note_text || 'No note text recorded.'}</p>
            {d.note_outcome && (
              <p className="text-xs text-fg-muted">
                Recorded outcome: {d.note_outcome.replace('_', ' ')} · {formatDateTime(d.note_created_at)}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {data.latestVisit && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-fg-muted" strokeWidth={1.75} />
              GPS check-in verification
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3 text-xs text-fg-secondary tabular-nums">
            <span>
              Coordinates: {data.latestVisit.lat?.toFixed(4)}, {data.latestVisit.lng?.toFixed(4)}
            </span>
            {data.latestVisit.distance_km !== null && <span>Distance from PIN: {data.latestVisit.distance_km} km</span>}
            <Badge dot tone={data.latestVisit.distance_flagged ? 'red' : 'green'}>
              {data.latestVisit.distance_flagged ? 'Distance flagged' : 'Within threshold'}
            </Badge>
          </CardContent>
        </Card>
      )}

      {isOpen && (
        <Card>
          <CardHeader>
            <CardTitle>Resolution actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {(
              [
                'favour_borrower',
                'favour_agent',
                'request_revisit',
                'reassign',
                'escalate_l1',
                'verify_cash',
              ] as ResolveAction[]
            ).map((act) => (
              <Button
                key={act}
                variant={act === 'verify_cash' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => {
                  setModalAction(act);
                  setReassignAgentId(data.agents[0]?.id || '');
                  setCashAmount(String(d.claimed_amount || d.overdue_amount));
                }}
              >
                {ACTION_LABELS[act]}
              </Button>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Case audit trail</CardTitle>
        </CardHeader>
        <CardContent>
          <Timeline
            entries={data.audit.map((a) => ({
              id: a.id,
              title: a.action.replace(/_/g, ' '),
              subtitle: `${a.actor_name || 'System'} (${a.actor_role})`,
              timestamp: a.created_at,
              tone: 'neutral',
            }))}
          />
        </CardContent>
      </Card>

      <Modal
        open={Boolean(modalAction)}
        onClose={() => setModalAction(null)}
        title={modalAction ? `${ACTION_LABELS[modalAction]} · ${d.account_id}` : 'Resolve dispute'}
      >
        {modalAction && (
          <div className="space-y-4">
            {modalAction === 'reassign' && (
              <Select
                label="Assign to agent"
                value={reassignAgentId}
                onChange={(e) => setReassignAgentId(e.target.value)}
                options={data.agents.map((a) => ({
                  value: a.id,
                  label: `${a.name} (PIN ${a.home_pincode || '—'})`,
                }))}
              />
            )}
            {modalAction === 'verify_cash' && (
              <Input
                label="Verified cash amount (₹)"
                type="number"
                value={cashAmount}
                onChange={(e) => setCashAmount(e.target.value)}
                hint="Goes through the idempotent payment record and issues a receipt."
              />
            )}
            <Input
              label="Resolution reason (required)"
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
              placeholder="Explain why this resolution was chosen..."
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setModalAction(null)}>
                Cancel
              </Button>
              <Button
                disabled={resolutionNote.trim().length < 4}
                loading={resolveMutation.isPending}
                onClick={() => resolveMutation.mutate()}
              >
                {ACTION_LABELS[modalAction]}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
