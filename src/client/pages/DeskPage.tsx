import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileWarning,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { INDIAN_TICKERS, resolveTickerMeta } from '../../shared/tickers';
import type { PriceBar } from '../../server/domain/stats';
import { api } from '../lib/api';
import { useAppStore } from '../lib/appStore';
import { useI18n } from '../lib/i18n';
import { CoreOrbSlot } from '../features/core-orb/CoreOrbSlot';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { PillTabs } from '../components/ui/PillTabs';
import { ProbabilityRing } from '../components/ui/ProbabilityRing';
import { CitationChip } from '../components/ui/CitationChip';
import { PipelineRail } from '../components/ui/PipelineRail';
import { BalanceScale } from '../components/ui/BalanceScale';
import { PriceChart } from '../components/ui/PriceChart';
import { ShieldVerdictTag, TrustBadge } from '../components/ui/TrustBadge';
import { SelectField } from '../components/ui/SelectField';
import { fadeRise } from '../motion/presets';

export function DeskPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const t = useI18n();

  const latestRun = useAppStore((s) => s.latestRun);
  const runDiff = useAppStore((s) => s.runDiff);
  const isStreaming = useAppStore((s) => s.isStreaming);
  const activeStep = useAppStore((s) => s.activeStep);
  const statusLine = useAppStore((s) => s.statusLine);
  const language = useAppStore((s) => s.language);
  const horizonDays = useAppStore((s) => s.horizonDays);
  const setHorizonDays = useAppStore((s) => s.setHorizonDays);
  const runAnalysis = useAppStore((s) => s.runAnalysis);

  const urlSymbol = searchParams.get('symbol') || latestRun?.symbol || 'RELIANCE.NS';
  const shouldAutoRun = searchParams.get('run') === '1';
  const meta = resolveTickerMeta(urlSymbol);

  const [range, setRange] = useState<'1mo' | '3mo' | '6mo' | '1y'>('6mo');
  const [bars, setBars] = useState<PriceBar[]>([]);
  const [replayBadge, setReplayBadge] = useState(true);
  const [activeTab, setActiveTab] = useState<'debate' | 'evidence' | 'shield' | 'risk' | 'explain'>('debate');
  const [highlightedDocId, setHighlightedDocId] = useState<string | null>(null);
  const initBootRef = useRef<string | null>(null);

  useEffect(() => {
    void api
      .getHistory(meta.symbol, range)
      .then((res) => {
        setBars(res.data.bars);
        setReplayBadge(res.data.replay);
      })
      .catch(() => {});
  }, [meta.symbol, range]);

  useEffect(() => {
    const key = `${meta.symbol}:${shouldAutoRun}`;
    if (shouldAutoRun && initBootRef.current !== key && !isStreaming) {
      initBootRef.current = key;
      void runAnalysis({ symbol: meta.symbol, horizonDays, language });
      searchParams.delete('run');
      setSearchParams(searchParams, { replace: true });
    } else if (!latestRun && !isStreaming && initBootRef.current === null) {
      initBootRef.current = key;
      void runAnalysis({ symbol: meta.symbol, horizonDays, language });
    }
  }, [meta.symbol, shouldAutoRun, isStreaming, latestRun, horizonDays, language, runAnalysis, searchParams, setSearchParams]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Research desk link copied');
    } catch {
      toast.info('Copy URL from address bar');
    }
  };

  const handlePlaceProposedPaperBuy = async () => {
    if (!latestRun || latestRun.riskProposal.suggestedShares <= 0) return;
    try {
      await api.placePaperOrder({
        symbol: latestRun.symbol,
        side: 'BUY',
        quantity: latestRun.riskProposal.suggestedShares,
        rationale: `EXXA Quarter-Kelly proposal (${Math.round(
          latestRun.verdict.probabilityOutperform * 100
        )}% prob)`,
      });
      toast.success(
        `Paper BUY placed: ${latestRun.riskProposal.suggestedShares} shares of ${latestRun.symbol}`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Order blocked by risk engine');
    }
  };

  const docById = new Map((latestRun?.documents ?? []).map((d) => [d.id, d]));

  return (
    <motion.div initial="initial" animate="animate" variants={fadeRise} className="space-y-4 sm:space-y-6">
      {/* Desk Ticker Header */}
      <GlassCard solid className="max-sm:p-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
        <div className="space-y-1 min-w-0">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1 sm:flex sm:flex-wrap sm:gap-2.5">
            <SelectField
              ariaLabel={t('Switch researched ticker')}
              size="sm"
              value={meta.symbol}
              onValueChange={(next) => {
                navigate(`/desk?symbol=${encodeURIComponent(next)}&run=1`);
              }}
              options={INDIAN_TICKERS.map((t) => ({
                value: t.symbol,
                label: t.shortName,
              }))}
              className="font-mono font-bold text-[var(--accent-1)]"
            />
            <h1 className="font-display text-lg sm:text-2xl font-bold text-[var(--tx-1)] truncate min-w-0">
              {meta.companyName}
            </h1>
            <span className="col-span-2 text-xs text-[var(--tx-3)] truncate sm:col-span-1">· {meta.sector}</span>
          </div>
          <p className="text-xs text-[var(--tx-3)] truncate">
            {replayBadge
            ? t('Recorded Replay dataset · Delayed educational feed')
            : t('Yahoo Finance (unofficial, delayed) · NSE India')}
          </p>
        </div>

        <div className="no-print grid grid-cols-2 min-[375px]:grid-cols-[minmax(0,1fr)_auto] sm:flex flex-wrap items-center gap-2">
          <PillTabs
            className="col-span-2 w-full min-[375px]:col-span-1 min-[375px]:w-auto min-[375px]:justify-self-start"
            ariaLabel={t('Forecast horizon')}
            value={String(horizonDays)}
            onChange={(v) => setHorizonDays(Number(v) as 7 | 28 | 84)}
            options={[
              { value: '7', label: '1W' },
              { value: '28', label: '4W' },
              { value: '84', label: '12W' },
            ]}
          />
          <div className="col-span-full flex items-center justify-between gap-1 min-[375px]:justify-end min-[375px]:gap-2 sm:contents">
            <Button
              size="sm"
              loading={isStreaming}
              iconLeft={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void runAnalysis({ symbol: meta.symbol, horizonDays, language })}
              className="max-[374px]:px-2"
            >
              {t('Analyse')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleCopyLink}
              aria-label="Copy link"
              iconLeft={<Copy className="h-3.5 w-3.5" />}
              className="max-[374px]:px-2"
            >
              {t('Share')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => window.print()}
              aria-label="Print report"
              iconLeft={<Printer className="h-3.5 w-3.5" />}
              className="max-[374px]:px-2"
            >
              {t('Print')}
            </Button>
          </div>
        </div>
      </GlassCard>

      {/* Pipeline Rail + Core Orb Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-9 space-y-4">
          <PipelineRail activeStep={activeStep} statusLine={statusLine} />

          {runDiff && (
            <GlassCard solid padding="sm" className="border-sky-400/40">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-sky-400">Shock / Injection Comparison Diff</span>
                <span className="font-mono text-[var(--tx-1)] tabular-nums">
                  {Math.round(runDiff.probabilityBefore * 100)}% →{' '}
                  {Math.round(runDiff.probabilityAfter * 100)}% (
                  {runDiff.probabilityDelta >= 0 ? '+' : ''}
                  {(runDiff.probabilityDelta * 100).toFixed(1)} pp) · Quarantined:{' '}
                  {runDiff.quarantinedBefore} → {runDiff.quarantinedAfter}
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--tx-2)]">{runDiff.summary}</p>
            </GlassCard>
          )}
        </div>

        <div className="lg:col-span-3 flex justify-center">
          <CoreOrbSlot size="side" />
        </div>
      </div>

      {/* Live Streaming Initial State */}
      {!latestRun && (
        <GlassCard className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
              {t('Live Desk Activity')} · {meta.shortName}
            </h2>
            <span className="font-mono text-xs text-sky-400">
              {isStreaming ? statusLine : 'Standby'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-2)]/60 p-4 space-y-2">
              <div className="text-xs font-semibold text-[var(--tx-2)]">1. Filing & News Ingest</div>
              <p className="text-xs text-[var(--tx-3)]">
                Wrapping NSE/BSE filings and live news headlines inside untrusted data tags.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-2)]/60 p-4 space-y-2">
              <div className="text-xs font-semibold text-[var(--tx-2)]">2. Shield & Quant Anchor</div>
              <p className="text-xs text-[var(--tx-3)]">
                Scanning Hindi, Bengali & English text for injection triggers and computing 120-day NIFTY base rates.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-2)]/60 p-4 space-y-2">
              <div className="text-xs font-semibold text-[var(--tx-2)]">3. Debate & Citation Audit</div>
              <p className="text-xs text-[var(--tx-3)]">
                Checking every Bull/Bear quote verbatim against stored filings before scoring odds.
              </p>
            </div>
          </div>
        </GlassCard>
      )}

      {/* Verdict Card + Price Chart */}
      {latestRun && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Judge Verdict Card */}
            <GlassCard className="lg:col-span-5 flex flex-col justify-between gap-5">
              <div className="flex flex-col sm:flex-row items-center gap-5">
                <ProbabilityRing
                  probability={latestRun.verdict.probabilityOutperform}
                  direction={latestRun.verdict.direction}
                  label={`Beat NIFTY 50 (${latestRun.horizonDays}d)`}
                />
                <div className="space-y-2 text-center sm:text-left">
                  <div className="text-xs font-mono text-[var(--tx-3)] tabular-nums">
                    Confidence band: {Math.round(latestRun.verdict.confidenceBand[0] * 100)}%–
                    {Math.round(latestRun.verdict.confidenceBand[1] * 100)}% · Audit{' '}
                    {Math.round(latestRun.verdict.citationAuditRatio * 100)}%
                  </div>
                  <p className="text-sm text-[var(--tx-1)] leading-relaxed">
                    {latestRun.verdict.thesis}
                  </p>
                  {latestRun.verdict.clampNote && (
                    <p className="text-xs text-[var(--warn)]">
                      Guardrail: {latestRun.verdict.clampNote}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[var(--glass-border)] text-xs">
                <div className="space-y-2">
                  <div className="font-semibold text-[var(--bull)]">Key Drivers</div>
                  {latestRun.verdict.keyDrivers.map((d) => (
                    <div key={d.id} className="space-y-1 text-[var(--tx-2)]">
                      <span>{d.claim} </span>
                      <CitationChip
                        docId={d.docId}
                        quote={d.quote}
                        doc={docById.get(d.docId)}
                      />
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <div className="font-semibold text-[var(--bear)]">Key Risks</div>
                  {latestRun.verdict.keyRisks.map((r) => (
                    <div key={r.id} className="space-y-1 text-[var(--tx-2)]">
                      <span>{r.claim} </span>
                      <CitationChip
                        docId={r.docId}
                        quote={r.quote}
                        doc={docById.get(r.docId)}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--glass-border)] text-[11px] text-[var(--tx-3)]">
                What would change EXXA&apos;s mind:{' '}
                {latestRun.verdict.whatWouldChangeMind.join(' · ')}
              </div>
            </GlassCard>

            {/* Price Candlestick Chart */}
            <GlassCard className="lg:col-span-7 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
                  {t('Price Action & Evidence Markers')}
                </h2>
                <PillTabs
                  ariaLabel="Chart range"
                  value={range}
                  onChange={(v) => setRange(v as typeof range)}
                  options={[
                    { value: '1mo', label: '1M' },
                    { value: '3mo', label: '3M' },
                    { value: '6mo', label: '6M' },
                    { value: '1y', label: '1Y' },
                  ]}
                />
              </div>

              <PriceChart
                symbol={meta.symbol}
                bars={bars}
                markerDates={latestRun.documents.map((d) => ({
                  date: d.publishedAt.slice(0, 10),
                  docId: d.id,
                  title: d.title,
                }))}
                onSelectMarker={(docId) => {
                  setHighlightedDocId(docId);
                  setActiveTab('evidence');
                }}
              />
            </GlassCard>
          </div>

          {/* Research Tabs */}
          <div className="space-y-4">
            <PillTabs
              ariaLabel="Desk analysis views"
              value={activeTab}
              onChange={(v) => setActiveTab(v as typeof activeTab)}
              options={[
                { value: 'debate', label: 'Debate Arena' },
                {
                  value: 'evidence',
                  label: 'Evidence & Audit',
                  badge: `${latestRun.verdict.acceptedClaims.length}/${
                    latestRun.verdict.acceptedClaims.length +
                    latestRun.verdict.removedClaims.length
                  }`,
                },
                {
                  value: 'shield',
                  label: 'Shield',
                  badge: latestRun.shieldResults.filter((s) => s.action !== 'use').length,
                },
                { value: 'risk', label: 'Quant & Risk' },
                { value: 'explain', label: 'Explain' },
              ]}
            />

            {activeTab === 'debate' && (
              <div className="space-y-5">
                <GlassCard className="flex flex-col md:flex-row items-center justify-between gap-6">
                  <div className="space-y-1 max-w-md">
                    <h3 className="font-display text-base font-semibold text-[var(--tx-1)]">
                      Judge Balance & Agent Disagreement
                    </h3>
                    <p className="text-xs text-[var(--tx-2)]">
                      Disagreement score:{' '}
                      <span className="font-mono font-semibold text-sky-400">
                        {(latestRun.verdict.disagreementScore * 100).toFixed(0)}%
                      </span>{' '}
                      · Quant base rate:{' '}
                      <span className="font-mono font-semibold text-[var(--tx-1)]">
                        {Math.round(latestRun.quantStats.baseRateProbability * 100)}%
                      </span>
                    </p>
                  </div>
                  <BalanceScale
                    bullWeight={latestRun.verdict.bullWeight}
                    bearWeight={latestRun.verdict.bearWeight}
                  />
                </GlassCard>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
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
                        : 'text-sky-400';

                    return (
                      <GlassCard key={agent} className="space-y-4">
                        <div className={`font-display text-base font-semibold ${accent}`}>
                          {heading}
                        </div>
                        {turns.map((turn) => (
                          <div
                            key={`${agent}-${turn.round}`}
                            className="space-y-2.5 border-t border-[var(--glass-border)] pt-3"
                          >
                            <div className="font-mono text-[11px] text-[var(--tx-3)]">
                              Round {turn.round}
                            </div>
                            <p className="text-xs font-medium text-[var(--tx-1)]">{turn.thesis}</p>
                            {turn.points.map((pt, i) => (
                              <div
                                key={i}
                                className="rounded-xl bg-[var(--bg-2)]/50 p-3 text-xs text-[var(--tx-2)] space-y-1.5"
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
              </div>
            )}

            {activeTab === 'evidence' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-4">
                  {latestRun.documents.map((doc) => {
                    const isHighlighted = highlightedDocId === doc.id;
                    return (
                      <GlassCard
                        key={doc.id}
                        className={isHighlighted ? 'ring-2 ring-sky-400' : ''}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <span className="font-mono text-xs font-bold text-sky-400">
                            {doc.id} · {doc.publisher}
                          </span>
                          <TrustBadge tier={doc.trustTier} />
                        </div>
                        <h3 className="font-display text-sm font-semibold text-[var(--tx-1)]">
                          {doc.title}
                        </h3>
                        <p className="mt-2 text-xs text-[var(--tx-2)] leading-relaxed">
                          {doc.body}
                        </p>
                        {doc.demo && (
                          <div className="mt-2 text-[11px] text-[var(--tx-3)]">
                            demo: true · {doc.sourceType}
                          </div>
                        )}
                      </GlassCard>
                    );
                  })}
                </div>

                {/* Citation Audit Panel */}
                <GlassCard className="lg:col-span-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-semibold text-[var(--tx-1)]">
                      Server Citation Audit
                    </h3>
                    <span className="font-mono text-sm font-bold text-sky-400 tabular-nums">
                      {Math.round(latestRun.verdict.citationAuditRatio * 100)}% verified
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[var(--bull)]">
                      Accepted Verbatim Claims ({latestRun.verdict.acceptedClaims.length})
                    </div>
                    {latestRun.verdict.acceptedClaims.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl border border-emerald-400/20 bg-emerald-500/8 p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] text-[var(--bull)]">
                            {c.docId} · offset {c.startOffset}..{c.endOffset}
                          </span>
                          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--bull)]" aria-hidden="true" />
                        </div>
                        <div className="text-[var(--tx-1)]">{c.claim}</div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[var(--glass-border)]">
                    <div className="text-xs font-semibold text-[var(--warn)]">
                      Unverified / Removed ({latestRun.verdict.removedClaims.length})
                    </div>
                    {latestRun.verdict.removedClaims.length === 0 ? (
                      <p className="text-xs text-[var(--tx-3)]">Zero fabricated quotes detected.</p>
                    ) : (
                      latestRun.verdict.removedClaims.map((r) => (
                        <div
                          key={r.id}
                          className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] text-[var(--warn)]">
                              Removed: {r.reason}
                            </span>
                            <FileWarning className="h-3.5 w-3.5 text-[var(--warn)]" aria-hidden="true" />
                          </div>
                          <div className="text-[var(--tx-2)]">{r.claim}</div>
                        </div>
                      ))
                    )}
                  </div>
                </GlassCard>
              </div>
            )}

            {activeTab === 'shield' && (
              <div className="space-y-4">
                {latestRun.shieldResults.map((item) => (
                  <GlassCard key={item.itemId} className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-sky-400">
                          {item.itemId}
                        </span>
                        <span className="text-sm font-semibold text-[var(--tx-1)]">
                          {item.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <ShieldVerdictTag verdict={item.verdict} />
                        <span className="font-mono text-xs text-[var(--tx-2)] tabular-nums">
                          Risk {item.riskScore}/100
                        </span>
                      </div>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-2)]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${item.riskScore}%`,
                          backgroundColor:
                            item.riskScore >= 70
                              ? 'var(--bear)'
                              : item.riskScore >= 40
                              ? 'var(--warn)'
                              : 'var(--bull)',
                        }}
                      />
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--tx-2)]">
                      {item.signals.map((sig, i) => (
                        <span key={i}>• {sig}</span>
                      ))}
                    </div>

                    {item.injectionText && (
                      <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-3 text-xs">
                        <div className="flex items-center gap-1.5 font-semibold text-[var(--bear)]">
                          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                          <span>Hostile Instruction Quarantined (Ignored by Reasoning Agents)</span>
                        </div>
                        <code className="mt-1.5 block font-mono text-[11px] text-[var(--tx-1)] break-all">
                          {item.injectionText}
                        </code>
                      </div>
                    )}

                    {item.verificationSteps.length > 0 && (
                      <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs space-y-1">
                        <div className="flex items-center gap-1.5 font-semibold text-[var(--warn)]">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Verification Workbench Results</span>
                        </div>
                        {item.verificationSteps.map((step, i) => (
                          <div key={i} className="text-[var(--tx-2)]">
                            ✓ {step}
                          </div>
                        ))}
                      </div>
                    )}
                  </GlassCard>
                ))}
              </div>
            )}

            {activeTab === 'risk' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <GlassCard className="lg:col-span-7 space-y-4">
                  <h3 className="font-display text-base font-semibold text-[var(--tx-1)]">
                    Quantitative Price Statistics (Server-Computed)
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    {[
                      { k: '1W Return', v: `${(latestRun.quantStats.return1w * 100).toFixed(2)}%` },
                      { k: '4W Return', v: `${(latestRun.quantStats.return4w * 100).toFixed(2)}%` },
                      { k: '12W Return', v: `${(latestRun.quantStats.return12w * 100).toFixed(2)}%` },
                      { k: 'Rel. Strength', v: `${(latestRun.quantStats.relativeStrength4w * 100).toFixed(2)}%` },
                      { k: 'Ann. Volatility', v: `${(latestRun.quantStats.annualizedVol * 100).toFixed(1)}%` },
                      { k: 'Max Drawdown', v: `${(latestRun.quantStats.maxDrawdown * 100).toFixed(1)}%` },
                      { k: 'Adjusted Beta', v: latestRun.quantStats.adjustedBeta.toFixed(2) },
                      { k: '1D 95% VaR', v: `${(latestRun.quantStats.var95Daily * 100).toFixed(2)}%` },
                    ].map((stat) => (
                      <div
                        key={stat.k}
                        className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-2)]/50 p-3"
                      >
                        <div className="text-[var(--tx-3)]">{stat.k}</div>
                        <div className="mt-1 font-mono text-sm font-bold text-[var(--tx-1)] tabular-nums">
                          {stat.v}
                        </div>
                      </div>
                    ))}
                  </div>
                </GlassCard>

                <GlassCard className="lg:col-span-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <h3 className="font-display text-base font-semibold text-[var(--tx-1)]">
                      Paper Portfolio Proposal
                    </h3>
                    <div className="font-mono text-2xl font-bold text-sky-400 tabular-nums">
                      ₹{latestRun.riskProposal.suggestedAmountInr.toLocaleString('en-IN')}{' '}
                      <span className="text-xs font-normal text-[var(--tx-2)]">
                        ({latestRun.riskProposal.suggestedShares} shares ·{' '}
                        {(latestRun.riskProposal.suggestedWeight * 100).toFixed(1)}% weight)
                      </span>
                    </div>
                    <p className="text-xs text-[var(--tx-2)] leading-relaxed">
                      {latestRun.riskProposal.rationale}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      size="sm"
                      disabled={latestRun.riskProposal.blocked || latestRun.riskProposal.suggestedShares <= 0}
                      onClick={handlePlaceProposedPaperBuy}
                      iconLeft={<TrendingUp className="h-4 w-4" />}
                    >
                      Execute Paper Trade
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => navigate('/portfolio')}
                    >
                      Open Portfolio
                    </Button>
                  </div>
                </GlassCard>
              </div>
            )}

            {activeTab === 'explain' && (
              <GlassCard className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-[var(--tx-1)]">
                    Plain-Language Summary ({latestRun.explanation.language.toUpperCase()})
                  </h3>
                  <Button size="sm" variant="secondary" onClick={() => navigate('/explain')}>
                    Open Full Voice & 6-Language Explainer
                  </Button>
                </div>
                <p className="text-base font-medium text-[var(--tx-1)]">
                  {latestRun.explanation.oneSentence}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-[var(--tx-2)]">
                  <div className="rounded-xl bg-[var(--bg-2)]/50 p-4 space-y-1">
                    <div className="text-xs font-semibold text-sky-400">What is happening</div>
                    <p>{latestRun.explanation.whatsHappening}</p>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-2)]/50 p-4 space-y-1">
                    <div className="text-xs font-semibold text-sky-400">Everyday Analogy</div>
                    <p>{latestRun.explanation.analogy}</p>
                  </div>
                </div>
                <p className="text-xs text-[var(--tx-3)] flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[var(--bull)] shrink-0" aria-hidden="true" />
                  <span>{latestRun.explanation.disclosure}</span>
                </p>
              </GlassCard>
            )}
          </div>
        </>
      )}
    </motion.div>
  );
}
