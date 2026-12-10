import * as Select from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

export interface SelectFieldProps<T extends string = string> {
  id?: string;
  value: T;
  onValueChange: (value: T) => void;
  options: readonly SelectOption<T>[];
  ariaLabel: string;
  placeholder?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function SelectField<T extends string = string>({
  id,
  value,
  onValueChange,
  options,
  ariaLabel,
  placeholder = 'Select...',
  size = 'md',
  className = '',
}: SelectFieldProps<T>) {
  const heightCls = size === 'sm' ? 'h-9 px-2.5 text-xs' : 'h-10 px-3 text-xs sm:text-sm';

  return (
    <Select.Root value={value} onValueChange={(v) => onValueChange(v as T)}>
      <Select.Trigger
        id={id}
        aria-label={ariaLabel}
        className={`inline-flex ${heightCls} items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] font-medium text-[var(--tx-1)] outline-none transition-all hover:border-[var(--line-strong)] hover:bg-[var(--surface-3)] focus-visible:ring-2 focus-visible:ring-[var(--focus)] cursor-pointer whitespace-nowrap shrink-0 ${className}`}
      >
        <Select.Value placeholder={placeholder} />
        <Select.Icon asChild>
          <ChevronDown className="h-3.5 w-3.5 text-[var(--tx-3)] shrink-0" aria-hidden="true" />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          align="end"
          className="glass-solid z-[var(--z-modal)] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-[var(--line-strong)] bg-[var(--bg-2)] p-1 shadow-2xl"
        >
          <Select.Viewport className="p-0.5">
            {options.map((opt) => (
              <Select.Item
                key={opt.value}
                value={opt.value}
                className="relative flex cursor-pointer select-none items-center justify-between gap-3 rounded-lg py-2 pl-2.5 pr-8 text-xs font-medium text-[var(--tx-2)] outline-none transition-colors data-[highlighted]:bg-[var(--surface-3)] data-[highlighted]:text-[var(--tx-1)] data-[state=checked]:text-[var(--accent-1)]"
              >
                <Select.ItemText>{opt.label}</Select.ItemText>
                <Select.ItemIndicator className="absolute right-2.5 flex items-center justify-center">
                  <Check className="h-3.5 w-3.5 text-[var(--accent-1)]" aria-hidden="true" />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
