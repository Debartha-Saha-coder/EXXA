import type { ReactNode } from 'react';
export default function Magnet({ children, className }: { children: ReactNode; className?: string; [key: string]: unknown }) {
  return <span className={className}>{children}</span>;
}
