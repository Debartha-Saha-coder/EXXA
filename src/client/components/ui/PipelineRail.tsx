import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { SPRING_SNAPPY } from '../../motion/presets';

const PIPELINE_STEPS = [
  { key: 'ingest', label: 'Ingest' },
  { key: 'shield', label: 'Shield' },
  { key: 'quant', label: 'Quant' },
  { key: 'bull', label: 'Bull' },
  { key: 'bear', label: 'Bear' },
  { key: 'judge', label: 'Judge' },
  { key: 'risk', label: 'Risk' },
  { key: 'explain', label: 'Explain' },
] as const;

export interface PipelineRailProps {
  activeStep: number; // 0..7, 8 = all complete
  statusLine?: string;
}

export function PipelineRail({ activeStep, statusLine }: PipelineRailProps) {
  return (
    <div className="glass-solid p-3 sm:p-5">
      <div className="grid grid-cols-[max-content_minmax(0,1fr)] items-center gap-2 mb-2 sm:flex sm:justify-between sm:gap-2 sm:mb-4">
        <span className="whitespace-nowrap text-[10px] min-[375px]:text-[11px] sm:text-xs font-semibold tracking-wide text-[var(--tx-2)]">
          Autonomous Research Pipeline
        </span>
        {statusLine && (
          <span
            aria-live="polite"
            className="min-w-0 font-mono text-[9px] min-[375px]:text-[10px] sm:text-xs text-sky-500 dark:text-sky-300 truncate"
          >
            {statusLine}
          </span>
        )}
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-8 gap-x-1 gap-y-1.5 sm:gap-1 items-center">
        {PIPELINE_STEPS.map((step, idx) => {
          const isDone = idx < activeStep;
          const isActive = idx === activeStep;

          return (
            <div key={step.key} className="relative flex flex-col items-center gap-1 sm:gap-1.5 min-w-0">
              <div className="relative flex h-7 w-7 sm:h-10 sm:w-10 items-center justify-center">
                {isActive && (
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full border border-sky-400"
                    initial={{ scale: 1, opacity: 0.6 }}
                    animate={{ scale: 1.55, opacity: 0 }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                  />
                )}
                <motion.div
                  transition={SPRING_SNAPPY}
                  className={`relative z-10 flex h-6 w-6 sm:h-9 sm:w-9 items-center justify-center rounded-full border text-xs font-mono font-semibold transition-colors ${
                    isDone
                      ? 'border-[var(--bull)] bg-emerald-500/15 text-[var(--bull)]'
                      : isActive
                      ? 'border-sky-400 bg-sky-500/20 text-sky-400 shadow-[0_0_16px_rgba(77,182,255,0.45)]'
                      : 'border-[var(--glass-border)] bg-[var(--bg-2)]/60 text-[var(--tx-3)]'
                  }`}
                >
                  {isDone ? <Check className="h-4 w-4" aria-hidden="true" /> : idx + 1}
                </motion.div>
              </div>
              <span
                className={`text-[9px] min-[375px]:text-[10px] sm:text-[11px] font-medium whitespace-nowrap ${
                  isDone || isActive ? 'text-[var(--tx-1)]' : 'text-[var(--tx-3)]'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
