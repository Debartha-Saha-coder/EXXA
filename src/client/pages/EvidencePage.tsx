import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, FileWarning, RefreshCw } from 'lucide-react';
import { useAppStore } from '../lib/appStore';
import { useI18n } from '../lib/i18n';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { TrustBadge } from '../components/ui/TrustBadge';
import { fadeRise } from '../motion/presets';

export function EvidencePage() {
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

  return (
    <motion.div initial="initial" animate="animate" variants={fadeRise} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="font-mono text-xs text-[var(--accent-1)]">SERVER VERBATIM AUDIT</div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tx-1)]">
            {t('Evidence Ledger & Citation Proof')}
          </h1>
          <p className="text-sm text-[var(--tx-2)]">
            Every reasoning claim is checked character-by-character against stored filings before appearing in the verdict.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            loading={isStreaming}
            iconLeft={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() =>
              void runAnalysis({ symbol: latestRun?.symbol ?? activeSymbol, horizonDays, language })
            }
          >
            Refresh Audit
          </Button>
          <Button
            size="sm"
            variant="secondary"
            iconRight={<ArrowRight className="h-3.5 w-3.5" />}
            onClick={() => navigate('/desk')}
          >
            Open Full Desk
          </Button>
        </div>
      </div>

      {!latestRun ? (
        <GlassCard>
          <p className="text-sm text-[var(--tx-2)]">Auditing documents and verifying quotes...</p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            {latestRun.documents.map((doc) => (
              <GlassCard key={doc.id}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-xs font-bold text-[var(--accent-1)]">
                    {doc.id} · {doc.publisher}
                  </span>
                  <TrustBadge tier={doc.trustTier} />
                </div>
                <h2 className="font-display text-sm font-semibold text-[var(--tx-1)]">
                  {doc.title}
                </h2>
                <p className="mt-2 text-xs text-[var(--tx-2)] leading-relaxed">{doc.body}</p>
                <div className="mt-2 text-[11px] font-mono text-[var(--tx-3)]">
                  {doc.sourceType} · {doc.publishedAt.slice(0, 10)}
                </div>
              </GlassCard>
            ))}
          </div>

          <GlassCard className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
                Verification Verdict
              </h2>
              <span className="font-mono text-sm font-bold text-[var(--accent-1)] tabular-nums">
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

            <div className="space-y-2 pt-2 border-t border-[var(--line)]">
              <div className="text-xs font-semibold text-[var(--warn)]">
                Removed Unverified ({latestRun.verdict.removedClaims.length})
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
    </motion.div>
  );
}
