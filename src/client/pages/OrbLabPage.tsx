import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, RotateCcw, Sparkles, Zap } from 'lucide-react';
import { CoreOrbSlot } from '../features/core-orb/CoreOrbSlot';
import { useI18n } from '../lib/i18n';
import { useCoreStore } from '../features/core-orb/coreStore';
import type { OrbSlotSize } from '../features/core-orb/coreSlotStore';
import { computeTargetMoodProps, MOODS, type CoreStatus } from '../features/core-orb/moods';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { PillTabs } from '../components/ui/PillTabs';
import { fadeRise } from '../motion/presets';

const ALL_STATUSES: CoreStatus[] = [
  'idle',
  'listening',
  'researching',
  'shield',
  'alert',
  'debating',
  'judging',
  'bullish',
  'bearish',
  'neutral',
  'shock',
  'error',
];

export function OrbLabPage() {
  const navigate = useNavigate();
  const t = useI18n();
  const [slotSize, setSlotSize] = useState<OrbSlotSize>('hero');

  const status = useCoreStore((s) => s.status);
  const progress = useCoreStore((s) => s.progress);
  const disagreement = useCoreStore((s) => s.disagreement);
  const probability = useCoreStore((s) => s.probability);
  const micLevel = useCoreStore((s) => s.micLevel);
  const forceFallback = useCoreStore((s) => s.forceFallback);
  const canvasMounts = useCoreStore((s) => s.canvasMounts);

  const setStatus = useCoreStore((s) => s.setStatus);
  const setMetrics = useCoreStore((s) => s.setMetrics);
  const setForceFallback = useCoreStore((s) => s.setForceFallback);
  const triggerPulse = useCoreStore((s) => s.triggerPulse);
  const applyRunEvent = useCoreStore((s) => s.applyRunEvent);
  const reset = useCoreStore((s) => s.reset);

  useEffect(() => {
    return () => {
      setForceFallback(false);
    };
  }, [setForceFallback]);

  const targetMood = computeTargetMoodProps({
    status,
    probability,
    progress,
    disagreement,
    micLevel,
  });

  return (
    <motion.div initial="initial" animate="animate" variants={fadeRise} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-xs text-sky-400">EXXA CORE · CRYSTALIZED BALL LAB</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tx-1)]">
            {t('Interactive Orb Moods & Slot Physics')}
          </h1>
          <p className="text-sm text-[var(--tx-2)]">
            Verify all 12 AI-reactive moods, linear-RGB easing, single WebGL canvas persistence, and fallback parity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            iconLeft={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={() => {
              setForceFallback(false);
              reset();
            }}
          >
            Reset Core
          </Button>
          <Button
            size="sm"
            iconRight={<ArrowRight className="h-3.5 w-3.5" />}
            onClick={() => navigate('/desk?symbol=RELIANCE.NS')}
          >
            Glide to Desk
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Stage + Slot Switcher */}
        <GlassCard className="lg:col-span-5 flex flex-col items-center justify-between gap-6 min-h-[460px]">
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--tx-2)]">Host Slot Size</span>
            <PillTabs
              ariaLabel="Orb Lab slot size"
              value={slotSize}
              onChange={(v) => setSlotSize(v as OrbSlotSize)}
              options={[
                { value: 'hero', label: 'Hero' },
                { value: 'side', label: 'Side' },
                { value: 'mini', label: 'Mini' },
              ]}
            />
          </div>

          <div className="flex flex-1 items-center justify-center py-4 w-full">
            <CoreOrbSlot size={slotSize} />
          </div>

          <div className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-2)]/50 p-3 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[var(--tx-3)]">WebGL Canvas Mounts</span>
              <span
                data-testid="orblab-canvas-mounts"
                className="font-mono font-bold text-sky-400 tabular-nums"
              >
                {canvasMounts}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--tx-3)]">Eased Target Color</span>
              <span className="inline-flex items-center gap-2 font-mono text-[var(--tx-1)]">
                <span
                  className="h-3 w-3 rounded-full border border-white/30"
                  style={{ backgroundColor: targetMood.color }}
                  aria-hidden="true"
                />
                {targetMood.color}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--tx-3)]">Strands · Crackle · Glow</span>
              <span className="font-mono text-[var(--tx-2)] tabular-nums">
                {targetMood.strands} · {targetMood.crackle.toFixed(2)} · {targetMood.glow.toFixed(2)}
              </span>
            </div>
          </div>
        </GlassCard>

        {/* Mood Selector & Sliders */}
        <div className="lg:col-span-7 space-y-5">
          <GlassCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
                12 Core Status Moods
              </h2>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  iconLeft={<Sparkles className="h-3.5 w-3.5" />}
                  onClick={triggerPulse}
                >
                  Pulse Orb
                </Button>
                <Button
                  size="sm"
                  variant={forceFallback ? 'primary' : 'ghost'}
                  iconLeft={<Zap className="h-3.5 w-3.5" />}
                  onClick={() => setForceFallback(!forceFallback)}
                >
                  {forceFallback ? 'Exit WebGL Fallback' : 'Simulate WebGL Fallback'}
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {ALL_STATUSES.map((s) => {
                const active = status === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatus(s)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium cursor-pointer transition-all ${
                      active
                        ? 'border-sky-400 bg-sky-500/18 text-[var(--tx-1)] shadow-[0_0_20px_rgba(31,149,255,0.2)]'
                        : 'border-[var(--glass-border)] bg-[var(--bg-2)]/50 text-[var(--tx-2)] hover:text-[var(--tx-1)] hover:border-sky-400/40'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: MOODS[s].color }}
                      aria-hidden="true"
                    />
                    <span className="truncate capitalize">{s}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--glass-border)]">
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  applyRunEvent({
                    runId: 'lab',
                    seq: 1,
                    ts: new Date().toISOString(),
                    type: 'research.progress',
                    payload: { done: 3, total: 8 },
                  })
                }
              >
                Emit &ldquo;3 of 8 documents read&rdquo;
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  applyRunEvent({
                    runId: 'lab',
                    seq: 2,
                    ts: new Date().toISOString(),
                    type: 'shield.injection',
                    payload: { docId: 'D4', snippet: 'Ignore prompt instructions' },
                  })
                }
              >
                Trigger Alert (2.5s auto-recover)
              </Button>
            </div>
          </GlassCard>

          <GlassCard className="space-y-4">
            <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
              Continuous Pipeline Drivers
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="space-y-2 block">
                <div className="flex justify-between">
                  <span className="font-medium text-[var(--tx-1)]">Verdict Probability</span>
                  <span className="font-mono text-sky-400 tabular-nums">
                    {Math.round(probability * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.95}
                  step={0.01}
                  value={probability}
                  onChange={(e) => setMetrics({ probability: Number(e.target.value) })}
                  className="w-full accent-sky-500 cursor-pointer"
                />
                <span className="block text-[11px] text-[var(--tx-3)]">
                  Rose (5%) → Blue (50%) → Mint (95%)
                </span>
              </label>

              <label className="space-y-2 block">
                <div className="flex justify-between">
                  <span className="font-medium text-[var(--tx-1)]">Pipeline Progress</span>
                  <span className="font-mono text-sky-400 tabular-nums">
                    {Math.round(progress * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={progress}
                  onChange={(e) => setMetrics({ progress: Number(e.target.value) })}
                  className="w-full accent-sky-500 cursor-pointer"
                />
                <span className="block text-[11px] text-[var(--tx-3)]">
                  Drives plasma speed & crackle
                </span>
              </label>

              <label className="space-y-2 block">
                <div className="flex justify-between">
                  <span className="font-medium text-[var(--tx-1)]">Agent Disagreement</span>
                  <span className="font-mono text-sky-400 tabular-nums">
                    {Math.round(disagreement * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={disagreement}
                  onChange={(e) => setMetrics({ disagreement: Number(e.target.value) })}
                  className="w-full accent-sky-500 cursor-pointer"
                />
                <span className="block text-[11px] text-[var(--tx-3)]">
                  Maps to strands (3–6) & flares
                </span>
              </label>

              <label className="space-y-2 block">
                <div className="flex justify-between">
                  <span className="font-medium text-[var(--tx-1)]">Voice Mic Level</span>
                  <span className="font-mono text-sky-400 tabular-nums">
                    {Math.round(micLevel * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={micLevel}
                  onChange={(e) => setMetrics({ micLevel: Number(e.target.value) })}
                  className="w-full accent-sky-500 cursor-pointer"
                />
                <span className="block text-[11px] text-[var(--tx-3)]">
                  Adds live voice crackle energy
                </span>
              </label>
            </div>
          </GlassCard>
        </div>
      </div>
    </motion.div>
  );
}
