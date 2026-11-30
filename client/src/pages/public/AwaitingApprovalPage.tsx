import { Clock, XCircle } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { PublicShell } from '../../components/layout/PublicShell';
import { Card, CardContent } from '../../components/ui';

export function AwaitingApprovalPage() {
  const location = useLocation();
  const state = (location.state as { code?: string; message?: string } | null) || {};
  const isRejected = state.code === 'ACCOUNT_REJECTED';

  return (
    <PublicShell>
      <div className="max-w-md mx-auto px-4 py-16">
        <Card>
          <CardContent className="p-6 text-center space-y-4">
            <div className="h-11 w-11 rounded-full mx-auto flex items-center justify-center bg-stone-100 border border-[#E7E5E4] text-stone-700">
              {isRejected ? <XCircle className="h-5 w-5 text-red-700" /> : <Clock className="h-5 w-5 text-amber-700" />}
            </div>
            <h1 className="text-lg font-semibold text-stone-900">
              {isRejected ? 'Access request declined' : 'Awaiting L1 Manager approval'}
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed">
              {state.message ||
                'Your account is currently pending review. Once an L1 Manager approves your account and assigns a role, you can sign in.'}
            </p>
            <div className="pt-2">
              <Link
                to="/login"
                className="inline-flex items-center justify-center h-10 px-4 rounded-lg border border-[#E7E5E4] bg-white text-sm font-medium text-stone-800 hover:bg-stone-50"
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
