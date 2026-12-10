import { create } from 'zustand';

export type OrbSlotSize = 'hero' | 'side' | 'mini';

export interface SlotEntry {
  id: string;
  size: OrbSlotSize;
  priority: number;
}

interface CoreSlotStore {
  slots: Record<string, SlotEntry>;
  isDimmed: boolean;
  registerSlot: (entry: Omit<SlotEntry, 'priority'>) => void;
  unregisterSlot: (id: string) => void;
  setDimmed: (dimmed: boolean) => void;
}

const PRIORITY_BY_SIZE: Record<OrbSlotSize, number> = {
  hero: 3,
  side: 2,
  mini: 1,
};

export const useCoreSlotStore = create<CoreSlotStore>((set) => ({
  slots: {},
  isDimmed: false,
  registerSlot: (entry) =>
    set((state) => ({
      slots: {
        ...state.slots,
        [entry.id]: { ...entry, priority: PRIORITY_BY_SIZE[entry.size] },
      },
    })),
  unregisterSlot: (id) =>
    set((state) => {
      if (!state.slots[id]) return state;
      const next = { ...state.slots };
      delete next[id];
      return { slots: next };
    }),
  setDimmed: (isDimmed) =>
    set((state) => (state.isDimmed === isDimmed ? state : { isDimmed })),
}));

export function selectActiveSlot(slots: Record<string, SlotEntry>): SlotEntry | null {
  const entries = Object.values(slots);
  if (entries.length === 0) return null;
  return entries.sort((a, b) => b.priority - a.priority)[0] ?? null;
}
