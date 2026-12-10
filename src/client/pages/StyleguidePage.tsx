import { motion } from 'motion/react';
import { Button } from '../components/ui/Button';
import { GlassCard } from '../components/ui/GlassCard';
import { TrustBadge, ShieldVerdictTag } from '../components/ui/TrustBadge';
import { useI18n } from '../lib/i18n';
import { fadeRise } from '../motion/presets';

export function StyleguidePage() {
  const t = useI18n();
  const swatches = [
    { name: '--bg-0 (Canvas Ink)', token: 'var(--bg-0)' },
    { name: '--bg-1 (Elevated)', token: 'var(--bg-1)' },
    { name: '--bg-2 (Recessed)', token: 'var(--bg-2)' },
    { name: '--accent-1 (Sky)', token: 'var(--accent-1)' },
    { name: '--accent-2 (Azure)', token: 'var(--accent-2)' },
    { name: '--accent-3 (Violet Depth)', token: 'var(--accent-3)' },
    { name: '--bull (Mint)', token: 'var(--bull)' },
    { name: '--bear (Rose)', token: 'var(--bear)' },
    { name: '--warn (Amber)', token: 'var(--warn)' },
  ];

  return (
    <motion.div initial="initial" animate="animate" variants={fadeRise} className="space-y-8">
      <div>
        <div className="font-mono text-xs text-[var(--accent-1)]">DESIGN SYSTEM v2</div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tx-1)]">
          {t('Midnight Ink & Frosted Ice Styleguide')}
        </h1>
        <p className="text-sm text-[var(--tx-2)]">
          Neutral frosted glass on ink canvas, hairline 1px borders, fixed geometry ratios, and tokenized semantics.
        </p>
      </div>

      <GlassCard className="space-y-4">
        <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">Colour Tokens</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {swatches.map((s) => (
            <div key={s.name} className="flex items-center gap-3 rounded-xl border border-[var(--line)] p-3 bg-[var(--surface-2)]">
              <div className="h-9 w-9 rounded-lg border border-[var(--line-strong)] shrink-0" style={{ background: s.token }} />
              <div className="font-mono text-xs text-[var(--tx-1)]">{s.name}</div>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard className="space-y-4">
        <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">Interactive Controls & Tags</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary">Primary Action</Button>
          <Button variant="secondary">Secondary Glass</Button>
          <Button variant="ghost">Ghost Action</Button>
          <Button variant="danger">Danger Alert</Button>
          <Button loading>Loading State</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <TrustBadge tier="high" />
          <TrustBadge tier="medium" />
          <TrustBadge tier="low" />
          <ShieldVerdictTag verdict="verified" />
          <ShieldVerdictTag verdict="rumour" />
          <ShieldVerdictTag verdict="promptInjection" />
        </div>
      </GlassCard>
    </motion.div>
  );
}
