import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import * as Accordion from '@radix-ui/react-accordion';
import { ChevronDown, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { GlassCard } from '../components/ui/GlassCard';
import { fadeRise } from '../motion/presets';

const FAQS = [
  {
    q: 'Does EXXA give financial advice or execute real trades?',
    a: 'No. EXXA is strictly an educational research desk and paper-trading simulator. It never connects to any real broker API, wallet, or payment rail, and filters out directive buy/sell phrasing.',
  },
  {
    q: 'How does EXXA prevent AI hallucinations?',
    a: 'Every factual claim must reference a document ID (D1, D2…) and carry a verbatim 12–200 character quote. The server normalizes and checks every quote against the stored text and deletes any failure into the Citation Audit log.',
  },
  {
    q: 'How does EXXA stop prompt injection and fake news?',
    a: 'Before any LLM runs, deterministic heuristics strip zero-width characters, flag English/Hindi/Bengali override phrases, detect coordinated shingle spam, and quarantine unverified serious allegations until primary filings corroborate them.',
  },
  {
    q: 'How are forecast probabilities calibrated?',
    a: 'Quant computes a statistical base rate from historical NSE/NIFTY returns. Judge probabilities are anchored within ±20% of that base rate and capped by how many distinct medium/high-trust publishers agree.',
  },
];

export function AboutPage() {
  const t = useI18n();
  const [sources, setSources] = useState<
    Array<{ name: string; purpose: string; keyRequired: boolean }>
  >([]);

  useEffect(() => {
    void api.getSources().then((res) => setSources(res.data.sources));
  }, []);

  const [activeStep, setActiveStep] = useState(0);

  const thinkingSteps = [
    {
      step: '01',
      title: 'Ingest Untrusted Feeds',
      desc: 'Collects NSE/BSE filings, Yahoo Finance quotes, and news inside strict untrusted data tags.',
      badge: 'D1 · BSE Filing',
    },
    {
      step: '02',
      title: 'Deterministic Shield Pre-Pass',
      desc: 'Strips zero-width tricks, flags Hindi/Bengali/English prompt injections, and quarantines rumours.',
      badge: '0 injections leaked',
    },
    {
      step: '03',
      title: 'Bull, Bear & Quant Debate',
      desc: 'Three agents argue across two rounds while Quant anchors odds within ±20% of the empirical base rate.',
      badge: '2-round debate',
    },
    {
      step: '04',
      title: 'Verbatim Citation Audit',
      desc: 'Server verifies every 12–200 char quote against stored documents and removes anything unverified.',
      badge: 'Verified',
    },
  ];

  const agents = [
    { name: 'Researcher', role: 'Feed Ingestion', note: 'Collects market tape, filings, and RSS sources inside untrusted tags.' },
    { name: 'Shield', role: 'Manipulation Guard', note: 'Detects zero-width tricks, multi-script injections & shingle hype.' },
    { name: 'Quant-Skeptic', role: 'Statistical Anchor', note: 'Computes 120d volatility, VaR, drawdown & base-rate outperformance odds.' },
    { name: 'Bull Analyst', role: 'Upside Case', note: 'Constructs filing-cited upside theses with 12–200 char verbatim quotes.' },
    { name: 'Bear Analyst', role: 'Downside Case', note: 'Stress-tests valuation, margin pressure & macro risks with citations.' },
    { name: 'Judge', role: 'Calibrated Verdict', note: 'Balances both sides ±20% around Quant base rate and audits every quote.' },
  ];

  return (
    <motion.div initial="initial" animate="animate" variants={fadeRise} className="max-w-5xl mx-auto space-y-6">
      <div className="space-y-1">
        <div className="font-mono text-xs text-[var(--accent-1)]">METHODOLOGY & TRANSPARENCY</div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tx-1)]">
          {t('How EXXA Thinks · Architecture & Disclosure')}
        </h1>
        <p className="text-sm text-[var(--tx-2)]">
          Autonomous AI research desk for Indian markets · Built for promptwaves by jsmyn.labs · Made by Souhardya
        </p>
      </div>

      {/* How EXXA Thinks (Moved off Home to Keep Home Focused) */}
      <GlassCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[var(--tx-1)]">
            {t('How EXXA turns noise into verified signal')}
          </h2>
          <span className="font-mono text-xs text-[var(--accent-1)]">4 Safeguard Gates</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch" data-card-row="true">
          {thinkingSteps.map((s, idx) => {
            const active = idx === activeStep;
            return (
              <button
                key={s.step}
                type="button"
                data-card="true"
                onClick={() => setActiveStep(idx)}
                className={`rounded-2xl border p-4 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                  active
                    ? 'border-[var(--accent-1)]/60 bg-[var(--surface-3)]'
                    : 'border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--line-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--accent-1)]">{s.step}</span>
                  <span className="font-mono text-[11px] text-[var(--tx-3)]">{s.badge}</span>
                </div>
                <div className="font-display text-sm font-semibold text-[var(--tx-1)]">{s.title}</div>
                <p className="text-xs text-[var(--tx-2)] leading-relaxed">{s.desc}</p>
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* Meet the 6 Agents */}
      <section aria-label="Meet the 6 agents" className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-[var(--tx-1)]">
          {t('Meet the 6 EXXA Agents')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch" data-card-row="true">
          {agents.map((a) => (
            <GlassCard key={a.name} padding="sm" className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-semibold text-[var(--tx-1)]">{a.name}</span>
                <span className="font-mono text-[11px] text-[var(--accent-1)]">{a.role}</span>
              </div>
              <p className="text-xs text-[var(--tx-2)] leading-relaxed">{a.note}</p>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Clean Architecture SVG */}
      <GlassCard className="space-y-3">
        <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
          {t('Verification-First Architecture')}
        </h2>
        <svg viewBox="0 0 760 120" className="w-full h-auto" role="img" aria-label="EXXA verification pipeline diagram">
          {[
            { x: 10, title: '1. Feeds & Market', sub: 'Yahoo · RSS · Filings' },
            { x: 162, title: '2. Shield Guard', sub: 'Zero-width · Shingles' },
            { x: 314, title: '3. Parallel Agents', sub: 'Bull · Bear · Quant' },
            { x: 466, title: '4. Server Audit', sub: 'Verbatim · Prob Cap' },
            { x: 618, title: '5. Paper Risk', sub: 'Quarter-Kelly · VaR' },
          ].map((box, idx) => (
            <g key={box.title}>
              <rect
                x={box.x}
                y="18"
                width="132"
                height="76"
                rx="14"
                fill="var(--surface-2)"
                stroke="var(--line-strong)"
              />
              <text x={box.x + 66} y="50" textAnchor="middle" fill="var(--tx-1)" fontSize="11" fontWeight="600">
                {box.title}
              </text>
              <text x={box.x + 66} y="70" textAnchor="middle" fill="var(--accent-1)" fontSize="9.5">
                {box.sub}
              </text>
              {idx < 4 && (
                <line
                  x1={box.x + 134}
                  y1="56"
                  x2={box.x + 160}
                  y2="56"
                  stroke="var(--accent-1)"
                  strokeWidth="1.5"
                />
              )}
            </g>
          ))}
        </svg>
      </GlassCard>

      {/* Data Sources & AI Disclosure */}
      <GlassCard className="space-y-3">
        <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
          {t('Data Sources & Model Transparency')}
        </h2>
        <div className="divide-y divide-[var(--glass-border)] text-xs">
          {sources.map((s) => (
            <div key={s.name} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
              <div>
                <div className="font-semibold text-[var(--tx-1)]">{s.name}</div>
                <div className="text-[var(--tx-2)]">{s.purpose}</div>
              </div>
              <span className="font-mono text-[11px] text-sky-400 shrink-0">
                {s.keyRequired ? 'Server API Key' : 'Keyless / Local Replay'}
              </span>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* FAQ Accordion */}
      <GlassCard className="space-y-3">
        <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
          {t('Methodology & Guardrails FAQ')}
        </h2>
        <Accordion.Root type="single" collapsible className="divide-y divide-[var(--glass-border)]">
          {FAQS.map((item, i) => (
            <Accordion.Item key={i} value={`item-${i}`} className="py-2">
              <Accordion.Header>
                <Accordion.Trigger className="group flex w-full items-center justify-between py-2 text-left text-sm font-medium text-[var(--tx-1)] cursor-pointer">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 text-[var(--tx-3)] transition-transform group-data-[state=open]:rotate-180" />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="pb-2 text-xs text-[var(--tx-2)] leading-relaxed">
                {item.a}
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </GlassCard>

      <GlassCard solid className="flex items-start gap-3 text-xs text-[var(--tx-2)]">
        <ShieldCheck className="h-5 w-5 text-[var(--bull)] shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          Risk Disclosure: All market prices, news feeds, probabilistic estimates, Brier backtests, and ₹10,00,000 paper allocations are provided solely for educational research and hackathon evaluation. Made by Souhardya.
        </p>
      </GlassCard>
    </motion.div>
  );
}
