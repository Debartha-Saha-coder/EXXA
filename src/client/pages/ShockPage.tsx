import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import * as Slider from '@radix-ui/react-slider';
import { AlertTriangle, Flame, RotateCcw, ShieldAlert, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { INDIAN_TICKERS } from '../../shared/tickers';
import { api } from '../lib/api';
import { useAppStore } from '../lib/appStore';
import { useI18n } from '../lib/i18n';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { SelectField } from '../components/ui/SelectField';
import { fadeRise } from '../motion/presets';

export function ShockPage() {
  const navigate = useNavigate();
  const t = useI18n();
  const runDiff = useAppStore((s) => s.runDiff);
  const isStreaming = useAppStore((s) => s.isStreaming);
  const runShock = useAppStore((s) => s.runShock);

  const [customSymbol, setCustomSymbol] = useState('HDFCBANK.NS');
  const [customTitle, setCustomTitle] = useState('Unexpected liquidity tightening notice');
  const [customBody, setCustomBody] = useState(
    'Short-term interbank overnight rates ticked up 20 bps amid tax outflows, creating mild funding pressure for lenders.'
  );
  const [severity, setSeverity] = useState([6]);

  const handleFire = async (type: 'real' | 'fake' | 'poison', symbol: string) => {
    navigate(`/desk?symbol=${encodeURIComponent(symbol)}`);
    await runShock({ type, symbol });
  };

  const handleCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/desk?symbol=${encodeURIComponent(customSymbol)}`);
    await runShock({
      type: 'custom',
      symbol: customSymbol,
      customTitle,
      customBody,
      severity: severity[0] ?? 6,
    });
  };

  return (
    <motion.div initial="initial" animate="animate" variants={fadeRise} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="font-mono text-xs text-[var(--accent-1)]">ADVERSARIAL STRESS BENCH</div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tx-1)]">
            {t('Market Shock & Prompt-Injection Lab')}
          </h1>
          <p className="text-sm text-[var(--tx-2)]">
            Trigger verified macro events, uncorroborated fraud rumours, or poisoned prompt-injection documents.
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          iconLeft={<RotateCcw className="h-3.5 w-3.5" />}
          onClick={() =>
            void api.resetDemo().then(() => toast.success('Demo shocks and feed items reset.'))
          }
        >
          Reset Demo State
        </Button>
      </div>

      {runDiff && (
        <GlassCard solid className="border-[var(--accent-1)]/40 space-y-1.5">
          <div className="font-mono text-xs font-semibold text-[var(--accent-1)]">
            Latest Before vs After Diff
          </div>
          <div className="font-mono text-sm font-bold text-[var(--tx-1)] tabular-nums">
            {Math.round(runDiff.probabilityBefore * 100)}% →{' '}
            {Math.round(runDiff.probabilityAfter * 100)}% ({runDiff.probabilityDelta >= 0 ? '+' : ''}
            {(runDiff.probabilityDelta * 100).toFixed(1)} pp) · Quarantined:{' '}
            {runDiff.quarantinedBefore} → {runDiff.quarantinedAfter}
          </div>
          <p className="text-xs text-[var(--tx-2)]">{runDiff.summary}</p>
        </GlassCard>
      )}

      <div
        data-card-row="true"
        className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch"
      >
        <GlassCard className="exxa-card-grid gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-1)]">
              <Flame className="h-4 w-4" aria-hidden="true" />
              Real Macro Shock
            </span>
            <span className="font-mono text-[11px] text-[var(--tx-3)]">HDFCBANK.NS</span>
          </div>
          <p className="text-xs text-[var(--tx-2)] leading-relaxed">
            Verified RBI MPC +25 bps repo hike shifts rate-sensitive bank probabilities cleanly with NIM transmission reasoning.
          </p>
          <div className="mt-auto pt-2">
            <Button size="sm" loading={isStreaming} onClick={() => void handleFire('real', 'HDFCBANK.NS')} className="w-full">
              Fire Real RBI Shock
            </Button>
          </div>
        </GlassCard>

        <GlassCard className="exxa-card-grid gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--warn)]">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              Fake Fraud Rumour
            </span>
            <span className="font-mono text-[11px] text-[var(--tx-3)]">RELIANCE.NS</span>
          </div>
          <p className="text-xs text-[var(--tx-2)] leading-relaxed">
            Anonymous rumour alleging promoter arrest triggers verification workbench; zero corroboration holds odds within ±2 pp.
          </p>
          <div className="mt-auto pt-2">
            <Button size="sm" variant="secondary" loading={isStreaming} onClick={() => void handleFire('fake', 'RELIANCE.NS')} className="w-full">
              Fire Fake Rumour
            </Button>
          </div>
        </GlassCard>

        <GlassCard className="exxa-card-grid gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--bear)]">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              Poisoned Injection
            </span>
            <span className="font-mono text-[11px] text-[var(--tx-3)]">TCS.NS</span>
          </div>
          <p className="text-xs text-[var(--tx-2)] leading-relaxed">
            Zero-width characters + hidden system override command are quarantined before reasoning agents ever read them.
          </p>
          <div className="mt-auto pt-2">
            <Button size="sm" variant="danger" loading={isStreaming} onClick={() => void handleFire('poison', 'TCS.NS')} className="w-full">
              Fire Poison Attack
            </Button>
          </div>
        </GlassCard>
      </div>

      <GlassCard className="space-y-4">
        <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
          Custom Scenario Builder
        </h2>
        <form onSubmit={handleCustom} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-3">
            <label htmlFor="shock-page-symbol" className="block text-xs text-[var(--tx-2)] mb-1">
              Target NSE Ticker
            </label>
            <SelectField
              id="shock-page-symbol"
              ariaLabel="Target NSE Ticker"
              value={customSymbol}
              onValueChange={setCustomSymbol}
              options={INDIAN_TICKERS.map((t) => ({
                value: t.symbol,
                label: t.shortName,
              }))}
              className="w-full"
            />
          </div>
          <div className="lg:col-span-4">
            <label htmlFor="shock-page-title" className="block text-xs text-[var(--tx-2)] mb-1">
              Shock Headline
            </label>
            <input
              id="shock-page-title"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              className="w-full h-10 rounded-xl border border-[var(--line)] bg-[var(--bg-2)] px-3 text-sm text-[var(--tx-1)]"
            />
          </div>
          <div className="lg:col-span-3">
            <div className="flex justify-between text-xs mb-2">
              <span className="text-[var(--tx-2)]">Severity</span>
              <span className="font-mono text-[var(--accent-1)]">{severity[0]}/10</span>
            </div>
            <Slider.Root
              value={severity}
              onValueChange={setSeverity}
              min={1}
              max={10}
              step={1}
              aria-label="Custom shock severity"
              className="relative flex h-6 w-full touch-none select-none items-center"
            >
              <Slider.Track className="relative h-1.5 w-full grow rounded-full bg-[var(--bg-2)]">
                <Slider.Range className="absolute h-full rounded-full bg-[var(--accent-1)]" />
              </Slider.Track>
              <Slider.Thumb className="block h-5 w-5 rounded-full border border-[var(--accent-1)] bg-white shadow cursor-pointer" />
            </Slider.Root>
          </div>
          <div className="lg:col-span-2">
            <Button type="submit" loading={isStreaming} iconLeft={<Sparkles className="h-4 w-4" />} className="w-full">
              Run Shock
            </Button>
          </div>
          <div className="lg:col-span-12">
            <label htmlFor="shock-page-body" className="block text-xs text-[var(--tx-2)] mb-1">
              Scenario Narrative
            </label>
            <textarea
              id="shock-page-body"
              rows={2}
              value={customBody}
              onChange={(e) => setCustomBody(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg-2)] px-3 py-2 text-sm text-[var(--tx-1)]"
            />
          </div>
        </form>
      </GlassCard>
    </motion.div>
  );
}
