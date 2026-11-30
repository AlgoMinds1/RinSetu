import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicShell } from '../../components/layout/PublicShell';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from '../../components/ui';
import { apiFetch } from '../../lib/api';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.title = 'Reset password — RecoverIQ';
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage(res.message);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to process request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicShell>
      <div className="max-w-md mx-auto px-4 py-16 animate-page-in">
        <Card>
          <CardHeader>
            <CardTitle>Reset password</CardTitle>
            <CardDescription>Simulated in Phase 1 — no email is dispatched.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Work email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@recoveriq.in"
              />
              <Button type="submit" className="w-full" loading={loading}>
                Request reset
              </Button>
              {message && (
                <div className="p-3 rounded-sm bg-info-bg border border-info-border text-xs text-info-text">
                  {message}
                </div>
              )}
              <p className="text-xs text-center text-fg-secondary">
                <Link to="/login" className="text-accent-text font-medium hover:underline underline-offset-4">
                  Back to sign in
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </PublicShell>
  );
}
