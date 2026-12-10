import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ShieldBan,
  ShieldCheck,
} from 'lucide-react';
import type { ShieldVerdict, TrustTier } from '../../../shared/schemas';

export function TrustBadge({ tier }: { tier: TrustTier }) {
  const config =
    tier === 'high'
      ? { label: 'High trust', color: 'text-[var(--bull)]', Icon: ShieldCheck }
      : tier === 'medium'
      ? { label: 'Medium trust', color: 'text-sky-500 dark:text-sky-300', Icon: CheckCircle2 }
      : { label: 'Low trust', color: 'text-[var(--warn)]', Icon: HelpCircle };

  const Icon = config.Icon;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${config.color}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}

export function ShieldVerdictTag({ verdict }: { verdict: ShieldVerdict }) {
  const map: Record<ShieldVerdict, { label: string; color: string; Icon: typeof ShieldCheck }> = {
    verified: { label: 'Verified', color: 'text-[var(--bull)]', Icon: ShieldCheck },
    cleanLowTrust: { label: 'Clean (low weight)', color: 'text-sky-400', Icon: CheckCircle2 },
    unverified: { label: 'Unverified', color: 'text-[var(--warn)]', Icon: HelpCircle },
    rumour: { label: 'Unverified rumour', color: 'text-[var(--warn)]', Icon: AlertTriangle },
    coordinatedHype: { label: 'Coordinated hype', color: 'text-[var(--bear)]', Icon: ShieldBan },
    promptInjection: { label: 'Prompt injection', color: 'text-[var(--bear)]', Icon: ShieldBan },
  };
  const cfg = map[verdict];
  const Icon = cfg.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${cfg.color}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
