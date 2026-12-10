import { motion } from 'motion/react';
import { SPRING_SOFT } from '../../motion/presets';

export interface BalanceScaleProps {
  bullWeight: number;
  bearWeight: number;
}

export function BalanceScale({ bullWeight, bearWeight }: BalanceScaleProps) {
  // Positive bullWeight - bearWeight tips left pan down (negative angle)
  const diff = Math.max(-0.5, Math.min(0.5, bullWeight - bearWeight));
  const angleDeg = -diff * 24;

  return (
    <div className="flex flex-col items-center gap-3 py-2" aria-label={`Evidence balance: Bull ${Math.round(bullWeight * 100)}%, Bear ${Math.round(bearWeight * 100)}%`}>
      <div className="relative h-28 w-64 flex items-center justify-center">
        {/* Fulcrum pillar */}
        <div className="absolute bottom-2 left-1/2 h-16 w-1 -translate-x-1/2 rounded-full bg-sky-400/40" />
        <div className="absolute bottom-1 left-1/2 h-2 w-16 -translate-x-1/2 rounded-full bg-sky-400/30" />

        {/* Rotating beam */}
        <motion.div
          animate={{ rotate: angleDeg }}
          transition={SPRING_SOFT}
          className="relative h-1 w-52 rounded-full bg-gradient-to-r from-[var(--bull)] via-sky-300 to-[var(--bear)]"
          style={{ transformOrigin: 'center' }}
        >
          {/* Left Bull Pan (counter-rotates) */}
          <motion.div
            animate={{ rotate: -angleDeg }}
            transition={SPRING_SOFT}
            className="absolute -left-2 top-1 flex flex-col items-center"
          >
            <div className="h-7 w-px bg-[var(--bull)]/60" />
            <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-mono font-semibold text-[var(--bull)] whitespace-nowrap">
              Bull {Math.round(bullWeight * 100)}%
            </div>
          </motion.div>

          {/* Right Bear Pan (counter-rotates) */}
          <motion.div
            animate={{ rotate: -angleDeg }}
            transition={SPRING_SOFT}
            className="absolute -right-2 top-1 flex flex-col items-center"
          >
            <div className="h-7 w-px bg-[var(--bear)]/60" />
            <div className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-mono font-semibold text-[var(--bear)] whitespace-nowrap">
              Bear {Math.round(bearWeight * 100)}%
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
