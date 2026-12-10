import { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeTargetMoodProps,
  hexToLinearRgb,
  linearRgbToHex,
  MOODS,
  type CoreStatus,
  type Mood,
  type OrbMotionMode,
} from './moods';

export interface EasedMoodState {
  color: string;
  linearRgb?: [number, number, number];
  crackle: number;
  speed: number;
  glow: number;
  sparks: number;
  flares: number;
  strands: number;
  hoverStrength: number;
  haze: number;
  dustSpeed: number;
  motion: OrbMotionMode;
  size: number;
  fill: number;
}

const DEFAULT_TAU_MS = 740;

function dampValue(current: number, target: number, alpha: number): number {
  const next = current + (target - current) * alpha;
  return Math.abs(target - next) < 0.0008 ? target : next;
}

/**
 * Pure exponential-smoothing step for easing CrystalizedBall props over ~600-900ms without snapping.
 */
export function stepEasedMood(
  current: EasedMoodState,
  target: Mood,
  dtMs: number,
  tauMs = DEFAULT_TAU_MS
): EasedMoodState {
  const clampedDt = Math.min(80, Math.max(1, dtMs));
  const alpha = 1 - Math.exp(-clampedDt / Math.max(80, tauMs));

  const curLinear = current.linearRgb ?? hexToLinearRgb(current.color);
  const targetLinear = hexToLinearRgb(target.color);
  const nextLinear: [number, number, number] = [
    dampValue(curLinear[0], targetLinear[0], alpha),
    dampValue(curLinear[1], targetLinear[1], alpha),
    dampValue(curLinear[2], targetLinear[2], alpha),
  ];

  const colorConverged =
    Math.abs(nextLinear[0] - targetLinear[0]) < 0.001 &&
    Math.abs(nextLinear[1] - targetLinear[1]) < 0.001 &&
    Math.abs(nextLinear[2] - targetLinear[2]) < 0.001;

  return {
    color: colorConverged ? target.color : linearRgbToHex(nextLinear),
    linearRgb: colorConverged ? targetLinear : nextLinear,
    crackle: dampValue(current.crackle, target.crackle, alpha),
    speed: dampValue(current.speed, target.speed, alpha),
    glow: dampValue(current.glow, target.glow, alpha),
    sparks: dampValue(current.sparks, target.sparks, alpha),
    flares: dampValue(current.flares, target.flares, alpha),
    strands: dampValue(current.strands, target.strands, alpha),
    hoverStrength: dampValue(current.hoverStrength, target.hoverStrength, alpha),
    haze: dampValue(current.haze, target.haze, alpha),
    dustSpeed: dampValue(current.dustSpeed, target.dustSpeed, alpha),
    motion: target.motion,
    size: dampValue(current.size, target.size, alpha),
    fill: dampValue(current.fill, target.fill, alpha),
  };
}

function moodNeedsEasing(a: EasedMoodState, b: Mood): boolean {
  if (a.color.toLowerCase() !== b.color.toLowerCase()) return true;
  if (a.motion !== b.motion) return true;
  return (
    Math.abs(a.crackle - b.crackle) > 0.002 ||
    Math.abs(a.speed - b.speed) > 0.002 ||
    Math.abs(a.glow - b.glow) > 0.002 ||
    Math.abs(a.sparks - b.sparks) > 0.002 ||
    Math.abs(a.flares - b.flares) > 0.002 ||
    Math.abs(a.strands - b.strands) > 0.02 ||
    Math.abs(a.hoverStrength - b.hoverStrength) > 0.002 ||
    Math.abs(a.haze - b.haze) > 0.002 ||
    Math.abs(a.dustSpeed - b.dustSpeed) > 0.002 ||
    Math.abs(a.size - b.size) > 0.002 ||
    Math.abs(a.fill - b.fill) > 0.002
  );
}

export interface UseEasedMoodInput {
  status: CoreStatus;
  probability: number;
  progress: number;
  disagreement: number;
  micLevel: number;
  pulseKey: number;
  reducedMotion?: boolean;
}

export function useEasedMood(input: UseEasedMoodInput): EasedMoodState {
  const { status, probability, progress, disagreement, micLevel, pulseKey, reducedMotion = false } = input;
  const [pulseBoost, setPulseBoost] = useState(0);
  const pulseBoostRef = useRef(0);
  const lastPulseKeyRef = useRef(pulseKey);

  useEffect(() => {
    if (pulseKey > 0 && pulseKey !== lastPulseKeyRef.current) {
      lastPulseKeyRef.current = pulseKey;
      pulseBoostRef.current = 1;
      setPulseBoost(1);
    }
  }, [pulseKey]);

  const target = useMemo(
    () =>
      computeTargetMoodProps({
        status,
        probability,
        progress,
        disagreement,
        micLevel,
        pulseBoost,
        reducedMotion,
      }),
    [status, probability, progress, disagreement, micLevel, pulseBoost, reducedMotion]
  );

  const [eased, setEased] = useState<EasedMoodState>(() => {
    const initial = MOODS[status];
    return {
      color: initial.color,
      linearRgb: hexToLinearRgb(initial.color),
      crackle: initial.crackle,
      speed: reducedMotion ? Math.min(0.4, initial.speed * 0.4) : initial.speed,
      glow: initial.glow,
      sparks: initial.sparks,
      flares: initial.flares,
      strands: initial.strands,
      hoverStrength: initial.hoverStrength,
      haze: initial.haze,
      dustSpeed: initial.dustSpeed,
      motion: initial.motion,
      size: initial.size,
      fill: initial.fill,
    };
  });

  const targetRef = useRef(target);
  targetRef.current = target;
  const easedRef = useRef(eased);
  easedRef.current = eased;

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      rafId = 0;
      const dtMs = Math.min(60, Math.max(4, now - lastTs));
      lastTs = now;

      if (pulseBoostRef.current > 0.005) {
        pulseBoostRef.current *= Math.exp(-dtMs / 650);
        if (pulseBoostRef.current <= 0.005) pulseBoostRef.current = 0;
        setPulseBoost(pulseBoostRef.current);
      }

      const nextTarget = computeTargetMoodProps({
        status,
        probability,
        progress,
        disagreement,
        micLevel,
        pulseBoost: pulseBoostRef.current,
        reducedMotion,
      });

      const next = stepEasedMood(easedRef.current, nextTarget, dtMs, DEFAULT_TAU_MS);
      easedRef.current = next;
      setEased(next);

      if (pulseBoostRef.current > 0 || moodNeedsEasing(next, nextTarget)) {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (pulseBoostRef.current > 0 || moodNeedsEasing(easedRef.current, targetRef.current)) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [status, probability, progress, disagreement, micLevel, pulseKey, reducedMotion]);

  return eased;
}
