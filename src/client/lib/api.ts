import type {
  ExplainOutput,
  ForecastRecord,
  OrderRecord,
  PortfolioPosition,
  ReadingLevel,
  ResearchDocument,
  RunRecord,
  StressTestResult,
  SupportedLanguage,
} from '../../shared/schemas';
import type { TickerMeta } from '../../shared/tickers';
import type { PriceBar } from '../../server/domain/stats';
import type { ForecastScoreSummary } from '../../server/domain/forecast';
import type { RunDiff } from '../../server/agents/pipeline';
import type { QuoteSnapshot } from '../../server/data/marketData';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export interface ApiEnvelope<T> {
  ok: boolean;
  data: T;
  error: { code: string; message: string } | null;
  meta: {
    cached: boolean;
    ms: number;
    sources: string[];
    replay: boolean;
  };
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'member' | 'judge';
  avatarColor: string;
  createdAt: string;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<ApiEnvelope<T>> {
  const res = await fetch(`${API_BASE_URL}${url}`, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-EXXA-CSRF': 'exxa-client',
      ...(init?.headers ?? {}),
    },
  });
  const body = (await res.json()) as ApiEnvelope<T>;
  if (!res.ok || !body.ok) {
    throw new Error(body.error?.message || `Request failed (${res.status})`);
  }
  return body;
}

export const api = {
  getMarketOverview: () =>
    requestJson<{
      indices: Array<{ symbol: string; name: string; value: number; changePct: number }>;
      tickers: QuoteSnapshot[];
      replay: boolean;
    }>('/api/market/overview'),

  searchTickers: (q: string) =>
    requestJson<{ items: TickerMeta[] }>(`/api/search?q=${encodeURIComponent(q)}`),

  getQuote: (symbol: string) =>
    requestJson<QuoteSnapshot>(`/api/quote/${encodeURIComponent(symbol)}`),

  getHistory: (symbol: string, range: '1mo' | '3mo' | '6mo' | '1y' = '6mo') =>
    requestJson<{ bars: PriceBar[]; replay: boolean; source: string }>(
      `/api/history/${encodeURIComponent(symbol)}?range=${range}`
    ),

  getFeed: (symbol?: string) =>
    requestJson<{ items: ResearchDocument[] }>(
      symbol ? `/api/feed?symbol=${encodeURIComponent(symbol)}` : '/api/feed'
    ),

  postFeedItem: (payload: {
    symbol: string;
    title: string;
    body: string;
    sourceType: ResearchDocument['sourceType'];
    publisher?: string;
    url?: string;
  }) =>
    requestJson<{ id: string; symbol: string; title: string; trustTier: string }>('/api/feed', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  startRun: (payload: {
    symbol: string;
    horizonDays: 7 | 28 | 84;
    language: SupportedLanguage;
    readingLevel: ReadingLevel;
  }) =>
    requestJson<{ runId: string }>('/api/runs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getRun: (runId: string) => requestJson<RunRecord>(`/api/runs/${encodeURIComponent(runId)}`),

  listRuns: () => requestJson<{ runs: RunRecord[] }>('/api/runs'),

  getRunDiff: (runId: string, against: string) =>
    requestJson<RunDiff>(
      `/api/runs/${encodeURIComponent(runId)}/diff?against=${encodeURIComponent(against)}`
    ),

  getShocks: () =>
    requestJson<{
      shocks: Array<{
        id: 'real' | 'fake' | 'poison';
        label: string;
        description: string;
        symbol: string;
        expectedOutcome: string;
        demo: boolean;
      }>;
    }>('/api/shocks'),

  fireShock: (payload: {
    type: 'real' | 'fake' | 'poison' | 'custom';
    symbol: string;
    horizonDays: 7 | 28 | 84;
    language: SupportedLanguage;
    customTitle?: string;
    customBody?: string;
    severity?: number;
    baselineRunId?: string;
  }) =>
    requestJson<{ runId: string; baselineRunId: string | null; symbol: string }>('/api/shocks', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getForecasts: () =>
    requestJson<{ forecasts: ForecastRecord[]; summary: ForecastScoreSummary }>('/api/forecasts'),

  resolveForecasts: () =>
    requestJson<{ resolvedCount: number }>('/api/forecasts/resolve', {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  getPortfolio: () =>
    requestJson<{
      nav: number;
      cashInr: number;
      cashPct: number;
      peakNavInr: number;
      dayPnlInr: number;
      totalReturnPct: number;
      drawdownPct: number;
      drawdownBreakerActive: boolean;
      annualizedVol: number;
      var95Daily: number;
      portfolioBeta: number;
      limits: {
        startingCapitalInr: number;
        maxPositionWeight: number;
        maxSectorWeight: number;
        minCashWeight: number;
        maxPositions: number;
        drawdownBreakerPct: number;
      };
      positions: PortfolioPosition[];
      orders: OrderRecord[];
      stressTests: StressTestResult[];
    }>('/api/portfolio'),

  placePaperOrder: (payload: {
    symbol: string;
    side: 'BUY' | 'SELL';
    quantity: number;
    rationale?: string;
  }) =>
    requestJson<{
      orderId: string;
      status: string;
      symbol: string;
      side: 'BUY' | 'SELL';
      quantity: number;
      price: number;
      valueInr: number;
    }>('/api/portfolio/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resetPortfolio: () =>
    requestJson<{ reset: boolean }>('/api/portfolio/reset', {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  resetDemo: () =>
    requestJson<{ reset: boolean }>('/api/demo/reset', {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  explainRun: (payload: {
    runId: string;
    language: SupportedLanguage;
    readingLevel: ReadingLevel;
  }) =>
    requestJson<ExplainOutput>('/api/explain', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getSources: () =>
    requestJson<{
      sources: Array<{ name: string; purpose: string; keyRequired: boolean }>;
    }>('/api/sources'),

  authMe: () => requestJson<{ user: AuthUser | null }>('/api/auth/me'),

  authSignUp: (payload: { name: string; email: string; password: string }) =>
    requestJson<{ user: AuthUser }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  authSignIn: (payload: { email: string; password: string }) =>
    requestJson<{ user: AuthUser }>('/api/auth/signin', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  authJudgeGuest: (label?: string) =>
    requestJson<{ user: AuthUser }>('/api/auth/judge-guest', {
      method: 'POST',
      body: JSON.stringify({ label }),
    }),

  authForgotPassword: (email: string) =>
    requestJson<{ sent: boolean; message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  authUpdateProfile: (name: string) =>
    requestJson<{ user: AuthUser }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    }),

  authSignOut: () =>
    requestJson<{ signedOut: boolean }>('/api/auth/signout', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
};
