import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, FileQuestion } from 'lucide-react';
import { PublicShell } from '../../components/layout/PublicShell';
import { Card, CardContent } from '../../components/ui';

export function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page not found — RecoverIQ';
  }, []);

  return (
    <PublicShell>
      <div className="max-w-md mx-auto px-4 py-20 animate-page-in">
        <Card>
          <CardContent className="p-8 text-center space-y-3">
            <div className="h-10 w-10 rounded-full mx-auto bg-subtle border border-border flex items-center justify-center text-fg-muted">
              <FileQuestion className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <p className="text-xs font-semibold text-accent-text tabular-nums">404</p>
            <h1 className="text-xl font-semibold text-fg">Page not found</h1>
            <p className="text-sm text-fg-secondary">The page you requested does not exist.</p>
            <div className="pt-2">
              <Link
                to="/"
                className="inline-flex h-10 px-4 items-center rounded-md bg-accent text-white text-sm font-medium hover:bg-accent-hover transition-colors duration-150"
              >
                Return home
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </PublicShell>
  );
}

export function ForbiddenPage() {
  useEffect(() => {
    document.title = 'Access restricted — RecoverIQ';
  }, []);

  return (
    <PublicShell>
      <div className="max-w-md mx-auto px-4 py-20 animate-page-in">
        <Card>
          <CardContent className="p-8 text-center space-y-3">
            <div className="h-10 w-10 rounded-full mx-auto bg-danger-bg border border-danger-border flex items-center justify-center text-danger-text">
              <ShieldAlert className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <p className="text-xs font-semibold text-danger-text tabular-nums">403</p>
            <h1 className="text-xl font-semibold text-fg">Access restricted</h1>
            <p className="text-sm text-fg-secondary">Your current role does not have permission to view this portal.</p>
            <div className="pt-2">
              <Link
                to="/login"
                className="inline-flex h-10 px-4 items-center rounded-md border border-border bg-surface text-sm font-medium text-fg hover:bg-subtle transition-colors duration-150"
              >
                Sign in with another account
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </PublicShell>
  );
}
