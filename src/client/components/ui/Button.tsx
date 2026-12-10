import { forwardRef, type ReactNode } from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import { Check, Loader2 } from 'lucide-react';
import { SPRING_SNAPPY } from '../../motion/presets';

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  success?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    loading = false,
    success = false,
    disabled = false,
    iconLeft,
    iconRight,
    className = '',
    type = 'button',
    ...rest
  },
  ref
) {
  const sizeStyles =
    size === 'sm'
      ? 'min-h-[38px] px-3.5 py-1.5 text-xs gap-1.5'
      : size === 'lg'
      ? 'min-h-[48px] px-6 py-3 text-sm gap-2'
      : 'min-h-[42px] px-4 py-2 text-sm gap-2';

  const variantStyles =
    variant === 'primary'
      ? 'bg-[image:var(--accent-grad)] text-white shadow-[0_0_24px_rgba(79,107,255,0.28)] hover:brightness-110 border border-[var(--line-strong)]'
      : variant === 'secondary'
      ? 'glass-solid text-[var(--tx-1)] hover:border-[var(--line-strong)] hover:bg-[var(--surface-3)]'
      : variant === 'danger'
      ? 'bg-rose-500/15 text-[var(--bear)] border border-rose-400/35 hover:bg-rose-500/25'
      : 'text-[var(--tx-2)] hover:text-[var(--tx-1)] hover:bg-[var(--surface-2)] border border-transparent';

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      whileHover={disabled || loading ? undefined : { y: -1 }}
      whileTap={disabled || loading ? undefined : { scale: 0.96 }}
      transition={SPRING_SNAPPY}
      className={`group relative inline-flex items-center justify-center rounded-xl font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 disabled:opacity-50 disabled:cursor-not-allowed ${sizeStyles} ${variantStyles} ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : success ? (
        <motion.span
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={SPRING_SNAPPY}
          className="inline-flex shrink-0 text-[var(--bull)]"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
        </motion.span>
      ) : (
        iconLeft && <span className="shrink-0">{iconLeft}</span>
      )}
      <span>{children}</span>
      {!loading && !success && iconRight && (
        <span className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5">
          {iconRight}
        </span>
      )}
    </motion.button>
  );
});
