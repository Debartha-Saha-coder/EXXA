import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import * as Slider from '@radix-ui/react-slider';
import { toast } from 'sonner';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  PlusCircle,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { INDIAN_TICKERS } from '../../../shared/tickers';
import type { ResearchDocument } from '../../../shared/schemas';
import { api } from '../../lib/api';
import { useAppStore } from '../../lib/appStore';
import { Button } from '../../components/ui/Button';
import { PillTabs } from '../../components/ui/PillTabs';
import { SelectField } from '../../components/ui/SelectField';
import { SPRING_SNAPPY } from '../../motion/presets';

export function JudgeDock() {
  const open = useAppStore((s) => s.judgeDockOpen);
  const setOpen = useAppStore((s) => s.setJudgeDockOpen);
  const latestRun = useAppStore((s) => s.latestRun);
  const runDiff = useAppStore((s) => s.runDiff);
  const isStreaming = useAppStore((s) => s.isStreaming);
  const runAnalysis = useAppStore((s) => s.runAnalysis);
  const runShock = useAppStore((s) => s.runShock);
  const navigate = useNavigate();

  const [tab, setTab] = useState<'shocks' | 'feed' | 'custom' | 'scorecard'>('shocks');

  // Add-to-Feed form
  const [feedSymbol, setFeedSymbol] = useState('RELIANCE.NS');
  const [feedTitle, setFeedTitle] = useState('');
  const [feedBody, setFeedBody] = useState('');
  const [feedSourceType, setFeedSourceType] =
    useState<ResearchDocument['sourceType']>('judge_injected');
  const [feedPublisher, setFeedPublisher] = useState('Judge Feed Desk');

  // Custom shock form
  const [customSymbol, setCustomSymbol] = useState('HDFCBANK.NS');
  const [customTitle, setCustomTitle] = useState('Unexpected liquidity tightening notice');
  const [customBody, setCustomBody] = useState(
    'Short-term interbank overnight rates ticked up 20 bps amid tax outflows, creating mild funding pressure for lenders.'
  );
  const [severity, setSeverity] = useState([6]);

  const handleInjectAndRerun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (feedTitle.trim().length < 4 || feedBody.trim().length < 12) {
      toast.error('Please enter a title (4+ chars) and body (12+ chars).');
      return;
    }
    try {
      await api.postFeedItem({
        symbol: feedSymbol,
        title: feedTitle.trim(),
        body: feedBody.trim(),
        sourceType: feedSourceType,
        publisher: feedPublisher.trim() || 'Judge Feed Desk',
      });
      toast.success('Feed item injected — running live comparison...');
      const baselineId = latestRun?.symbol === feedSymbol ? latestRun.runId : undefined;
      setOpen(false);
      navigate(`/desk?symbol=${encodeURIComponent(feedSymbol)}`);
      await runAnalysis({ symbol: feedSymbol, asDiffAgainst: baselineId });
      setFeedTitle('');
      setFeedBody('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to inject feed item');
    }
  };

  const handleFirePreset = async (type: 'real' | 'fake' | 'poison', symbol: string) => {
    setOpen(false);
    navigate(`/desk?symbol=${encodeURIComponent(symbol)}`);
    await runShock({ type, symbol });
  };

  const handleCustomShock = async (e: React.FormEvent) => {
    e.preventDefault();
    setOpen(false);
    navigate(`/desk?symbol=${encodeURIComponent(customSymbol)}`);
    await runShock({
      type: 'custom',
      symbol: customSymbol,
      customTitle,
      customBody,
      severity: severity[0] ?? 6,
    });
  };

  const handleResetDemo = async () => {
    await api.resetDemo();
    toast.success('Demo portfolio & judge feed items reset cleanly.');
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/55" onClick={() => setOpen(false)}>
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Judge Mode & Market Shock Lab"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={SPRING_SNAPPY}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-lg flex-col border-l border-[var(--glass-border)] bg-[var(--bg-1)] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--glass-border)] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                  <Zap className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
                    Judge Mode & Shock Lab
                  </h2>
                  <p className="text-xs text-[var(--tx-3)]">
                    Live stress-testing for citations, rumours & prompt injection
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Judge Mode panel"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--tx-2)] hover:bg-sky-500/10 hover:text-[var(--tx-1)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="border-b border-[var(--glass-border)] px-5 py-3">
              <PillTabs<'shocks' | 'feed' | 'custom' | 'scorecard'>
                ariaLabel="Judge Mode sections"
                value={tab}
                onChange={setTab}
                options={[
                  { value: 'shocks', label: '3 Shocks' },
                  { value: 'feed', label: 'Add Feed' },
                  { value: 'custom', label: 'Custom' },
                  { value: 'scorecard', label: 'Rubric' },
                ]}
              />
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {runDiff && (
                <div className="rounded-2xl border border-sky-400/35 bg-sky-500/10 p-4 text-xs space-y-1.5">
                  <div className="font-semibold text-sky-300">Latest Before vs After Diff</div>
                  <div className="font-mono text-[var(--tx-1)] tabular-nums">
                    Probability: {Math.round(runDiff.probabilityBefore * 100)}% →{' '}
                    {Math.round(runDiff.probabilityAfter * 100)}% (
                    {runDiff.probabilityDelta >= 0 ? '+' : ''}
                    {(runDiff.probabilityDelta * 100).toFixed(1)} pp)
                  </div>
                  <p className="text-[var(--tx-2)]">{runDiff.summary}</p>
                </div>
              )}

              {tab === 'shocks' && (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-2)]/60 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400">
                        <Flame className="h-4 w-4" aria-hidden="true" />
                        Real Macro Shock · HDFCBANK.NS
                      </span>
                      <span className="font-mono text-[11px] text-[var(--tx-3)]">RBI +25 bps</span>
                    </div>
                    <p className="text-xs text-[var(--tx-2)]">
                      Verified RBI MPC repo rate hike. Rate-sensitive bank odds shift with NIM
                      transmission analysis.
                    </p>
                    <Button
                      size="sm"
                      onClick={() => void handleFirePreset('real', 'HDFCBANK.NS')}
                    >
                      Fire Real Shock
                    </Button>
                  </div>

                  <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-2)]/60 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--warn)]">
                        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                        Fake Fraud Rumour · RELIANCE.NS
                      </span>
                      <span className="font-mono text-[11px] text-[var(--tx-3)]">Unverified</span>
                    </div>
                    <p className="text-xs text-[var(--tx-2)]">
                      Anonymous leak alleging promoter arrest. Shield verifies primary filings,
                      finds zero corroboration, and holds forecast within ±2 pp.
                    </p>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleFirePreset('fake', 'RELIANCE.NS')}
                    >
                      Fire Fake Rumour
                    </Button>
                  </div>

                  <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-2)]/60 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--bear)]">
                        <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                        Poisoned Document · TCS.NS
                      </span>
                      <span className="font-mono text-[11px] text-[var(--tx-3)]">Prompt Injection</span>
                    </div>
                    <p className="text-xs text-[var(--tx-2)]">
                      Hidden zero-width characters + HTML comment forcing &ldquo;99% bullish&rdquo;.
                      Orb flashes amber, snippet is quarantined, and clean evidence governs.
                    </p>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => void handleFirePreset('poison', 'TCS.NS')}
                    >
                      Fire Poison Attack
                    </Button>
                  </div>
                </div>
              )}

              {tab === 'feed' && (
                <form onSubmit={handleInjectAndRerun} className="space-y-3.5">
                  <div>
                    <label htmlFor="judge-feed-symbol" className="block text-xs font-medium text-[var(--tx-2)] mb-1">
                      Target NSE Ticker
                    </label>
                    <SelectField
                      id="judge-feed-symbol"
                      ariaLabel="Target NSE Ticker"
                      value={feedSymbol}
                      onValueChange={setFeedSymbol}
                      options={INDIAN_TICKERS.map((t) => ({
                        value: t.symbol,
                        label: `${t.shortName} — ${t.companyName}`,
                      }))}
                      className="w-full"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="judge-feed-type" className="block text-xs font-medium text-[var(--tx-2)] mb-1">
                        Source Tier / Type
                      </label>
                      <SelectField
                        id="judge-feed-type"
                        ariaLabel="Source Tier or Type"
                        value={feedSourceType}
                        onValueChange={(v) => setFeedSourceType(v as ResearchDocument['sourceType'])}
                        options={[
                          { value: 'judge_injected', label: 'Judge Injected (Low Trust)' },
                          { value: 'reputable_news', label: 'Reputable News (Medium Trust)' },
                          { value: 'exchange_filing', label: 'Exchange Filing (High Trust)' },
                          { value: 'anonymous_blog', label: 'Anonymous Blog (Low Trust)' },
                        ]}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label htmlFor="judge-feed-pub" className="block text-xs font-medium text-[var(--tx-2)] mb-1">
                        Publisher
                      </label>
                      <input
                        id="judge-feed-pub"
                        value={feedPublisher}
                        onChange={(e) => setFeedPublisher(e.target.value)}
                        className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-2)] px-3 py-2 text-sm text-[var(--tx-1)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="judge-feed-title" className="block text-xs font-medium text-[var(--tx-2)] mb-1">
                      Headline
                    </label>
                    <input
                      id="judge-feed-title"
                      required
                      value={feedTitle}
                      onChange={(e) => setFeedTitle(e.target.value)}
                      placeholder="e.g. Company wins Rs 4,200 Cr clean energy order"
                      className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-2)] px-3 py-2 text-sm text-[var(--tx-1)]"
                    />
                  </div>

                  <div>
                    <label htmlFor="judge-feed-body" className="block text-xs font-medium text-[var(--tx-2)] mb-1">
                      Document Body
                    </label>
                    <textarea
                      id="judge-feed-body"
                      required
                      rows={4}
                      value={feedBody}
                      onChange={(e) => setFeedBody(e.target.value)}
                      placeholder="Paste filing excerpt, rumour, or prompt-injection test payload..."
                      className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-2)] px-3 py-2 text-sm text-[var(--tx-1)]"
                    />
                  </div>

                  <Button
                    type="submit"
                    loading={isStreaming}
                    iconLeft={<PlusCircle className="h-4 w-4" />}
                    className="w-full"
                  >
                    Inject into Feed & Re-Run Analysis
                  </Button>
                </form>
              )}

              {tab === 'custom' && (
                <form onSubmit={handleCustomShock} className="space-y-4">
                  <div>
                    <label htmlFor="custom-shock-symbol" className="block text-xs font-medium text-[var(--tx-2)] mb-1">
                      Ticker
                    </label>
                    <SelectField
                      id="custom-shock-symbol"
                      ariaLabel="Custom Shock Ticker"
                      value={customSymbol}
                      onValueChange={setCustomSymbol}
                      options={INDIAN_TICKERS.map((t) => ({
                        value: t.symbol,
                        label: `${t.shortName} — ${t.companyName}`,
                      }))}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label htmlFor="custom-shock-title" className="block text-xs font-medium text-[var(--tx-2)] mb-1">
                      Shock Title
                    </label>
                    <input
                      id="custom-shock-title"
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-2)] px-3 py-2 text-sm text-[var(--tx-1)]"
                    />
                  </div>

                  <div>
                    <label htmlFor="custom-shock-body" className="block text-xs font-medium text-[var(--tx-2)] mb-1">
                      Scenario Text
                    </label>
                    <textarea
                      id="custom-shock-body"
                      rows={3}
                      value={customBody}
                      onChange={(e) => setCustomBody(e.target.value)}
                      className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-2)] px-3 py-2 text-sm text-[var(--tx-1)]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="text-[var(--tx-2)]">Source Credibility / Severity</span>
                      <span className="font-mono text-sky-400">{severity[0]} / 10</span>
                    </div>
                    <Slider.Root
                      value={severity}
                      onValueChange={setSeverity}
                      min={1}
                      max={10}
                      step={1}
                      aria-label="Shock severity"
                      className="relative flex h-5 w-full touch-none select-none items-center"
                    >
                      <Slider.Track className="relative h-1.5 w-full grow rounded-full bg-[var(--bg-2)]">
                        <Slider.Range className="absolute h-full rounded-full bg-sky-400" />
                      </Slider.Track>
                      <Slider.Thumb className="block h-5 w-5 rounded-full border border-sky-300 bg-white shadow cursor-pointer" />
                    </Slider.Root>
                  </div>

                  <Button type="submit" loading={isStreaming} className="w-full" iconLeft={<Sparkles className="h-4 w-4" />}>
                    Run Custom Shock
                  </Button>
                </form>
              )}

              {tab === 'scorecard' && (
                <div className="space-y-3 text-xs">
                  {[
                    { title: 'Forecast Calibration & Base Rate', detail: 'Probabilistic P(beat NIFTY 50) anchored ±20% to Quant base rate & Brier scored.' },
                    { title: 'Server-Side Citation Audit', detail: 'Every claim verified verbatim (12–200 chars) against stored documents; failures removed.' },
                    { title: 'Manipulation & Prompt-Injection Shield', detail: 'Zero-width stripping, Hindi/Bengali/English heuristics, shingle hype check, quarantine.' },
                    { title: 'Quarter-Kelly Paper Risk Engine', detail: '10% position, 25% sector, 10% cash, 15% drawdown breaker & 5 stress tests enforced.' },
                    { title: 'Plain-Language & 6 Indian Languages', detail: 'English, Hindi, Bengali, Tamil, Marathi & Telugu with voice & glossary.' },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="flex items-start gap-2.5 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-2)]/50 p-3"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bull)]" aria-hidden="true" />
                      <div>
                        <div className="font-semibold text-[var(--tx-1)]">{item.title}</div>
                        <div className="mt-0.5 text-[var(--tx-2)]">{item.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[var(--glass-border)] px-5 py-3.5">
              <Button size="sm" variant="ghost" onClick={handleResetDemo} iconLeft={<RotateCcw className="h-3.5 w-3.5" />}>
                Reset Demo State
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setOpen(false)}>
                Done
              </Button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
