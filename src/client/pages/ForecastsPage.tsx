import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { toast } from 'sonner';
import { CheckCircle2, HelpCircle, RefreshCw, Target } from 'lucide-react';
import type { ForecastRecord } from '../../shared/schemas';
import type { ForecastScoreSummary } from '../../server/domain/forecast';
import { api } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { PillTabs } from '../components/ui/PillTabs';
import { fadeRise } from '../motion/presets';

export function ForecastsPage() {
  const t = useI18n();
  const [forecasts, setForecasts] = useState<ForecastRecord[]>([]);
  const [summary, setSummary] = useState<ForecastScoreSummary | null>(null);
  const [filter, setFilter] = useState<'all' | 'resolved' | 'pending'>('all');
  const [resolving, setResolving] = useState(false);

  const load = () => {
    void api.getForecasts().then((res) => {
      setForecasts(res.data.forecasts);
      setSummary(res.data.summary);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const handleResolve = async () => {
    setResolving(true);
    try {
      const res = await api.resolveForecasts();
      toast.success(`Resolved ${res.data.resolvedCount} due forecast(s).`);
      load();
    } finally {
      setResolving(false);
    }
  };

  const filtered = forecasts.filter((f) => {
    if (filter === 'resolved') return f.resolved;
    if (filter === 'pending') return !f.resolved;
    return true;
  });

  return (
    <motion.div initial="initial" animate="animate" variants={fadeRise} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tx-1)]">
            {t('Forecast Ledger & Calibration')}
          </h1>
          <p className="text-sm text-[var(--tx-2)]">
            Every EXXA call is logged as P(beat NIFTY 50) and scored with Brier calibration.
          </p>
        </div>
        <Button
          size="sm"
          loading={resolving}
          onClick={handleResolve}
          iconLeft={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Resolve Due Forecasts
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
        <GlassCard className="flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-[var(--tx-3)]">
              <span>Brier Score (lower is better)</span>
              <Tooltip.Provider>
                <Tooltip.Root>
                  <Tooltip.Trigger asChild>
                    <button type="button" aria-label="Brier score explanation" className="cursor-pointer">
                      <HelpCircle className="h-3.5 w-3.5 text-sky-400" />
                    </button>
                  </Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Content className="z-50 max-w-xs rounded-xl border border-[var(--glass-border)] bg-[var(--bg-1)] p-3 text-xs text-[var(--tx-2)] shadow-xl">
                      Mean squared error (p − outcome)². 0.00 is perfect calibration; 0.25 equals random 50/50 guessing.
                    </Tooltip.Content>
                  </Tooltip.Portal>
                </Tooltip.Root>
              </Tooltip.Provider>
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-sky-400 tabular-nums">
              {summary?.brierScore !== null && summary?.brierScore !== undefined
                ? summary.brierScore.toFixed(3)
                : '—'}
            </div>
          </div>
          <Target className="h-7 w-7 text-sky-400/70" aria-hidden="true" />
        </GlassCard>

        <GlassCard className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-[var(--tx-3)]">Directional Hit Rate</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[var(--bull)] tabular-nums">
              {summary?.directionalHitRate !== null && summary?.directionalHitRate !== undefined
                ? `${Math.round(summary.directionalHitRate * 100)}%`
                : '—'}
            </div>
          </div>
          <CheckCircle2 className="h-7 w-7 text-[var(--bull)]/70" aria-hidden="true" />
        </GlassCard>

        <GlassCard className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-[var(--tx-3)]">Resolved / Total Logged</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[var(--tx-1)] tabular-nums">
              {summary?.resolvedCount ?? 0} / {summary?.totalCount ?? 0}
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Calibration Curve */}
      {summary && summary.buckets.length > 0 && (
        <GlassCard className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
              Probability Calibration vs Ideal Diagonal
            </h2>
            <span className="text-xs text-[var(--tx-3)]">
              Seeded historical rows are clearly labelled Backtest (simulated)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <svg
              viewBox="0 0 320 220"
              className="md:col-span-5 h-52 w-full"
              role="img"
              aria-label="Forecast calibration curve"
            >
              <line x1="36" y1="184" x2="290" y2="20" stroke="rgba(140,207,255,0.28)" strokeDasharray="4 4" />
              <line x1="36" y1="184" x2="290" y2="184" stroke="rgba(140,207,255,0.2)" />
              <line x1="36" y1="20" x2="36" y2="184" stroke="rgba(140,207,255,0.2)" />
              {summary.buckets.map((b) => {
                const cx = 36 + b.meanPredicted * 254;
                const cy = 184 - b.observedHitRate * 164;
                return (
                  <g key={b.bucketLabel}>
                    <circle cx={cx} cy={cy} r="6" fill="var(--accent-1)" />
                    <text
                      x={cx}
                      y={cy - 10}
                      textAnchor="middle"
                      fontSize="9"
                      fill="var(--tx-1)"
                      fontFamily="var(--font-mono)"
                    >
                      {Math.round(b.observedHitRate * 100)}%
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="md:col-span-7 space-y-2 text-xs">
              {summary.buckets.map((b) => (
                <div
                  key={b.bucketLabel}
                  className="flex items-center justify-between rounded-xl border border-[var(--glass-border)] bg-[var(--bg-2)]/40 px-3 py-2 font-mono tabular-nums"
                >
                  <span className="text-[var(--tx-2)]">Bucket {b.bucketLabel} ({b.count})</span>
                  <span className="text-[var(--tx-1)]">
                    Predicted {Math.round(b.meanPredicted * 100)}% · Observed {Math.round(b.observedHitRate * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>
      )}

      {/* Filter & Ledger */}
      <PillTabs
        ariaLabel="Filter forecast ledger"
        value={filter}
        onChange={(v) => setFilter(v as typeof filter)}
        options={[
          { value: 'all', label: 'All Forecasts', badge: forecasts.length },
          { value: 'resolved', label: 'Resolved', badge: forecasts.filter((f) => f.resolved).length },
          { value: 'pending', label: 'Pending', badge: forecasts.filter((f) => !f.resolved).length },
        ]}
      />

      <GlassCard>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--glass-border)] text-[var(--tx-3)]">
              <tr>
                <th className="py-2.5 pr-3 font-medium">Ticker</th>
                <th className="py-2.5 px-3 font-medium">Horizon</th>
                <th className="py-2.5 px-3 text-right font-medium">Prob. Beat NIFTY</th>
                <th className="py-2.5 px-3 font-medium">Direction</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 pl-3 text-right font-medium">Brier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--glass-border)] font-mono tabular-nums">
              {filtered.map((f) => (
                <tr key={f.id}>
                  <td className="py-3 pr-3">
                    <div className="font-bold text-sky-400">{f.symbol}</div>
                    {f.backtestSimulated && (
                      <div className="font-sans text-[10px] text-[var(--tx-3)]">
                        Backtest (simulated)
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3">{f.horizonDays}d</td>
                  <td className="py-3 px-3 text-right font-semibold">
                    {Math.round(f.probabilityOutperform * 100)}%
                  </td>
                  <td className="py-3 px-3 font-sans capitalize">{f.direction}</td>
                  <td className="py-3 px-3 font-sans">
                    {f.resolved ? (
                      <span className={f.hit === false ? 'text-[var(--bear)]' : 'text-[var(--bull)]'}>
                        {f.outcome === 1 ? 'Beat NIFTY' : 'Trailed NIFTY'}
                      </span>
                    ) : (
                      <span className="text-[var(--warn)]">Pending resolution</span>
                    )}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    {f.brierScore !== null ? f.brierScore.toFixed(3) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </motion.div>
  );
}
