export type OrbAnchorVariant = 'hero' | 'side' | 'mini' | 'hidden';

export interface OrbAnchor {
  top: string;
  left: string;
  size: string;
  opacity: number;
  visible: boolean;
  variant: OrbAnchorVariant;
}

export interface OrbAnchorInput {
  pathname: string;
  isMobile: boolean;
  isDimmed: boolean;
}

function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '') || '/';
}

/**
 * Pure viewport-unit anchor resolver keyed by route.
 * Guarantees zero scroll listeners and zero layout/resize reflows.
 */
export function resolveOrbAnchor({ pathname, isMobile, isDimmed }: OrbAnchorInput): OrbAnchor {
  const path = normalizePath(pathname);

  if (path === '/') {
    if (isMobile) {
      return {
        top: '13vh',
        left: '22vw',
        size: '56vw',
        opacity: isDimmed ? 0.35 : 0.72,
        visible: true,
        variant: 'hero',
      };
    }
    return {
      top: '15vh',
      left: '61vw',
      size: 'clamp(260px, 26vw, 380px)',
      opacity: isDimmed ? 0.35 : 0.96,
      visible: true,
      variant: 'hero',
    };
  }

  if (path === '/sign-in' || path === '/sign-up' || path === '/forgot-password') {
    if (isMobile) {
      return {
        top: '11vh',
        left: '28vw',
        size: '44vw',
        opacity: isDimmed ? 0.25 : 0.35,
        visible: true,
        variant: 'mini',
      };
    }
    return {
      top: '21vh',
      left: '58vw',
      size: 'clamp(220px, 20vw, 280px)',
      opacity: isDimmed ? 0.35 : 0.9,
      visible: true,
      variant: 'side',
    };
  }

  if (path === '/desk' || path === '/orb-lab') {
    if (isMobile) {
      return {
        top: '12vh',
        left: '62vw',
        size: '28vw',
        opacity: isDimmed ? 0.28 : 0.45,
        visible: true,
        variant: 'mini',
      };
    }
    return {
      top: '17vh',
      left: '74vw',
      size: 'clamp(176px, 16vw, 224px)',
      opacity: isDimmed ? 0.35 : 0.9,
      visible: true,
      variant: 'side',
    };
  }

  if (isMobile) {
    return {
      top: '74vh',
      left: '72vw',
      size: '22vw',
      opacity: 0.22,
      visible: false,
      variant: 'hidden',
    };
  }

  return {
    top: '68vh',
    left: '82vw',
    size: 'clamp(108px, 10vw, 144px)',
    opacity: isDimmed ? 0.28 : 0.45,
    visible: true,
    variant: 'mini',
  };
}
