import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, RefreshCw, Scale } from 'lucide-react';
import { INDIAN_TICKERS } from '../../shared/tickers';
import { useAppStore } from '../lib/appStore';
import { useI18n } from '../lib/i18n';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { BalanceScale } from '../components/ui/BalanceScale';
import { CitationChip } from '../components/ui/CitationChip';
import { SelectField } from '../components/ui/SelectField';
import { fadeRise } from '../motion/presets';

export function DebatePage() {
  const navigate = useNavigate();
  const t = useI18n();
  const latestRun = useAppStore((s) => s.latestRun);
  const activeSymbol = useAppStore((s) => s.activeSymbol);
  const horizonDays = useAppStore((s) => s.horizonDays);
  const language = useAppStore((s) => s.language);
  const isStreaming = useAppStore((s) => s.isStreaming);
  const runAnalysis = useAppStore((s) => s.runAnalysis);

  useEffect(() => {
    if (!latestRun && !isStreaming) {
      void runAnalysis({ symbol: activeSymbol || 'RELIANCE.NS', horizonDays, language });
    }
  }, [latestRun, isStreaming, activeSymbol, horizonDays, language, runAnalysis]);

  const docById = new Map((latestRun?.documents ?? []).map((d) => [d.id, d]));

  return (
    <motion.div initial="initial" animate="animate" variants={fadeRise} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="font-mono text-xs text-[var(--accent-1)]">ADVERSARIAL DEBATE ARENA</div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tx-1)]">
            {t('Bull, Bear & Quant-Skeptic')}
          </h1>
          <p className="text-sm text-[var(--tx-2)]">
            Two-round adversarial debate constrained by quantitative base rates and verbatim filing evidence.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SelectField
            ariaLabel="Select ticker for debate"
            size="sm"
            value={latestRun?.symbol ?? activeSymbol}
            onValueChange={(next) => void runAnalysis({ symbol: next, horizonDays, language })}
            options={INDIAN_TICKERS.map((t) => ({
              value: t.symbol,
              label: t.shortName,
            }))}
            className="font-mono"
          />
          <Button
            size="sm"
            loading={isStreaming}
            iconLeft={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() =>
              void runAnalysis({ symbol: latestRun?.symbol ?? activeSymbol, horizonDays, language })
            }
          >
            Re-run Debate
          </Button>
          <Button
            size="sm"
            variant="secondary"
            iconRight={<ArrowRight className="h-3.5 w-3.5" />}
            onClick={() => navigate('/evidence')}
          >
            Audit Citations
          </Button>
        </div>
      </div>

      {!latestRun ? (
        <GlassCard>
          <p className="text-sm text-[var(--tx-2)]">
            Convening Bull, Bear, and Quant-Skeptic agents on verified filings...
          </p>
        </GlassCard>
      ) : (
        <>
          <GlassCard className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-lg">
              <div className="inline-flex items-center gap-2 font-mono text-xs text-[var(--accent-1)]">
                <Scale className="h-4 w-4" aria-hidden="true" />
                <span>{latestRun.symbol} · Evidence Balance</span>
              </div>
              <h2 className="font-display text-lg font-semibold text-[var(--tx-1)]">
                Disagreement {(latestRun.verdict.disagreementScore * 100).toFixed(0)}% · Quant Base Rate{' '}
                {Math.round(latestRun.quantStats.baseRateProbability * 100)}%
              </h2>
              <p className="text-xs text-[var(--tx-2)] leading-relaxed">{latestRun.verdict.thesis}</p>
            </div>
            <BalanceScale
              bullWeight={latestRun.verdict.bullWeight}
              bearWeight={latestRun.verdict.bearWeight}
            />
          </GlassCard>

          <div
            data-card-row="true"
            className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch"
          >
            {(['bull', 'bear', 'quant'] as const).map((agent) => {
              const turns = latestRun.debateTurns.filter((t) => t.agent === agent);
              const heading =
                agent === 'bull'
                  ? 'Bull Analyst'
                  : agent === 'bear'
                  ? 'Bear Analyst'
                  : 'Quant-Skeptic';
              const accent =
                agent === 'bull'
                  ? 'text-[var(--bull)]'
                  : agent === 'bear'
                  ? 'text-[var(--bear)]'
                  : 'text-[var(--accent-1)]';

              return (
                <GlassCard key={agent} className="space-y-4">
                  <div className={`font-display text-base font-semibold ${accent}`}>{heading}</div>
                  {turns.map((turn) => (
                    <div
                      key={`${agent}-${turn.round}`}
                      className="space-y-2.5 border-t border-[var(--line)] pt-3"
                    >
                      <div className="font-mono text-[11px] text-[var(--tx-3)]">
                        Round {turn.round}
                      </div>
                      <p className="text-xs font-medium text-[var(--tx-1)]">{turn.thesis}</p>
                      {turn.points.map((pt, i) => (
                        <div
                          key={i}
                          className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3 text-xs text-[var(--tx-2)] space-y-1.5"
                        >
                          <div>{pt.claim}</div>
                          <div className="flex items-center justify-between gap-2">
                            <CitationChip
                              docId={pt.docId}
                              quote={pt.quote}
                              doc={docById.get(pt.docId)}
                            />
                            <span className="font-mono text-[11px] text-[var(--tx-3)]">
                              Strength {pt.strength}/5
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </GlassCard>
              );
            })}
          </div>
        </>
      )}
    </motion.div>
  );
}
