import React, { Suspense, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { useCoreStore } from './coreStore';
import { useCoreSlotStore } from './coreSlotStore';
import { useEasedMood } from './useEasedMood';
import { resolveOrbAnchor } from './orbAnchors';

const LazyCrystalizedBall = React.lazy(() => import('./CrystalizedBall'));

class OrbErrorBoundary extends React.Component<
  { onError: () => void; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { onError: () => void; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export function detectWebGL2(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('webgl2');
    if (ctx) {
      ctx.getExtension('WEBGL_lose_context')?.loseContext();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function CoreOrbHost() {
  const { pathname } = useLocation();
  const status = useCoreStore((s) => s.status);
  const progress = useCoreStore((s) => s.progress);
  const disagreement = useCoreStore((s) => s.disagreement);
  const probability = useCoreStore((s) => s.probability);
  const micLevel = useCoreStore((s) => s.micLevel);
  const pulseKey = useCoreStore((s) => s.pulseKey);
  const forceFallback = useCoreStore((s) => s.forceFallback);
  const webglAvailable = useCoreStore((s) => s.webglAvailable);
  const setWebglAvailable = useCoreStore((s) => s.setWebglAvailable);
  const triggerPulse = useCoreStore((s) => s.triggerPulse);
  const incrementCanvasMounts = useCoreStore((s) => s.incrementCanvasMounts);

  const isDimmed = useCoreSlotStore((s) => s.isDimmed);
  const setDimmed = useCoreSlotStore((s) => s.setDimmed);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [lowEndDevice, setLowEndDevice] = useState(false);

  useEffect(() => {
    setWebglAvailable(detectWebGL2());

    const motionMq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (motionMq) {
      setReducedMotion(motionMq.matches);
      const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      motionMq.addEventListener?.('change', onMotionChange);
      return () => motionMq.removeEventListener?.('change', onMotionChange);
    }
    return undefined;
  }, [setWebglAvailable]);

  useEffect(() => {
    const mobileMq = window.matchMedia?.('(max-width: 767px)');
    const updateDevice = () => {
      const mobile = mobileMq?.matches ?? window.innerWidth < 768;
      setIsMobile(mobile);
      const cores = navigator.hardwareConcurrency ?? 8;
      const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
      setLowEndDevice(mobile || cores <= 4 || mem <= 4);
    };
    updateDevice();
    mobileMq?.addEventListener?.('change', updateDevice);
    return () => mobileMq?.removeEventListener?.('change', updateDevice);
  }, []);

  useEffect(() => {
    setDimmed(false);
    const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-orb="dim"]'));
    if (targets.length === 0 || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const intersectingSet = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            intersectingSet.add(entry.target);
          } else {
            intersectingSet.delete(entry.target);
          }
        }
        setDimmed(intersectingSet.size > 0);
      },
      { threshold: 0.25 }
    );

    targets.forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      setDimmed(false);
    };
  }, [pathname, setDimmed]);

  const eased = useEasedMood({
    status,
    probability,
    progress,
    disagreement,
    micLevel,
    pulseKey,
    reducedMotion,
  });

  if (webglAvailable !== true) {
    return null;
  }

  const anchor = resolveOrbAnchor({ pathname, isMobile, isDimmed });
  const particleCount = reducedMotion ? 4000 : lowEndDevice ? 6500 : 16000;
  const active = anchor.visible && !forceFallback;

  return (
    <div
      data-testid="exxa-core-host"
      className="pointer-events-none fixed inset-0 z-[var(--z-orb)] overflow-hidden"
      aria-hidden="true"
    >
      <motion.div
        animate={{
          top: anchor.top,
          left: anchor.left,
          width: anchor.size,
          height: anchor.size,
          opacity: forceFallback ? 0 : active ? anchor.opacity : 0,
        }}
        transition={
          reducedMotion
            ? { duration: 0.15 }
            : { type: 'spring', stiffness: 175, damping: 26, mass: 0.9 }
        }
        className="pointer-events-none fixed rounded-full will-change-[top,left,opacity]"
      >
        <OrbErrorBoundary onError={() => setWebglAvailable(false)}>
          <Suspense fallback={null}>
            <LazyCrystalizedBall
              color={eased.color}
              crackle={eased.crackle}
              speed={eased.speed}
              glow={eased.glow}
              sparks={eased.sparks}
              flares={eased.flares}
              strands={Math.round(eased.strands)}
              hoverStrength={eased.hoverStrength}
              haze={eased.haze}
              dustSpeed={eased.dustSpeed}
              motion={eased.motion}
              size={eased.size}
              fill={eased.fill}
              particleCount={particleCount}
              interactive={active}
              intro={!reducedMotion}
              paused={!active}
              pulseKey={pulseKey}
              onPulse={triggerPulse}
              onCanvasMount={incrementCanvasMounts}
            />
          </Suspense>
        </OrbErrorBoundary>
      </motion.div>
    </div>
  );
}
