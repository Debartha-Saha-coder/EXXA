import { useId } from 'react';
import { motion } from 'motion/react';
import { SPRING_SNAPPY } from '../../motion/presets';

export interface PillTabOption<T extends string> {
  value: T;
  label: string;
  badge?: string | number;
}

export interface PillTabsProps<T extends string> {
  options: Array<PillTabOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

export function PillTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}: PillTabsProps<T>) {
  const layoutGroupId = useId();

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-2)]/70 p-1 ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              active ? 'text-white' : 'text-[var(--tx-2)] hover:text-[var(--tx-1)]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`pill-tab-${layoutGroupId}`}
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-lg bg-[image:var(--accent-grad)] shadow-sm"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <span>{opt.label}</span>
              {opt.badge !== undefined && (
                <span className="font-mono text-[11px] opacity-85 tabular-nums">
                  {opt.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
