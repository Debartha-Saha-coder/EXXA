import type { ReactNode } from 'react';
export interface DockItemData { label: string; icon: ReactNode; active?: boolean; onClick: () => void }
export default function Dock({ items, showLabels }: { items: DockItemData[]; position?: string; theme?: string; baseItemSize?: number; magnification?: number; panelHeight?: number; gap?: number; distance?: number; accentColor?: string; showLabels?: boolean; showIndicators?: boolean }) {
  return (
    <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--glass-strong)] p-2 shadow-xl backdrop-blur-xl">
      {items.map((item) => (
        <button key={item.label} type="button" onClick={item.onClick} aria-label={item.label} className={`flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2 text-[11px] ${item.active ? 'bg-[var(--accent-2)] text-white' : 'text-[var(--tx-2)] hover:bg-[var(--surface-3)]'}`}>
          {item.icon}{showLabels && <span>{item.label}</span>}
        </button>
      ))}
    </div>
  );
}
