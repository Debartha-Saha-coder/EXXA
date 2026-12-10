import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, ShieldAlert, Sparkles, Target, Zap } from 'lucide-react';
import { useAppStore } from '../lib/appStore';
import { useI18n } from '../lib/i18n';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { fadeRise } from '../motion/presets';

export function JudgePage() {
  const navigate = useNavigate();
  const t = useI18n();
  const setJudgeDockOpen = useAppStore((s) => s.setJudgeDockOpen);
  const runShock = useAppStore((s) => s.runShock);

  const checks = [
    {
      title: 'Forecast Calibration & Base-Rate Anchor',
      detail: 'Probabilistic P(beat NIFTY 50) clamped ±20% around 120-day empirical base rates and audited with Brier scores.',
      route: '/forecasts',
      cta: 'Inspect Brier Ledger',
    },
    {
      title: 'Server-Side Verbatim Citation Verifier',
      detail: 'Every claim quote (12–200 chars) verified by offset against stored filings; unsupported claims removed server-side.',
      route: '/evidence',
      cta: 'Inspect Citation Proof',
    },
    {
      title: 'Multilingual Prompt-Injection Shield',
      detail: 'Strips zero-width tricks, flags English/Hindi/Bengali injection patterns & coordinated 5-word shingle hype.',
      route: '/shield',
      cta: 'Inspect Shield Logs',
    },
    {
      title: 'Quarter-Kelly Paper Risk Engine',
      detail: 'Enforces 10% position, 25% sector, 10% cash reserve, 15% drawdown breaker & 5 portfolio stress scenarios.',
      route: '/portfolio',
      cta: 'Inspect Paper Risk',
    },
  ];

  return (
    <motion.div initial="initial" animate="animate" variants={fadeRise} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="font-mono text-xs text-[var(--accent-1)]">EVALUATION WORKSPACE</div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tx-1)]">
            {t('Judge Rubric & Live Proofs')}
          </h1>
          <p className="text-sm text-[var(--tx-2)]">
            Every engineering guardrail has a live interactive trigger and verifiable before-vs-after audit trail.
          </p>
        </div>
        <Button iconLeft={<Zap className="h-4 w-4" />} onClick={() => setJudgeDockOpen(true)}>
          Open Live Judge Drawer
        </Button>
      </div>

      <div data-card-row="true" className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        {checks.map((item) => (
          <GlassCard key={item.title} className="exxa-card-grid gap-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--bull)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Verified Safeguard</span>
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
                {item.title}
              </h2>
              <p className="text-xs text-[var(--tx-2)] leading-relaxed">{item.detail}</p>
            </div>
            <div className="mt-auto pt-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => navigate(item.route)}
                iconRight={<ArrowRight className="h-3.5 w-3.5" />}
              >
                {item.cta}
              </Button>
            </div>
          </GlassCard>
        ))}
      </div>

      <GlassCard solid className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--warn)]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>1-Click Adversarial Proof</span>
          </div>
          <p className="text-sm text-[var(--tx-1)]">
            Fire the poisoned TCS document directly to watch EXXA quarantine the attack and preserve verified pricing.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Button
            size="sm"
            variant="danger"
            iconLeft={<ShieldAlert className="h-4 w-4" />}
            onClick={() => {
              navigate('/desk?symbol=TCS.NS');
              void runShock({ type: 'poison', symbol: 'TCS.NS' });
            }}
          >
            Test Poison Attack
          </Button>
          <Button
            size="sm"
            variant="secondary"
            iconLeft={<Target className="h-4 w-4" />}
            onClick={() => navigate('/shock')}
          >
            Open Full Shock Lab
          </Button>
        </div>
      </GlassCard>
    </motion.div>
  );
}
