import type { ReactNode } from 'react';
import { useSpotlight } from '../../motion/presets';
import { Animated } from '../../motion/Animated';

export interface GlassCardProps {
  children: ReactNode;
  className?: string;
  solid?: boolean;
  animateIn?: boolean;
  padding?: 'sm' | 'md' | 'lg';
}

export function GlassCard({
  children,
  className = '',
  solid = false,
  animateIn = false,
  padding = 'md',
}: GlassCardProps) {
  const { onPointerMove } = useSpotlight();
  const padClass = padding === 'sm' ? 'p-4' : padding === 'lg' ? 'p-6 sm:p-8' : 'p-5 sm:p-6';
  const baseClass = `${solid ? 'glass-solid' : 'glass'} ${padClass} ${className}`;

  if (animateIn) {
    return (
      <Animated variant="fadeRise" onPointerMove={onPointerMove} className={baseClass}>
        {children}
      </Animated>
    );
  }

  return (
    <div onPointerMove={onPointerMove} className={baseClass}>
      {children}
    </div>
  );
}
