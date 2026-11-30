import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { PublicShell } from '../../components/layout/PublicShell';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, useToast } from '../../components/ui';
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
      <div className="max-w-md mx-auto px-4 py-14">
        <Card>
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
                error={errors.phone?.message}
                {...register('phone')}
              />
              <Input
                label="Password"
                type="password"
                placeholder="Minimum 8 characters"
                error={errors.password?.message}
                {...register('password')}
              />
              <Button type="submit" className="w-full" loading={isSubmitting}>
                Submit access request
              </Button>
              <p className="text-xs text-center text-stone-600">
                Already approved?{' '}
                <Link to="/login" className="text-[#EA580C] font-medium hover:underline">
                  Sign in
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </PublicShell>
  );
}
