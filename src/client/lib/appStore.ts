import { create } from 'zustand';
import { toast } from 'sonner';
import {
  RunEventSchema,
  LanguageSchema,
  type ReadingLevel,
  type RunEvent,
  type RunRecord,
  type SupportedLanguage,
} from '../../shared/schemas';
import type { RunDiff } from '../../server/agents/pipeline';
import { useCoreStore } from '../features/core-orb/coreStore';
import { api } from './api';

export interface AppStoreState {
  theme: 'dark' | 'light';
  language: SupportedLanguage;
  readingLevel: ReadingLevel;
  judgeDockOpen: boolean;
  commandPaletteOpen: boolean;
  activeSymbol: string;
  horizonDays: 7 | 28 | 84;
  isStreaming: boolean;
  activeStep: number;
  statusLine: string;
  events: RunEvent[];
  latestRun: RunRecord | null;
  baselineRun: RunRecord | null;
  runDiff: RunDiff | null;
  toggleTheme: () => void;
  setLanguage: (lang: SupportedLanguage) => void;
  setReadingLevel: (level: ReadingLevel) => void;
  setJudgeDockOpen: (open: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setActiveSymbol: (sym: string) => void;
  setHorizonDays: (days: 7 | 28 | 84) => void;
  runAnalysis: (params?: {
    symbol?: string;
    horizonDays?: 7 | 28 | 84;
    language?: SupportedLanguage;
    readingLevel?: ReadingLevel;
    asDiffAgainst?: string;
  }) => Promise<RunRecord | null>;
  runShock: (params: {
    type: 'real' | 'fake' | 'poison' | 'custom';
    symbol: string;
    customTitle?: string;
    customBody?: string;
    severity?: number;
  }) => Promise<RunRecord | null>;
}

const initialTheme: 'dark' | 'light' =
  typeof window !== 'undefined' && localStorage.getItem('exxa-theme') === 'light'
    ? 'light'
    : 'dark';
const storedLanguage =
  typeof window !== 'undefined' ? LanguageSchema.safeParse(localStorage.getItem('exxa-language')) : null;
const initialLanguage = storedLanguage?.success ? storedLanguage.data : 'en';

if (typeof document !== 'undefined') {
  document.documentElement.classList.toggle('dark', initialTheme === 'dark');
  document.documentElement.lang = initialLanguage;
}

let activeEventSource: EventSource | null = null;

function mapStepIndex(type: RunEvent['type']): number {
  switch (type) {
    case 'run.started':
    case 'research.doc':
    case 'research.progress':
      return 0;
    case 'shield.item':
    case 'shield.injection':
      return 1;
    case 'quant.stats':
      return 2;
    case 'debate.turn':
      return 4;
    case 'judge.verdict':
      return 5;
    case 'risk.done':
      return 6;
    case 'explain.done':
      return 7;
    case 'run.done':
      return 8;
    default:
      return 0;
  }
}

async function consumeStream(
  runId: string,
  set: (partial: Partial<AppStoreState> | ((s: AppStoreState) => Partial<AppStoreState>)) => void,
  baselineId?: string | null
): Promise<RunRecord | null> {
  if (activeEventSource) {
    activeEventSource.close();
    activeEventSource = null;
  }

  return new Promise((resolve) => {
    const es = new EventSource(`/api/runs/${encodeURIComponent(runId)}/events`);
    activeEventSource = es;

    const handleEvent = async (raw: MessageEvent) => {
      try {
        const parsed = RunEventSchema.safeParse(JSON.parse(String(raw.data)));
        if (!parsed.success) return;
        const evt = parsed.data;
        useCoreStore.getState().applyRunEvent(evt);

        if (evt.type === 'shield.injection') {
          toast.warning('Instruction found inside a document. Ignored.', {
            description: `Shield isolated ${String(evt.payload.docId ?? 'document')} before reasoning.`,
          });
        }

        set((state) => ({
          events: [...state.events, evt],
          activeStep: Math.max(state.activeStep, mapStepIndex(evt.type)),
          statusLine: useCoreStore.getState().statusNote,
        }));

        if (evt.type === 'run.done') {
          es.close();
          activeEventSource = null;
          const runRes = await api.getRun(runId);
          let diff: RunDiff | null = null;
          if (baselineId) {
            try {
              const diffRes = await api.getRunDiff(runId, baselineId);
              diff = diffRes.data;
            } catch {
              diff = null;
            }
          }
          set({
            isStreaming: false,
            activeStep: 8,
            latestRun: runRes.data,
            runDiff: diff,
            statusLine: `Completed ${runRes.data.symbol} · ${Math.round(
              runRes.data.verdict.probabilityOutperform * 100
            )}% vs NIFTY 50`,
          });
          resolve(runRes.data);
        } else if (evt.type === 'run.error') {
          es.close();
          activeEventSource = null;
          set({ isStreaming: false, statusLine: 'Pipeline encountered an error' });
          resolve(null);
        }
      } catch {
        // Ignore malformed SSE line
      }
    };

    const eventTypes: Array<RunEvent['type']> = [
      'run.started',
      'research.doc',
      'research.progress',
      'shield.item',
      'shield.injection',
      'debate.turn',
      'quant.stats',
      'judge.verdict',
      'risk.done',
      'explain.done',
      'run.error',
      'run.done',
    ];
    for (const t of eventTypes) {
      es.addEventListener(t, (e) => void handleEvent(e as MessageEvent));
    }

    es.onerror = async () => {
      es.close();
      activeEventSource = null;
      try {
        const fallbackRun = await api.getRun(runId);
        set({
          isStreaming: false,
          activeStep: 8,
          latestRun: fallbackRun.data,
        });
        resolve(fallbackRun.data);
      } catch {
        set({ isStreaming: false });
        resolve(null);
      }
    };
  });
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  theme: initialTheme,
  language: initialLanguage,
  readingLevel: 'simple',
  judgeDockOpen: false,
  commandPaletteOpen: false,
  activeSymbol: 'RELIANCE.NS',
  horizonDays: 28,
  isStreaming: false,
  activeStep: 0,
  statusLine: 'Ready to research NSE equities',
  events: [],
  latestRun: null,
  baselineRun: null,
  runDiff: null,

  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('exxa-theme', next);
      document.documentElement.classList.toggle('dark', next === 'dark');
      return { theme: next };
    }),

  setLanguage: (language) => {
    localStorage.setItem('exxa-language', language);
    document.documentElement.lang = language;
    set({ language });
  },

  setReadingLevel: (readingLevel) => set({ readingLevel }),
  setJudgeDockOpen: (judgeDockOpen) => set({ judgeDockOpen }),
  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
  setActiveSymbol: (activeSymbol) => set({ activeSymbol }),
  setHorizonDays: (horizonDays) => set({ horizonDays }),

  runAnalysis: async (params) => {
    const state = get();
    const symbol = params?.symbol ?? state.activeSymbol;
    const horizonDays = params?.horizonDays ?? state.horizonDays;
    const language = params?.language ?? state.language;
    const readingLevel = params?.readingLevel ?? state.readingLevel;
    const baselineId = params?.asDiffAgainst ?? null;

    useCoreStore.getState().reset();
    set({
      activeSymbol: symbol,
      horizonDays,
      isStreaming: true,
      activeStep: 0,
      events: [],
      runDiff: null,
      baselineRun: baselineId ? state.latestRun : null,
      statusLine: `Starting research desk for ${symbol}...`,
    });

    try {
      const res = await api.startRun({ symbol, horizonDays, language, readingLevel });
      return await consumeStream(res.data.runId, set, baselineId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to start pipeline';
      toast.error(msg);
      useCoreStore.getState().setStatus('error', msg);
      set({ isStreaming: false, statusLine: msg });
      return null;
    }
  },

  runShock: async (params) => {
    const state = get();
    useCoreStore.getState().reset();
    useCoreStore.getState().setStatus('shock', `Firing ${params.type} shock scenario...`);

    // Ensure a baseline run exists for comparison diff
    let baselineId = state.latestRun?.symbol === params.symbol ? state.latestRun.runId : null;
    if (!baselineId) {
      const baseRes = await api.startRun({
        symbol: params.symbol,
        horizonDays: state.horizonDays,
        language: state.language,
        readingLevel: state.readingLevel,
      });
      const baseRun = await consumeStream(baseRes.data.runId, set, null);
      baselineId = baseRun?.runId ?? null;
      if (baseRun) set({ baselineRun: baseRun });
    } else {
      set({ baselineRun: state.latestRun });
    }

    set({
      activeSymbol: params.symbol,
      isStreaming: true,
      activeStep: 0,
      events: [],
      runDiff: null,
      statusLine: `Injecting ${params.type} shock into ${params.symbol}...`,
    });

    try {
      const shockRes = await api.fireShock({
        type: params.type,
        symbol: params.symbol,
        horizonDays: state.horizonDays,
        language: state.language,
        customTitle: params.customTitle,
        customBody: params.customBody,
        severity: params.severity,
        baselineRunId: baselineId ?? undefined,
      });
      return await consumeStream(shockRes.data.runId, set, baselineId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Shock failed';
      toast.error(msg);
      set({ isStreaming: false, statusLine: msg });
      return null;
    }
  },
}));
