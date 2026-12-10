import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import {
  acquireMotionSlot,
  EASE_OUT,
  evaluateMotionMode,
  fadeOnly,
  fadeRise,
  getActiveMotionCount,
  getRollingFps,
  releaseMotionSlot,
  scaleIn,
  slideLeft,
  startFpsMonitor,
  type MotionMode,
} from './presets';

export type AnimatedVariant = 'fadeRise' | 'scaleIn' | 'slideLeft' | 'fade' | 'none';

export interface AnimatedProps {
  children: ReactNode;
  variant?: AnimatedVariant;
  delay?: number;
  className?: string;
  viewportOnce?: boolean;
  onPointerMove?: React.PointerEventHandler<HTMLDivElement>;
}

export function Animated({
  children,
  variant = 'fadeRise',
  delay = 0,
  className = '',
  viewportOnce = true,
  onPointerMove,
}: AnimatedProps) {
  const [mode, setMode] = useState<MotionMode>(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return evaluateMotionMode({
      reducedMotion: Boolean(reduced),
      rollingFps: getRollingFps(),
      activeCount: getActiveMotionCount(),
    });
  });

  useEffect(() => {
    startFpsMonitor();
    const countBefore = getActiveMotionCount();
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const resolved = evaluateMotionMode({
      reducedMotion: Boolean(reduced),
      rollingFps: getRollingFps(),
      activeCount: countBefore,
    });
    setMode(resolved);
    acquireMotionSlot();
    return () => {
      releaseMotionSlot();
    };
  }, []);

  if (variant === 'none' || mode === 'none') {
    return (
      <div className={className} onPointerMove={onPointerMove}>
        {children}
      </div>
    );
  }

  const chosen =
    mode === 'fade' || variant === 'fade'
      ? fadeOnly
      : variant === 'scaleIn'
      ? scaleIn
      : variant === 'slideLeft'
      ? slideLeft
      : fadeRise;

  return (
    <motion.div
      initial={chosen.initial}
      whileInView={chosen.animate}
      viewport={{ once: viewportOnce, amount: 0.12 }}
      transition={{ duration: 0.36, delay, ease: EASE_OUT }}
      onPointerMove={onPointerMove}
      className={className}
    >
      {children}
    </motion.div>
  );
}
