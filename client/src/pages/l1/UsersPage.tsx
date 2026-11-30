import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserCheck } from 'lucide-react';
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
import { apiFetch } from '../../lib/api';
import { formatDate } from '../../lib/format';

interface UserRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  home_pincode: string | null;
  created_at: string;
}

interface UsersResponse {
  data: UserRow[];
  page: number;
  pageSize: number;
  total: number;
}

export function UsersPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [approvingUser, setApprovingUser] = useState<UserRow | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{ user: UserRow; nextStatus: 'rejected' | 'inactive' } | null>(
    null
  );
  const [selectedRole, setSelectedRole] = useState('agent');
  const [homePincode, setHomePincode] = useState('400050');

  useEffect(() => {
    document.title = 'User management — RecoverIQ';
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['users', page, q, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: '15' });
      if (q) params.set('q', q);
      if (statusFilter) params.set('status', statusFilter);
      return apiFetch<UsersResponse>(`/users?${params.toString()}`);
    },
  });

  const approveMutation = useMutation({
    mutationFn: ({ id, role, home_pincode }: { id: string; role: string; home_pincode: string }) =>
      apiFetch(`/users/${id}/approve`, {
        method: 'PATCH',
        body: JSON.stringify({ role, home_pincode }),
      }),
    onSuccess: () => {
      toast('User approved and activated.', 'success');
      setApprovingUser(null);
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Approval failed', 'error'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiFetch(`/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      toast('User status updated.', 'success');
      setConfirmTarget(null);
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Update failed', 'error'),
  });

  const columns: Column<UserRow>[] = [
    {
      key: 'name',
      header: 'Staff Member',
      render: (row) => (
        <div>
          <p className="font-medium text-fg">{row.name}</p>
          <p className="text-xs text-fg-muted">{row.email}</p>
        </div>
      ),
    },
    { key: 'role', header: 'Role', render: (row) => <Badge tone="neutral">{row.role}</Badge> },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge dot tone={row.status === 'active' ? 'green' : row.status === 'pending' ? 'amber' : 'red'}>
          {row.status}
        </Badge>
      ),
    },
    { key: 'created_at', header: 'Requested', render: (row) => <span className="tabular-nums">{formatDate(row.created_at)}</span> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          {row.status === 'pending' && (
            <>
              <Button
                size="sm"
                onClick={() => {
                  setApprovingUser(row);
                  setSelectedRole('agent');
                }}
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setConfirmTarget({ user: row, nextStatus: 'rejected' })}
              >
                Reject
              </Button>
            </>
          )}
          {row.status === 'active' && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setConfirmTarget({ user: row, nextStatus: 'inactive' })}
            >
              Deactivate
            </Button>
          )}
          {row.status === 'inactive' && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => statusMutation.mutate({ id: row.id, status: 'active' })}
            >
              Activate
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-fg">User management</h1>
        <p className="text-xs text-fg-secondary mt-0.5">Approve pending staff requests and manage portal access.</p>
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CardTitle>Staff accounts</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              placeholder="Search name or email..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              className="w-52 h-9"
            />
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-36 h-9"
              placeholder="All statuses"
              options={[
                { value: 'pending', label: 'Pending' },
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
                { value: 'rejected', label: 'Rejected' },
              ]}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <TableSkeleton cols={5} rows={6} />
          ) : isError ? (
            <div className="p-4">
              <ErrorState onRetry={() => refetch()} />
            </div>
          ) : !data || data.data.length === 0 ? (
            <EmptyState icon={UserCheck} title="No staff accounts match your filter." />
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

      <Modal open={Boolean(approvingUser)} onClose={() => setApprovingUser(null)} title="Approve staff account">
        {approvingUser && (
          <div className="space-y-4">
            <p className="text-sm text-fg-secondary">
              Assign a role to <span className="font-semibold text-fg">{approvingUser.name}</span> ({approvingUser.email}).
            </p>
            <Select
              label="Role"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              options={[
                { value: 'agent', label: 'Field Agent' },
                { value: 'l2_manager', label: 'L2 Manager (Team Lead)' },
                { value: 'l1_manager', label: 'L1 Manager (Senior)' },
                { value: 'executive', label: 'Executive (View-only)' },
              ]}
            />
            {selectedRole === 'agent' && (
              <Input
                label="Home PIN code"
                value={homePincode}
                onChange={(e) => setHomePincode(e.target.value)}
                placeholder="400050"
                hint="Used to prioritise PIN-matched case allocation."
              />
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setApprovingUser(null)}>
                Cancel
              </Button>
              <Button
                loading={approveMutation.isPending}
                onClick={() =>
                  approveMutation.mutate({
                    id: approvingUser.id,
                    role: selectedRole,
                    home_pincode: homePincode,
                  })
                }
              >
                Approve & activate
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title={confirmTarget?.nextStatus === 'rejected' ? 'Decline access request' : 'Deactivate staff account'}
      >
        {confirmTarget && (
          <div className="space-y-4">
            <p className="text-sm text-fg-secondary">
              Are you sure you want to {confirmTarget.nextStatus === 'rejected' ? 'decline' : 'deactivate'}{' '}
              <span className="font-semibold text-fg">{confirmTarget.user.name}</span> ({confirmTarget.user.email})?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setConfirmTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                loading={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate({ id: confirmTarget.user.id, status: confirmTarget.nextStatus })
                }
              >
                {confirmTarget.nextStatus === 'rejected' ? 'Decline request' : 'Deactivate account'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
