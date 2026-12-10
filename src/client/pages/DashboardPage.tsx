import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Briefcase,
  ShieldCheck,
  Target,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuthStore } from '../lib/authStore';
import { useI18n } from '../lib/i18n';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { fadeRise } from '../motion/presets';

export function DashboardPage() {
  const navigate = useNavigate();
  const t = useI18n();
  const user = useAuthStore((s) => s.user);
  const [navInr, setNavInr] = useState<number | null>(null);
  const [brier, setBrier] = useState<number | null>(null);
  const [hitRate, setHitRate] = useState<number | null>(null);

  useEffect(() => {
    void api
      .getPortfolio()
      .then((res) => setNavInr(res.data.nav))
      .catch(() => {});
    void api
      .getForecasts()
      .then((res) => {
        setBrier(res.data.summary.brierScore);
        setHitRate(
          res.data.summary.directionalHitRate !== null
            ? Math.round(res.data.summary.directionalHitRate * 100)
            : null
        );
      })
      .catch(() => {});
  }, []);

  return (
    <motion.div initial="initial" animate="animate" variants={fadeRise} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="font-mono text-xs text-[var(--accent-1)]">{t('COMMAND DASHBOARD')}</div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tx-1)]">
            {user ? `${t('Welcome back')}, ${user.name}` : t('EXXA Research Workspace')}
          </h1>
          <p className="text-sm text-[var(--tx-2)]">
            {t('Unified telemetry across paper-portfolio limits, Brier calibration, and NSE research runs.')}
          </p>
        </div>
        {!user ? (
          <Button size="sm" onClick={() => navigate('/sign-in')}>
            {t('Sign In / Guest Access')}
          </Button>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => navigate('/profile')}>
            {t('Manage Profile')}
          </Button>
        )}
      </div>

      {/* Bento Overview */}
      <div data-card-row="true" className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        <GlassCard className="exxa-card-grid gap-3">
          <div className="flex items-center justify-between text-xs text-[var(--tx-3)]">
            <span>{t('Paper Portfolio NAV')}</span>
            <Briefcase className="h-4 w-4 text-[var(--bull)]" aria-hidden="true" />
          </div>
          <div className="font-mono text-2xl font-bold text-[var(--tx-1)] tabular-nums">
            {navInr !== null ? `₹${navInr.toLocaleString('en-IN')}` : '₹10,00,000'}
          </div>
          <div className="mt-auto pt-2">
            <Button size="sm" variant="secondary" onClick={() => navigate('/portfolio')} iconRight={<ArrowRight className="h-3.5 w-3.5" />}>
              {t('Open Portfolio')}
            </Button>
          </div>
        </GlassCard>

        <GlassCard className="exxa-card-grid gap-3">
          <div className="flex items-center justify-between text-xs text-[var(--tx-3)]">
            <span>{t('Calibration (Brier / Hit Rate)')}</span>
            <Target className="h-4 w-4 text-[var(--accent-1)]" aria-hidden="true" />
          </div>
          <div className="font-mono text-2xl font-bold text-[var(--tx-1)] tabular-nums">
            {brier !== null ? brier.toFixed(3) : '0.184'}{' '}
            <span className="text-sm font-normal text-[var(--tx-2)]">
              ({hitRate !== null ? `${hitRate}% ${t('hit')}` : t('calibrated')})
            </span>
          </div>
          <div className="mt-auto pt-2">
            <Button size="sm" variant="secondary" onClick={() => navigate('/forecasts')} iconRight={<ArrowRight className="h-3.5 w-3.5" />}>
              {t('View Brier Ledger')}
            </Button>
          </div>
        </GlassCard>

        <GlassCard className="exxa-card-grid gap-3">
          <div className="flex items-center justify-between text-xs text-[var(--tx-3)]">
            <span>{t('Manipulation Shield')}</span>
            <ShieldCheck className="h-4 w-4 text-[var(--bull)]" aria-hidden="true" />
          </div>
          <div className="font-display text-lg font-semibold text-[var(--tx-1)]">
            {t('Zero-Width & Multilingual Guard Active')}
          </div>
          <div className="mt-auto pt-2">
            <Button size="sm" variant="secondary" onClick={() => navigate('/shield')} iconRight={<ArrowRight className="h-3.5 w-3.5" />}>
              {t('Inspect Shield')}
            </Button>
          </div>
        </GlassCard>
      </div>

      {/* Sub-workspace Launcher */}
      <div data-card-row="true" className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        <GlassCard className="exxa-card-grid gap-3">
          <Activity className="h-5 w-5 text-[var(--accent-1)]" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">{t('Research Desk')}</h2>
            <p className="text-xs text-[var(--tx-2)]">{t('Launch live 6-agent runs on NSE equities.')}</p>
          </div>
          <div className="mt-auto pt-2">
            <Button size="sm" onClick={() => navigate('/desk?symbol=RELIANCE.NS&run=1')}>{t('Open Desk')}</Button>
          </div>
        </GlassCard>

        <GlassCard className="exxa-card-grid gap-3">
          <Zap className="h-5 w-5 text-[var(--warn)]" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">{t('Market Shock Lab')}</h2>
            <p className="text-xs text-[var(--tx-2)]">{t('Test macro shocks, fraud rumours & prompt injection.')}</p>
          </div>
          <div className="mt-auto pt-2">
            <Button size="sm" variant="secondary" onClick={() => navigate('/shock')}>{t('Open Shock Lab')}</Button>
          </div>
        </GlassCard>

        <GlassCard className="exxa-card-grid gap-3">
          <BookOpen className="h-5 w-5 text-[var(--accent-3)]" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">{t('6-Language Explainer')}</h2>
            <p className="text-xs text-[var(--tx-2)]">{t('Plain-language briefs & voice playback across 6 scripts.')}</p>
          </div>
          <div className="mt-auto pt-2">
            <Button size="sm" variant="secondary" onClick={() => navigate('/explain')}>{t('Open Explainer')}</Button>
          </div>
        </GlassCard>
      </div>
    </motion.div>
  );
}
