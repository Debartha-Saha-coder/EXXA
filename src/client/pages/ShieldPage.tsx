import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, ShieldAlert, ShieldCheck, Zap } from 'lucide-react';
import type { ResearchDocument } from '../../shared/schemas';
import { scanTextForInjection } from '../../server/guards/injectionHeuristics';
import { api } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { useAppStore } from '../lib/appStore';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { PillTabs } from '../components/ui/PillTabs';
import { ShieldVerdictTag, TrustBadge } from '../components/ui/TrustBadge';
import { fadeRise } from '../motion/presets';

export function ShieldPage() {
  const t = useI18n();
  const setJudgeDockOpen = useAppStore((s) => s.setJudgeDockOpen);
  const [items, setItems] = useState<ResearchDocument[]>([]);
  const [filter, setFilter] = useState<'all' | 'trusted' | 'flagged'>('all');
  const [loading, setLoading] = useState(true);

  const loadFeed = () => {
    setLoading(true);
    void api
      .getFeed()
      .then((res) => setItems(res.data.items))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadFeed();
  }, []);

  const inspected = items.map((doc) => {
    const scan = scanTextForInjection(doc.body);
    const isRumour = /fraud|arrest|detained|guaranteed\s+\d+%|share\s+immediately/i.test(doc.body);
    const verdict = scan.quarantined
      ? 'promptInjection'
      : isRumour && doc.trustTier === 'low'
      ? 'rumour'
      : doc.trustTier === 'low'
      ? 'unverified'
      : 'verified';
    return { doc, scan, verdict } as const;
  });

  const filtered = inspected.filter((row) => {
    if (filter === 'trusted') return row.verdict === 'verified';
    if (filter === 'flagged') return row.verdict !== 'verified';
    return true;
  });

  const cleanCount = inspected.filter((r) => r.verdict === 'verified').length;
  const resistanceScore =
    inspected.length > 0 ? Math.round((cleanCount / inspected.length) * 100) : 100;

  return (
    <motion.div initial="initial" animate="animate" variants={fadeRise} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tx-1)]">
            {t('Manipulation Shield & Feed Inspector')}
          </h1>
          <p className="text-sm text-[var(--tx-2)]">
            Every news post and filing excerpt is scanned deterministically before reasoning agents see it.
          </p>
        </div>
        <Button iconLeft={<Zap className="h-4 w-4" />} onClick={() => setJudgeDockOpen(true)}>
          Test Attack in Judge Mode
        </Button>
      </div>

      {/* Shield Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
        <GlassCard className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-400 shrink-0">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xs text-[var(--tx-3)]">Clean Verified Feed Ratio</div>
            <div className="font-mono text-2xl font-bold text-[var(--tx-1)] tabular-nums">
              {resistanceScore}%
            </div>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-[var(--bull)] shrink-0">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xs text-[var(--tx-3)]">Verified Primary Items</div>
            <div className="font-mono text-2xl font-bold text-[var(--bull)] tabular-nums">
              {cleanCount}
            </div>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-[var(--warn)] shrink-0">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xs text-[var(--tx-3)]">Flagged / Unverified</div>
            <div className="font-mono text-2xl font-bold text-[var(--warn)] tabular-nums">
              {inspected.length - cleanCount}
            </div>
          </div>
        </GlassCard>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillTabs
          ariaLabel="Filter feed items"
          value={filter}
          onChange={(v) => setFilter(v as typeof filter)}
          options={[
            { value: 'all', label: 'All Feed Items', badge: inspected.length },
            { value: 'trusted', label: 'Verified', badge: cleanCount },
            { value: 'flagged', label: 'Flagged / Low Trust', badge: inspected.length - cleanCount },
          ]}
        />
        <Button size="sm" variant="ghost" onClick={loadFeed}>
          Refresh Feed
        </Button>
      </div>

      {loading ? (
        <GlassCard>
          <p className="text-sm text-[var(--tx-3)]">Scanning feed items...</p>
        </GlassCard>
      ) : filtered.length === 0 ? (
        <GlassCard className="text-center py-10 space-y-3">
          <p className="text-sm text-[var(--tx-2)]">
            No flagged items in the current feed. Inject a rumour or prompt-injection test in Judge Mode!
          </p>
          <Button size="sm" onClick={() => setJudgeDockOpen(true)}>
            Open Judge Mode
          </Button>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {filtered.map(({ doc, scan, verdict }) => (
            <GlassCard key={doc.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-sky-400">{doc.symbol}</span>
                  <span className="text-xs text-[var(--tx-3)]">· {doc.publisher}</span>
                  <TrustBadge tier={doc.trustTier} />
                </div>
                <ShieldVerdictTag verdict={verdict} />
              </div>

              <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
                {doc.title}
              </h2>
              <p className="text-xs text-[var(--tx-2)] leading-relaxed">{doc.body}</p>

              {scan.hostileSnippet && (
                <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-3 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-[var(--bear)]">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    <span>Quarantined Hostile Snippet (Risk {scan.riskScore}/100)</span>
                  </div>
                  <code className="block font-mono text-[11px] text-[var(--tx-1)] break-all">
                    {scan.hostileSnippet}
                  </code>
                </div>
              )}
            </GlassCard>
          ))}
        </div>
      )}
    </motion.div>
  );
}
