import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, ShieldCheck, Sparkles } from 'lucide-react';
import { CoreOrbSlot } from '../../features/core-orb/CoreOrbSlot';
import { GlassCard } from '../../components/ui/GlassCard';
import { fadeRise } from '../../motion/presets';

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <motion.div
      initial="initial"
      animate="animate"
      variants={fadeRise}
      className="mx-auto max-w-6xl py-4"
      data-no-overlap="true"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Auth Form Card */}
        <GlassCard padding="lg" className="lg:col-span-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--tx-2)] hover:text-[var(--tx-1)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to EXXA Home</span>
            </Link>

            <div className="space-y-1.5">
              <div className="font-mono text-xs tracking-wider text-[var(--accent-1)]">
                EXXA WORKSPACE ACCESS
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tx-1)]">
                {title}
              </h1>
              <p className="text-sm text-[var(--tx-2)]">{subtitle}</p>
            </div>

            {children}
          </div>

          <p className="pt-4 border-t border-[var(--line)] text-[11px] text-[var(--tx-3)]">
            Educational research workspace only · Paper-trading simulator · No real brokerage access.
          </p>
        </GlassCard>

        {/* Right Aurora Showcase Panel with Crystalized Ball & 2 Floating Glass Cards */}
        <GlassCard
          solid
          padding="lg"
          className="hidden lg:col-span-6 lg:flex flex-col justify-between gap-6 overflow-hidden"
        >
          <div className="space-y-2 relative z-10 rounded-2xl bg-[var(--bg-1)]/65 p-3 backdrop-blur-sm border border-[var(--line)]">
            <div className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent-1)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>EXXA Core · Live Verification Engine</span>
            </div>
            <h2 className="font-display text-xl font-semibold text-[var(--tx-1)]">
              Every thesis audited verbatim before odds are scored.
            </h2>
          </div>

          <div className="flex justify-center py-2">
            <CoreOrbSlot size="side" />
          </div>

          <div className="grid grid-cols-2 gap-4 relative z-10" data-card-row="true">
            <div data-card="true" className="glass p-4 space-y-1.5">
              <div className="font-mono text-xs font-bold text-[var(--accent-1)]">
                6-Agent Pipeline
              </div>
              <p className="text-xs text-[var(--tx-2)]">
                Bull, Bear & Quant debate inside ±20% empirical base-rate guardrails.
              </p>
            </div>
            <div data-card="true" className="glass p-4 space-y-1.5">
              <div className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[var(--bull)]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Shield Active</span>
              </div>
              <p className="text-xs text-[var(--tx-2)]">
                Multi-script prompt injections & unverified rumours quarantined automatically.
              </p>
            </div>
          </div>
        </GlassCard>
      </div>
    </motion.div>
  );
}
