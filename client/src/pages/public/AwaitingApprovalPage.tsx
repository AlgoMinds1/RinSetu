import { useEffect } from 'react';
import { Clock, XCircle } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { PublicShell } from '../../components/layout/PublicShell';
import { Badge, Card, CardContent } from '../../components/ui';

export function AwaitingApprovalPage() {
  const location = useLocation();
  const state = (location.state as { code?: string; message?: string } | null) || {};
  const isRejected = state.code === 'ACCOUNT_REJECTED';

  useEffect(() => {
    document.title = isRejected ? 'Access declined — RecoverIQ' : 'Awaiting approval — RecoverIQ';
  }, [isRejected]);

  return (
    <PublicShell>
      <div className="max-w-md mx-auto px-4 py-16 animate-page-in">
        <Card>
          <CardContent className="p-6 text-center space-y-4">
            <div className="h-11 w-11 rounded-full mx-auto flex items-center justify-center bg-subtle border border-border">
              {isRejected ? (
                <XCircle className="h-5 w-5 text-danger-dot" strokeWidth={1.75} />
              ) : (
                <Clock className="h-5 w-5 text-warning-dot" strokeWidth={1.75} />
              )}
            </div>
            <div>
              <Badge dot tone={isRejected ? 'red' : 'amber'}>
                {isRejected ? 'Declined' : 'Pending review'}
              </Badge>
              <h1 className="text-lg font-semibold text-fg mt-2">
                {isRejected ? 'Access request declined' : 'Awaiting L1 Manager approval'}
              </h1>
            </div>
            <p className="text-sm text-fg-secondary leading-relaxed">
              {state.message ||
                'Your account is currently pending review. Once an L1 Manager approves your account and assigns a role, you can sign in.'}
            </p>
            <div className="pt-2">
              <Link
                to="/login"
                className="inline-flex items-center justify-center h-10 px-4 rounded-md border border-border bg-surface text-sm font-medium text-fg hover:bg-subtle transition-colors duration-150"
              >
                Return to sign in
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </PublicShell>
  );
}
