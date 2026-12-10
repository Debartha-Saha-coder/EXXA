import { create } from 'zustand';
import type { RunEvent } from '../../../shared/schemas';
import { mapEventToCoreState, MOODS, type CoreStatus } from './moods';

export interface CoreOrbStore {
  status: CoreStatus;
  previousStatus: CoreStatus;
  statusNote: string;
  progress: number;
  docsAbsorbed: number;
  totalDocs: number;
  disagreement: number;
  probability: number;
  micLevel: number;
  pulseKey: number;
  forceFallback: boolean;
  webglAvailable: boolean | null;
  canvasMounts: number;
  setStatus: (status: CoreStatus, note?: string) => void;
  setMetrics: (
    partial: Partial<Pick<CoreOrbStore, 'progress' | 'disagreement' | 'probability' | 'micLevel'>>
  ) => void;
  setMicLevel: (level: number) => void;
  setForceFallback: (force: boolean) => void;
  setWebglAvailable: (available: boolean) => void;
  incrementCanvasMounts: () => void;
  triggerPulse: () => void;
  applyRunEvent: (evt: RunEvent) => void;
  reset: () => void;
}

let recoveryTimer: ReturnType<typeof setTimeout> | null = null;

function clearRecoveryTimer() {
  if (recoveryTimer) {
    clearTimeout(recoveryTimer);
    recoveryTimer = null;
  }
}

export const useCoreStore = create<CoreOrbStore>((set, get) => ({
  status: 'idle',
  previousStatus: 'idle',
  statusNote: MOODS.idle.label,
  progress: 0,
  docsAbsorbed: 0,
  totalDocs: 0,
  disagreement: 0.32,
  probability: 0.5,
  micLevel: 0,
  pulseKey: 0,
  forceFallback: false,
  webglAvailable: null,
  canvasMounts: 0,

  setStatus: (status, note) => {
    clearRecoveryTimer();
    const cur = get().status;
    const prev = cur !== 'alert' && cur !== 'shock' ? cur : get().previousStatus;

    set({
      status,
      previousStatus: prev,
      statusNote: note ?? MOODS[status].label,
    });

    if (status === 'alert') {
      recoveryTimer = setTimeout(() => {
        set((s) =>
          s.status === 'alert'
            ? { status: s.previousStatus, statusNote: MOODS[s.previousStatus].label }
            : s
        );
      }, 2500);
    } else if (status === 'shock') {
      recoveryTimer = setTimeout(() => {
        set((s) =>
          s.status === 'shock'
            ? { status: s.previousStatus, statusNote: MOODS[s.previousStatus].label }
            : s
        );
      }, 3000);
    }
  },

  setMetrics: (partial) => set((state) => ({ ...state, ...partial })),
  setMicLevel: (micLevel) => set({ micLevel: Math.min(1, Math.max(0, micLevel)) }),
  setForceFallback: (forceFallback) => set({ forceFallback }),
  setWebglAvailable: (webglAvailable) => set({ webglAvailable }),
  incrementCanvasMounts: () => set((s) => ({ canvasMounts: s.canvasMounts + 1 })),
  triggerPulse: () => set((state) => ({ pulseKey: state.pulseKey + 1 })),

  applyRunEvent: (evt) => {
    const mapped = mapEventToCoreState(evt);
    if (mapped.status === 'alert' || mapped.status === 'shock') {
      clearRecoveryTimer();
    }

    set((state) => {
      const nextStatus = mapped.status ?? state.status;
      const prev =
        state.status !== 'alert' && state.status !== 'shock'
          ? state.status
          : state.previousStatus;
      return {
        status: nextStatus,
        previousStatus: prev,
        statusNote:
          mapped.statusNote ?? (mapped.status ? MOODS[mapped.status].label : state.statusNote),
        progress: mapped.progress ?? state.progress,
        docsAbsorbed: state.docsAbsorbed + (mapped.docsAbsorbedDelta ?? 0),
        totalDocs: mapped.totalDocs ?? state.totalDocs,
        disagreement: mapped.disagreement ?? state.disagreement,
        probability: mapped.probability ?? state.probability,
        pulseKey: mapped.pulse ? state.pulseKey + 1 : state.pulseKey,
      };
    });

    if (mapped.status === 'alert') {
      recoveryTimer = setTimeout(() => {
        set((s) =>
          s.status === 'alert'
            ? { status: s.previousStatus, statusNote: MOODS[s.previousStatus].label }
            : s
        );
      }, 2500);
    } else if (mapped.status === 'shock') {
      recoveryTimer = setTimeout(() => {
        set((s) =>
          s.status === 'shock'
            ? { status: 'researching', statusNote: MOODS.researching.label }
            : s
        );
      }, 3000);
    }
  },

  reset: () => {
    clearRecoveryTimer();
    set({
      status: 'idle',
      previousStatus: 'idle',
      statusNote: MOODS.idle.label,
      progress: 0,
      docsAbsorbed: 0,
      totalDocs: 0,
      disagreement: 0.32,
      probability: 0.5,
      micLevel: 0,
    });
  },
}));
