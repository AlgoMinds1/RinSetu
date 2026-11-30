import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { PublicShell } from '../../components/layout/PublicShell';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, useToast } from '../../components/ui';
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
      <div className="max-w-md mx-auto px-4 py-14">
        <Card>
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
                type="password"
                placeholder="Enter your password"
                error={errors.password?.message}
                {...register('password')}
              />
              <div className="flex items-center justify-between text-xs">
                <Link to="/forgot-password" className="text-stone-600 hover:text-stone-900">
                  Forgot password?
                </Link>
                <Link to="/signup" className="text-[#EA580C] hover:underline font-medium">
                  Request access
                </Link>
              </div>
              <Button type="submit" className="w-full" loading={isSubmitting}>
                Sign in
              </Button>
            </form>

            <div className="pt-4 border-t border-[#E7E5E4]">
              <p className="text-xs font-medium text-stone-500 mb-2">Demo accounts (Password123!)</p>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setValue('email', acc.email);
                      setValue('password', 'Password123!');
                    }}
                    className="px-2.5 py-1.5 text-left rounded-md border border-[#E7E5E4] bg-stone-50 hover:bg-stone-100 text-xs text-stone-700 transition-colors duration-150 cursor-pointer"
                  >
                    <span className="font-medium block text-stone-900">{acc.label}</span>
                    <span className="text-[11px] text-stone-500 truncate block">{acc.email}</span>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </PublicShell>
  );
}
