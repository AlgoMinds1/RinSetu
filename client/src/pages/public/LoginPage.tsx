import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicShell } from '../../components/layout/PublicShell';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, useToast } from '../../components/ui';
import { ApiError, apiFetch } from '../../lib/api';
import { AuthUser, roleHomePath, useAuth } from '../../context/AuthContext';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginValues = z.infer<typeof loginSchema>;

const DEMO_ACCOUNTS = [
  { label: 'L1 Manager', email: 'l1@recoveriq.in' },
  { label: 'L2 Manager', email: 'l2@recoveriq.in' },
  { label: 'Field Agent', email: 'agent1@recoveriq.in' },
  { label: 'Executive', email: 'exec@recoveriq.in' },
];

export function LoginPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { refetchUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  useEffect(() => {
    document.title = 'Sign in — RecoverIQ';
  }, []);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginValues) => {
    try {
      const res = await apiFetch<{ user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      await refetchUser();
      toast(`Signed in as ${res.user.name}`, 'success');
      navigate(roleHomePath(res.user.role), { replace: true });
    } catch (err) {
      if (err instanceof ApiError && (err.code === 'ACCOUNT_PENDING' || err.code === 'ACCOUNT_REJECTED')) {
        navigate('/awaiting-approval', { state: { code: err.code, message: err.message } });
        return;
      }
      toast(err instanceof Error ? err.message : 'Unable to sign in', 'error');
    }
  };

  return (
    <PublicShell>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch animate-page-in">
        <div className="lg:col-span-6">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Staff sign in</CardTitle>
              <CardDescription>Access your RecoverIQ portal using your staff credentials.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <Input
                  label="Work email"
                  type="email"
                  placeholder="name@recoveriq.in"
                  error={errors.email?.message}
                  {...register('email')}
                />
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  error={errors.password?.message}
                  hint={capsLock ? 'Caps Lock is on' : undefined}
                  onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="p-1 text-fg-muted hover:text-fg cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                      ) : (
                        <Eye className="h-4 w-4" strokeWidth={1.75} />
                      )}
                    </button>
                  }
                  {...register('password')}
                />
                <div className="flex items-center justify-between text-xs">
                  <Link to="/forgot-password" className="text-fg-secondary hover:text-fg underline-offset-4 hover:underline">
                    Forgot password?
                  </Link>
                  <Link to="/signup" className="text-accent-text hover:underline font-medium underline-offset-4">
                    Request access
                  </Link>
                </div>
                <Button type="submit" className="w-full" loading={isSubmitting}>
                  Sign in to portal
                </Button>
              </form>

              <div className="pt-4 border-t border-border">
                <p className="text-xs font-medium uppercase tracking-wider text-fg-muted mb-2.5">
                  Demo accounts (Password123!)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => {
                        setValue('email', acc.email);
                        setValue('password', 'Password123!');
                      }}
                      className="px-3 py-2 text-left rounded-sm border border-border bg-subtle hover:border-border-strong text-xs transition-colors duration-150 cursor-pointer"
                    >
                      <span className="font-medium block text-fg">{acc.label}</span>
                      <span className="text-xs text-fg-muted truncate block">{acc.email}</span>
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="hidden lg:flex lg:col-span-6 rounded-md bg-ink text-ink-fg p-8 flex-col justify-between">
          <div className="space-y-3">
            <Badge tone="accent">One case. One trail.</Badge>
            <h2 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
              Coordinated recovery with built-in borrower verification.
            </h2>
          </div>
          <div className="rounded-md bg-surface text-fg border border-border p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold tabular-nums">LN20260018</span>
              <Badge dot tone="green">
                verified
              </Badge>
            </div>
            <p className="text-xs text-fg-secondary">
              Visit note confirmed by borrower via OTP link. Promise-to-pay scheduled for 05 Dec.
            </p>
          </div>
          <p className="text-xs text-fg-muted">Role-based access enforced on every API route.</p>
        </div>
      </div>
    </PublicShell>
  );
}
