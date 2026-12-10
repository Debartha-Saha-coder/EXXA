import { motion } from 'motion/react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { Direction } from '../../../shared/schemas';
import { useCountUp, SPRING_SOFT } from '../../motion/presets';

export interface ProbabilityRingProps {
  probability: number;
  direction: Direction;
  size?: number;
  label?: string;
}

export function ProbabilityRing({
  probability,
  direction,
  size = 136,
  label = 'Beat NIFTY 50',
}: ProbabilityRingProps) {
  const pct = Math.round(probability * 100);
  const animatedPct = Math.round(useCountUp(pct, 750));

  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const color =
    direction === 'outperform'
      ? 'var(--bull)'
      : direction === 'underperform'
      ? 'var(--bear)'
      : 'var(--blue-400)';

  const DirIcon =
    direction === 'outperform'
      ? ArrowUpRight
      : direction === 'underperform'
      ? ArrowDownRight
      : Minus;

  const dirText =
    direction === 'outperform'
      ? 'Outperform'
      : direction === 'underperform'
      ? 'Underperform'
      : 'Neutral';

  return (
    <div className="flex flex-col items-center gap-2 shrink-0">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(140, 190, 255, 0.16)"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference * (1 - probability) }}
            transition={SPRING_SOFT}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className="font-mono text-2xl font-bold tracking-tight tabular-nums"
            style={{ color }}
          >
            {animatedPct}%
          </span>
          <span className="text-[11px] text-[var(--tx-3)]">{label}</span>
        </div>
      </div>

      <span
        className="inline-flex items-center gap-1 text-xs font-semibold"
        style={{ color }}
      >
        <DirIcon className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{dirText}</span>
      </span>
    </div>
  );
}
