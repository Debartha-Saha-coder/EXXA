import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Check, Github, Sparkles, Zap } from 'lucide-react';
import { useAuthStore } from '../../lib/authStore';
import { Button } from '../../components/ui/Button';
import { AuthLayout } from './AuthLayout';
import { FloatingField } from './FloatingField';

const SignInFormSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});

type SignInFormValues = z.infer<typeof SignInFormSchema>;

export function SignInPage() {
  const navigate = useNavigate();
  const signIn = useAuthStore((s) => s.signIn);
  const enterAsJudge = useAuthStore((s) => s.enterAsJudge);
  const [succeeded, setSucceeded] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting, touchedFields },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(SignInFormSchema),
    mode: 'onChange',
  });

  const emailVal = watch('email', '');
  const passVal = watch('password', '');

  const onSubmit = async (values: SignInFormValues) => {
    try {
      const user = await signIn(values.email, values.password);
      setSucceeded(true);
      toast.success(`Welcome back, ${user.name}`);
      setTimeout(() => navigate('/dashboard'), 450);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Sign-in failed');
    }
  };

  const handleJudgeEntry = async (label?: string) => {
    try {
      const user = await enterAsJudge(label);
      toast.success(`Entered workspace as ${user.name}`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to enter guest session');
    }
  };

  return (
    <AuthLayout
      title="Sign in to EXXA"
      subtitle="Access your paper portfolio, forecast ledger, and live NSE research runs."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FloatingField
          id="signin-email"
          label="Email address"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          valid={Boolean(touchedFields.email && !errors.email && emailVal.includes('@'))}
          {...register('email')}
        />

        <FloatingField
          id="signin-password"
          label="Password"
          isPassword
          autoComplete="current-password"
          error={errors.password?.message}
          valid={Boolean(touchedFields.password && !errors.password && passVal.length >= 8)}
          {...register('password')}
        />

        <div className="flex items-center justify-between text-xs">
          <Link to="/forgot-password" className="text-[var(--accent-1)] hover:underline">
            Forgot password?
          </Link>
          <Link to="/sign-up" className="text-[var(--tx-2)] hover:text-[var(--tx-1)]">
            Need an account? <span className="text-[var(--accent-1)] font-medium">Sign up</span>
          </Link>
        </div>

        <Button
          type="submit"
          size="lg"
          loading={isSubmitting}
          iconLeft={succeeded ? <Check className="h-4 w-4 text-[var(--bull)]" /> : undefined}
          className="w-full"
        >
          {succeeded ? 'Signed in' : 'Sign In'}
        </Button>

        <div className="relative py-2">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-[var(--line)]" />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
            <span className="bg-[var(--bg-1)] px-2.5 text-[var(--tx-3)]">Instant Evaluation</span>
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="lg"
          onClick={() => void handleJudgeEntry('Judge Guest')}
          iconLeft={<Zap className="h-4 w-4 text-[var(--warn)]" />}
          className="w-full"
        >
          Enter as Judge
        </Button>

        <div className="grid grid-cols-2 gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void handleJudgeEntry('Google Guest')}
            iconLeft={<Sparkles className="h-3.5 w-3.5" />}
            className="border border-[var(--line)]"
          >
            Google Guest
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void handleJudgeEntry('GitHub Guest')}
            iconLeft={<Github className="h-3.5 w-3.5" />}
            className="border border-[var(--line)]"
          >
            GitHub Guest
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}
