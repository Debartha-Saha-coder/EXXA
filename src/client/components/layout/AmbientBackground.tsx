import { lazy, Suspense, useEffect, useState } from 'react';
import { useAppStore } from '../../lib/appStore';

const LazyAurora = lazy(() => import('../reactbits/Aurora'));
const LazyNoise = lazy(() => import('../reactbits/Noise'));

export function AmbientBackground() {
  const theme = useAppStore((s) => s.theme);
  const [enableWebGlBg, setEnableWebGlBg] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const computeEligibility = () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const desktop = window.innerWidth >= 768;
      setEnableWebGlBg(desktop && !reduced);
    };
    computeEligibility();
    window.addEventListener('resize', computeEligibility);

    const onScroll = () => {
      // Pause ambient shader when scrolled deep below fold so main content gets full budget
      setPaused(window.scrollY > window.innerHeight * 1.4);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('resize', computeEligibility);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div className="ambient-backdrop" aria-hidden="true" style={{ zIndex: 'var(--z-bg)' as unknown as number }}>
      {/* Static low-cost CSS gradient fallback (always rendered underneath, solo layer on mobile / reduced motion) */}
      <div className="aurora-static" />

      {/* Desktop + Motion-enabled lazy React Bits Aurora (tinted accent-2 / accent-3 at 28% opacity) */}
      {enableWebGlBg && (
        <Suspense fallback={null}>
          <div className="fixed inset-0 pointer-events-none">
            <LazyAurora
              colorStops={theme === 'dark' ? ['#4f6bff', '#8b7bff', '#6ea8ff'] : ['#7fb2ff', '#4f6bff', '#8b7bff']}
              amplitude={0.85}
              blend={0.55}
              speed={0.45}
              height={0.48}
              glow={0.5}
              opacity={theme === 'dark' ? 0.30 : 0.24}
              lightMode={theme === 'light'}
              paused={paused}
              dpr={1}
              mouseInteraction={false}
            />
          </div>
          <LazyNoise opacity={0.03} fps={12} fixed blendMode="overlay" />
        </Suspense>
      )}
    </div>
  );
}
