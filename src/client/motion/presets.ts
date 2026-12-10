import { useCallback, useEffect, useRef, useState } from 'react';

export const SPRING_SOFT = {
  type: 'spring' as const,
  stiffness: 120,
  damping: 20,
};

export const SPRING_SNAPPY = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 30,
};

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export const MAX_CONCURRENT_ANIMATED = 20;
export const MIN_HEALTHY_FPS = 45;

export type MotionMode = 'full' | 'fade' | 'none';

export interface MotionModeInput {
  reducedMotion: boolean;
  rollingFps: number;
  activeCount: number;
  maxConcurrent?: number;
}

/**
 * Pure policy selector for the <Animated> wrapper:
 * - prefers-reduced-motion -> 'none' (no spatial transforms)
 * - FPS < 45 or concurrent > 20 -> 'fade' (lightweight opacity fade)
 * - otherwise -> 'full'
 */
export function evaluateMotionMode({
  reducedMotion,
  rollingFps,
  activeCount,
  maxConcurrent = MAX_CONCURRENT_ANIMATED,
}: MotionModeInput): MotionMode {
  if (reducedMotion) return 'none';
  if (rollingFps > 0 && rollingFps < MIN_HEALTHY_FPS) return 'fade';
  if (activeCount >= maxConcurrent) return 'fade';
  return 'full';
}

let activeSlots = 0;
let rollingFps = 60;
let fpsLoopStarted = false;

export function getActiveMotionCount(): number {
  return activeSlots;
}

export function acquireMotionSlot(): number {
  activeSlots += 1;
  return activeSlots;
}

export function releaseMotionSlot(): void {
  activeSlots = Math.max(0, activeSlots - 1);
}

export function getRollingFps(): number {
  return rollingFps;
}

export function startFpsMonitor(): void {
  if (fpsLoopStarted || typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') {
    return;
  }
  fpsLoopStarted = true;
  let last = performance.now();
  let frames = 0;

  const sample = (now: number) => {
    frames += 1;
    const elapsed = now - last;
    if (elapsed >= 1000) {
      const measured = (frames * 1000) / elapsed;
      rollingFps = rollingFps * 0.6 + measured * 0.4;
      frames = 0;
      last = now;
    }
    if (!document.hidden) {
      requestAnimationFrame(sample);
    } else {
      fpsLoopStarted = false;
    }
  };

  requestAnimationFrame(sample);
}

export const fadeRise = {
  initial: { opacity: 0, y: 16 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.2, ease: EASE_OUT },
  },
};

export const scaleIn = {
  initial: { opacity: 0, scale: 0.96 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.32, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    transition: { duration: 0.18, ease: EASE_OUT },
  },
};

export const slideLeft = {
  initial: { opacity: 0, x: 18 },
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.34, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    x: -12,
    transition: { duration: 0.2, ease: EASE_OUT },
  },
};

export const fadeOnly = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { duration: 0.22 },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.15 },
  },
};

export const staggerContainer = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.055,
    },
  },
};

/**
 * Sets --mx and --my CSS variables on glass cards for smooth cursor spotlight glow.
 */
export function useSpotlight() {
  const onPointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`);
    e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`);
  }, []);

  return { onPointerMove };
}

/**
 * Smoothly animates a numeric KPI value on mount or value change.
 */
export function useCountUp(target: number, durationMs = 650): number {
  const [value, setValue] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      prevRef.current = target;
      setValue(target);
      return;
    }

    const startVal = prevRef.current;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + (target - startVal) * eased;
      setValue(next);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return value;
}
