import type { ReactNode } from 'react';

export default function GradientText({ children, className }: { children?: ReactNode; className?: string; [key: string]: unknown }) {
  return <span className={className} style={{ backgroundImage: 'linear-gradient(90deg, var(--accent-1), var(--accent-2), var(--accent-3))', backgroundClip: 'text', WebkitBackgroundClip: 'text', color: 'transparent' }}>{children}</span>;
}
