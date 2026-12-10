import { motion } from 'motion/react';
import { useCoreStore } from './coreStore';
import { computeTargetMoodProps, interpolateLinearRgbHex } from './moods';

import type { CoreStatus } from './moods';

export interface CoreOrbFallbackProps {
  size?: 'hero' | 'side' | 'mini';
  posterOnly?: boolean;
  status?: CoreStatus;
  progress?: number;
  probability?: number;
  disagreement?: number;
  micLevel?: number;
}

export function CoreOrbFallback({
  size = 'hero',
  posterOnly = false,
  status: statusOverride,
  progress: progressOverride,
  probability: probabilityOverride,
  disagreement: disagreementOverride,
  micLevel: micLevelOverride,
}: CoreOrbFallbackProps) {
  const storeStatus = useCoreStore((s) => s.status);
  const storeProgress = useCoreStore((s) => s.progress);
  const storeProbability = useCoreStore((s) => s.probability);
  const storeDisagreement = useCoreStore((s) => s.disagreement);
  const storeMicLevel = useCoreStore((s) => s.micLevel);
  const triggerPulse = useCoreStore((s) => s.triggerPulse);

  const status = statusOverride ?? storeStatus;
  const progress = progressOverride ?? storeProgress;
  const probability = probabilityOverride ?? storeProbability;
  const disagreement = disagreementOverride ?? storeDisagreement;
  const micLevel = micLevelOverride ?? storeMicLevel;

  const mood = computeTargetMoodProps({
    status,
    probability,
    progress,
    disagreement,
    micLevel,
  });
  const coreColor = interpolateLinearRgbHex(mood.color, '#ffffff', 0.45);

  const dims =
    size === 'hero'
      ? 'h-52 w-52 sm:h-80 sm:w-80 lg:h-[360px] lg:w-[360px]'
      : size === 'side'
      ? 'h-48 w-48'
      : 'h-24 w-24';

  const coreVisual = (
    <motion.div
      animate={{
        scale: [0.94, 0.98 + mood.glow * 0.06, 0.94],
        opacity: [0.78, 1, 0.78],
      }}
      transition={{ duration: Math.max(1.2, 3.2 / Math.max(0.4, mood.speed)), repeat: Infinity, ease: 'easeInOut' }}
      className="h-[46%] w-[46%] rounded-full"
      style={{
        background: `radial-gradient(circle, ${coreColor}, ${mood.color})`,
        boxShadow: `0 0 32px ${mood.color}`,
      }}
    />
  );

  if (posterOnly) {
    return (
      <div
        aria-hidden="true"
        className={`relative mx-auto flex items-center justify-center rounded-full transition-colors duration-500 ${dims}`}
        style={{
          background: `radial-gradient(circle at 38% 34%, rgba(255,255,255,0.28), ${mood.color}38 48%, rgba(6,13,32,0.82) 84%)`,
          boxShadow: `inset 0 2px 18px rgba(255,255,255,0.25), 0 0 42px ${mood.color}44`,
          border: '1px solid rgba(191, 227, 255, 0.25)',
        }}
      >
        {coreVisual}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={triggerPulse}
      aria-label="Interactive EXXA Core Orb"
      data-testid="exxa-core-fallback"
      className={`relative mx-auto flex items-center justify-center rounded-full focus-visible:outline-2 cursor-pointer transition-colors duration-500 ${dims}`}
      style={{
        background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.42), ${mood.color}44 45%, rgba(6,13,32,0.86) 85%)`,
        boxShadow: `inset 0 2px 18px rgba(255,255,255,0.35), 0 0 48px ${mood.color}55`,
        border: '1px solid rgba(191, 227, 255, 0.35)',
      }}
    >
      {coreVisual}
      {progress > 0 && (
        <span className="sr-only">Pipeline progress {Math.round(progress * 100)}%</span>
      )}
    </button>
  );
}
