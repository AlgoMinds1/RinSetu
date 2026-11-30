import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicShell } from '../../components/layout/PublicShell';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, useToast } from '../../components/ui';
import { apiFetch } from '../../lib/api';

const signupSchema = z.object({
  name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().min(10, 'Enter a valid 10-digit phone number'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type SignupValues = z.infer<typeof signupSchema>;

export function SignupPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    document.title = 'Request access — RecoverIQ';
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (values: SignupValues) => {
    try {
      await apiFetch('/auth/signup', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      toast('Access request submitted for L1 Manager review.', 'success');
      navigate('/awaiting-approval', {
        state: {
          code: 'ACCOUNT_PENDING',
          message: 'Your request has been submitted. An L1 Manager will review and assign your role.',
        },
      });
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to submit request', 'error');
    }
  };

  return (
    <PublicShell>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch animate-page-in">
        <div className="lg:col-span-6">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Request staff access</CardTitle>
              <CardDescription>New accounts remain pending until an L1 Manager assigns a role.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <Input label="Full name" placeholder="Priya Sharma" error={errors.name?.message} {...register('name')} />
                <Input
                  label="Work email"
                  type="email"
                  placeholder="priya@recoveriq.in"
                  error={errors.email?.message}
                  {...register('email')}
                />
                <Input
                  label="Phone number"
                  placeholder="9820012345"
                  hint="10-digit mobile number; masked in shared views."
                  error={errors.phone?.message}
                  {...register('phone')}
                />
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 8 characters"
                  error={errors.password?.message}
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
                <Button type="submit" className="w-full" loading={isSubmitting}>
                  Submit access request
                </Button>
                <p className="text-xs text-center text-fg-secondary">
                  Already approved?{' '}
                  <Link to="/login" className="text-accent-text font-medium hover:underline underline-offset-4">
                    Sign in
                  </Link>
                </p>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="hidden lg:flex lg:col-span-6 rounded-md bg-ink text-ink-fg p-8 flex-col justify-between">
          <div className="space-y-3">
            <Badge tone="neutral">Least-privilege access</Badge>
            <h2 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
              Every staff role is verified by an L1 Manager before activation.
            </h2>
          </div>
          <div className="rounded-md bg-surface text-fg border border-border p-4 space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">Approval workflow</p>
            <p className="text-xs text-fg-secondary leading-relaxed">
              Submit request → L1 Manager reviews in Users → Role assigned (Agent, L2, L1, or Executive) → Portal
              activated.
            </p>
          </div>
          <p className="text-xs text-fg-muted">All account approvals are recorded in the audit log.</p>
        </div>
      </div>
    </PublicShell>
  );
}
