import type { ReactNode } from 'react';
export default function ClickSpark({ children, className }: { children: ReactNode; className?: string; [key: string]: unknown }) {
  return <div className={className}>{children}</div>;
}
