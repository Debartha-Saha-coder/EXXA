import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { CheckCircle2 } from 'lucide-react';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { AuthLayout } from './AuthLayout';
import { FloatingField } from './FloatingField';

const ForgotSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

type ForgotValues = z.infer<typeof ForgotSchema>;

export function ForgotPasswordPage() {
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting, touchedFields },
  } = useForm<ForgotValues>({
    resolver: zodResolver(ForgotSchema),
    mode: 'onChange',
  });

  const emailVal = watch('email', '');

  const onSubmit = async (values: ForgotValues) => {
    try {
      const res = await api.authForgotPassword(values.email);
      setSentMessage(res.data.message);
      toast.success('Recovery instructions prepared');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Request failed');
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email address and we will prepare workspace recovery steps."
    >
      {sentMessage ? (
        <div className="rounded-xl border border-[var(--bull)]/35 bg-emerald-500/10 p-4 text-sm text-[var(--tx-1)] space-y-3">
          <div className="flex items-center gap-2 font-semibold text-[var(--bull)]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Check your inbox</span>
          </div>
          <p className="text-xs text-[var(--tx-2)]">{sentMessage}</p>
          <Link to="/sign-in" className="inline-block text-xs font-medium text-[var(--accent-1)] hover:underline">
            Return to Sign In →
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FloatingField
            id="forgot-email"
            label="Email address"
            type="email"
            autoComplete="email"
            error={errors.email?.message}
            valid={Boolean(touchedFields.email && !errors.email && emailVal.includes('@'))}
            {...register('email')}
          />

          <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
            Send Recovery Instructions
          </Button>

          <p className="text-center text-xs text-[var(--tx-2)]">
            Remembered your password?{' '}
            <Link to="/sign-in" className="text-[var(--accent-1)] font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
