import { Link } from 'react-router-dom';
import { PublicShell } from '../../components/layout/PublicShell';

export function NotFoundPage() {
  return (
    <PublicShell>
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-3">
        <p className="text-xs font-semibold text-[#EA580C]">404</p>
        <h1 className="text-xl font-semibold text-stone-900">Page not found</h1>
        <p className="text-sm text-stone-600">The page you requested does not exist.</p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex h-10 px-4 items-center rounded-lg bg-[#EA580C] text-white text-sm font-medium hover:bg-[#C2410C]"
          >
            Go home
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}

export function ForbiddenPage() {
  return (
    <PublicShell>
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-3">
        <p className="text-xs font-semibold text-red-700">403</p>
        <h1 className="text-xl font-semibold text-stone-900">Access restricted</h1>
        <p className="text-sm text-stone-600">Your current role does not have permission to view this portal.</p>
        <div className="pt-2">
          <Link
            to="/login"
            className="inline-flex h-10 px-4 items-center rounded-lg border border-[#E7E5E4] bg-white text-sm font-medium text-stone-800 hover:bg-stone-50"
          >
            Sign in with another account
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}
