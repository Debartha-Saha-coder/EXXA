import { forwardRef, useState, type InputHTMLAttributes } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';

export interface FloatingFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'placeholder'> {
  id: string;
  label: string;
  error?: string;
  valid?: boolean;
  isPassword?: boolean;
}

export const FloatingField = forwardRef<HTMLInputElement, FloatingFieldProps>(function FloatingField(
  { id, label, error, valid, isPassword = false, type = 'text', className = '', ...rest },
  ref
) {
  const [revealed, setRevealed] = useState(false);
  const inputType = isPassword ? (revealed ? 'text' : 'password') : type;

  return (
    <div className={`space-y-1.5 min-w-0 ${className}`}>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          type={inputType}
          placeholder=" "
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`peer block w-full min-h-[52px] rounded-xl border bg-[var(--surface-2)] px-3.5 pt-5 pb-1.5 pr-11 text-sm text-[var(--tx-1)] transition-colors focus:outline-none focus:ring-2 ${
            error
              ? 'border-[var(--bear)]/70 focus:ring-[var(--bear)]/30'
              : valid
              ? 'border-[var(--bull)]/60 focus:ring-[var(--bull)]/25'
              : 'border-[var(--line)] focus:border-[var(--accent-1)] focus:ring-[var(--accent-1)]/25'
          }`}
          {...rest}
        />
        <label
          htmlFor={id}
          className="pointer-events-none absolute left-3.5 top-3.5 origin-[0] -translate-y-2.5 scale-75 text-xs font-medium text-[var(--tx-2)] transition-all duration-150 peer-placeholder-shown:translate-y-0 peer-placeholder-shown:scale-100 peer-placeholder-shown:text-sm peer-placeholder-shown:text-[var(--tx-3)] peer-focus:-translate-y-2.5 peer-focus:scale-75 peer-focus:text-xs peer-focus:text-[var(--accent-1)]"
        >
          {label}
        </label>

        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {error ? (
            <AlertCircle className="h-4 w-4 text-[var(--bear)]" aria-hidden="true" />
          ) : valid ? (
            <CheckCircle2 className="h-4 w-4 text-[var(--bull)]" aria-hidden="true" />
          ) : null}

          {isPassword && (
            <button
              type="button"
              onClick={() => setRevealed((v) => !v)}
              aria-label={revealed ? `Hide ${label}` : `Show ${label}`}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--tx-3)] hover:text-[var(--tx-1)] hover:bg-[var(--surface-3)] cursor-pointer"
            >
              {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-[var(--bear)] flex items-center gap-1">
          <span>{error}</span>
        </p>
      )}
    </div>
  );
});
