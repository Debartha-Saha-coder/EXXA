import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import * as Checkbox from '@radix-ui/react-checkbox';
import { toast } from 'sonner';
import { Check, CheckCircle2, Circle, Zap } from 'lucide-react';
import { useAuthStore } from '../../lib/authStore';
import { Button } from '../../components/ui/Button';
import { AuthLayout } from './AuthLayout';
import { FloatingField } from './FloatingField';

const SignUpFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Use at least 8 characters')
    .regex(/[0-9]/, 'Include at least one number')
    .regex(/[A-Za-z]/, 'Include at least one letter'),
  acceptResearchTerms: z.boolean().refine((v) => v === true, {
    message: 'Please acknowledge the educational paper-trading notice',
  }),
});

type SignUpFormValues = z.infer<typeof SignUpFormSchema>;

export function SignUpPage() {
  const navigate = useNavigate();
  const signUp = useAuthStore((s) => s.signUp);
  const enterAsJudge = useAuthStore((s) => s.enterAsJudge);
  const [succeeded, setSucceeded] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting, touchedFields },
  } = useForm<SignUpFormValues>({
    resolver: zodResolver(SignUpFormSchema),
    mode: 'onChange',
    defaultValues: { acceptResearchTerms: true },
  });

  const nameVal = watch('name', '');
  const emailVal = watch('email', '');
  const passVal = watch('password', '');

  const hasLen = passVal.length >= 8;
  const hasNum = /[0-9]/.test(passVal);
  const hasLetter = /[A-Za-z]/.test(passVal);
  const hasSpecialOrUpper = /[A-Z!@#$%^&*]/.test(passVal);
  const score = [hasLen, hasNum, hasLetter, hasSpecialOrUpper].filter(Boolean).length;
  const strengthLabel = score <= 1 ? 'Weak' : score <= 3 ? 'Fair' : 'Strong';
  const strengthColor =
    score <= 1 ? 'bg-[var(--bear)]' : score <= 3 ? 'bg-[var(--warn)]' : 'bg-[var(--bull)]';

  const onSubmit = async (values: SignUpFormValues) => {
    try {
      const user = await signUp(values.name, values.email, values.password);
      setSucceeded(true);
      toast.success(`Account ready — welcome, ${user.name}`);
      setTimeout(() => navigate('/dashboard'), 450);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create account');
    }
  };

  return (
    <AuthLayout
      title="Create your EXXA account"
      subtitle="Save paper-portfolio scenarios, tracked NSE equities, and calibration history."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FloatingField
          id="signup-name"
          label="Full name"
          autoComplete="name"
          error={errors.name?.message}
          valid={Boolean(touchedFields.name && !errors.name && nameVal.trim().length >= 2)}
          {...register('name')}
        />

        <FloatingField
          id="signup-email"
          label="Email address"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          valid={Boolean(touchedFields.email && !errors.email && emailVal.includes('@'))}
          {...register('email')}
        />

        <FloatingField
          id="signup-password"
          label="Password"
          isPassword
          autoComplete="new-password"
          error={errors.password?.message}
          valid={hasLen && hasNum && hasLetter}
          {...register('password')}
        />

        {/* Password Strength Meter & 3 Checks */}
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[var(--tx-3)]">Password strength</span>
            <span className="font-mono font-semibold text-[var(--tx-1)]">{strengthLabel}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-2)]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${strengthColor}`}
              style={{ width: `${Math.max(12, score * 25)}%` }}
            />
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px]">
            {[
              { ok: hasLen, text: '8+ characters' },
              { ok: hasNum, text: '1+ number' },
              { ok: hasLetter, text: '1+ letter' },
            ].map((rule) => (
              <li
                key={rule.text}
                className={`flex items-center gap-1.5 ${
                  rule.ok ? 'text-[var(--bull)]' : 'text-[var(--tx-3)]'
                }`}
              >
                {rule.ok ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Circle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{rule.text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Radix Terms Checkbox */}
        <div className="space-y-1">
          <Controller
            name="acceptResearchTerms"
            control={control}
            render={({ field }) => (
              <label className="flex items-start gap-2.5 text-xs text-[var(--tx-2)] cursor-pointer select-none">
                <Checkbox.Root
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[var(--line-strong)] bg-[var(--surface-2)] data-[state=checked]:bg-[var(--accent-2)] data-[state=checked]:border-[var(--accent-1)] text-white"
                >
                  <Checkbox.Indicator>
                    <Check className="h-3.5 w-3.5" />
                  </Checkbox.Indicator>
                </Checkbox.Root>
                <span>
                  I understand EXXA is strictly for educational research and paper trading, not investment advice.
                </span>
              </label>
            )}
          />
          {errors.acceptResearchTerms && (
            <p role="alert" className="text-xs text-[var(--bear)]">
              {errors.acceptResearchTerms.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          loading={isSubmitting}
          iconLeft={succeeded ? <Check className="h-4 w-4 text-[var(--bull)]" /> : undefined}
          className="w-full"
        >
          {succeeded ? 'Account Created' : 'Create Account'}
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={() =>
            void enterAsJudge('Judge Guest').then(() => {
              toast.success('Entered workspace as Judge Guest');
              navigate('/dashboard');
            })
          }
          iconLeft={<Zap className="h-4 w-4 text-[var(--warn)]" />}
          className="w-full"
        >
          Enter as Judge
        </Button>

        <p className="text-center text-xs text-[var(--tx-2)]">
          Already have an account?{' '}
          <Link to="/sign-in" className="text-[var(--accent-1)] font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
