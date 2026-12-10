import type { RunEvent } from '../../../shared/schemas';

export type CoreStatus =
  | 'idle'
  | 'listening'
  | 'researching'
  | 'shield'
  | 'alert'
  | 'debating'
  | 'judging'
  | 'bullish'
  | 'bearish'
  | 'neutral'
  | 'shock'
  | 'error';

export type OrbMotionMode = 'rise' | 'fall' | 'drift' | 'orbit';

export interface Mood {
  color: string;
  crackle: number;
  speed: number;
  glow: number;
  sparks: number;
  flares: number;
  strands: number;
  hoverStrength: number;
  haze: number;
  dustSpeed: number;
  motion: OrbMotionMode;
  size: number;
  fill: number;
  label: string;
}

export const MOODS = {
  idle: {
    color: '#0c9fff',
    crackle: 0.3,
    speed: 1.0,
    glow: 0.6,
    sparks: 0.2,
    flares: 0.3,
    strands: 3,
    hoverStrength: 0.7,
    haze: 0.55,
    dustSpeed: 0.8,
    motion: 'fall',
    size: 0.72,
    fill: 0.55,
    label: 'Core standing by',
  },
  listening: {
    color: '#2fe0ff',
    crackle: 0.55,
    speed: 1.4,
    glow: 0.75,
    sparks: 0.35,
    flares: 0.45,
    strands: 4,
    hoverStrength: 1.0,
    haze: 0.65,
    dustSpeed: 1.0,
    motion: 'drift',
    size: 0.75,
    fill: 0.58,
    label: 'Core listening to query',
  },
  researching: {
    color: '#4db6ff',
    crackle: 0.7,
    speed: 1.8,
    glow: 0.85,
    sparks: 0.5,
    flares: 0.6,
    strands: 5,
    hoverStrength: 0.8,
    haze: 0.7,
    dustSpeed: 1.25,
    motion: 'rise',
    size: 0.78,
    fill: 0.6,
    label: 'Ingesting filings and market news',
  },
  shield: {
    color: '#5566ff',
    crackle: 0.6,
    speed: 1.4,
    glow: 0.8,
    sparks: 0.45,
    flares: 0.5,
    strands: 4,
    hoverStrength: 0.75,
    haze: 0.65,
    dustSpeed: 1.0,
    motion: 'orbit',
    size: 0.76,
    fill: 0.62,
    label: 'Shield scanning for rumours and injection',
  },
  alert: {
    color: '#ffc65c',
    crackle: 0.9,
    speed: 2.0,
    glow: 1.05,
    sparks: 0.8,
    flares: 1.0,
    strands: 6,
    hoverStrength: 0.9,
    haze: 0.8,
    dustSpeed: 1.4,
    motion: 'rise',
    size: 0.82,
    fill: 0.55,
    label: 'Prompt injection isolated and ignored',
  },
  debating: {
    color: '#5566ff',
    crackle: 0.7,
    speed: 1.6,
    glow: 0.85,
    sparks: 0.55,
    flares: 0.65,
    strands: 5,
    hoverStrength: 0.85,
    haze: 0.75,
    dustSpeed: 1.15,
    motion: 'orbit',
    size: 0.78,
    fill: 0.6,
    label: 'Bull, Bear, and Quant-Skeptic debating',
  },
  judging: {
    color: '#ffffff',
    crackle: 0.3,
    speed: 0.8,
    glow: 0.9,
    sparks: 0.35,
    flares: 0.45,
    strands: 4,
    hoverStrength: 0.65,
    haze: 0.6,
    dustSpeed: 0.75,
    motion: 'drift',
    size: 0.74,
    fill: 0.65,
    label: 'Judge verifying citations and anchoring odds',
  },
  bullish: {
    color: '#2ee6b6',
    crackle: 0.45,
    speed: 1.2,
    glow: 0.9,
    sparks: 0.45,
    flares: 0.55,
    strands: 4,
    hoverStrength: 0.8,
    haze: 0.7,
    dustSpeed: 1.0,
    motion: 'rise',
    size: 0.78,
    fill: 0.65,
    label: 'Verdict: Outperform edge estimated',
  },
  bearish: {
    color: '#ff6b8e',
    crackle: 0.5,
    speed: 0.9,
    glow: 0.8,
    sparks: 0.4,
    flares: 0.45,
    strands: 4,
    hoverStrength: 0.7,
    haze: 0.65,
    dustSpeed: 0.85,
    motion: 'fall',
    size: 0.72,
    fill: 0.45,
    label: 'Verdict: Underperform risk elevated',
  },
  neutral: {
    color: '#0c9fff',
    crackle: 0.32,
    speed: 1.0,
    glow: 0.65,
    sparks: 0.25,
    flares: 0.35,
    strands: 3,
    hoverStrength: 0.7,
    haze: 0.55,
    dustSpeed: 0.8,
    motion: 'drift',
    size: 0.72,
    fill: 0.55,
    label: 'Verdict: Balanced / neutral odds',
  },
  shock: {
    color: '#8ccfff',
    crackle: 1.0,
    speed: 2.2,
    glow: 1.15,
    sparks: 1.0,
    flares: 1.0,
    strands: 6,
    hoverStrength: 1.0,
    haze: 0.85,
    dustSpeed: 1.6,
    motion: 'rise',
    size: 0.85,
    fill: 0.5,
    label: 'Market shock propagating through desk',
  },
  error: {
    color: '#3a4a6b',
    crackle: 0.1,
    speed: 0.3,
    glow: 0.2,
    sparks: 0.05,
    flares: 0.1,
    strands: 2,
    hoverStrength: 0.2,
    haze: 0.3,
    dustSpeed: 0.3,
    motion: 'fall',
    size: 0.66,
    fill: 0.35,
    label: 'Pipeline fallback engaged',
  },
} satisfies Record<CoreStatus, Mood>;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  const clamped = clamp(c, 0, 1);
  return clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
      : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function rgbToHex([r, g, b]: [number, number, number]): string {
  const toHex = (c: number) =>
    Math.round(clamp(c, 0, 1) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToLinearRgb(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex);
  return [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b)];
}

export function linearRgbToHex([r, g, b]: [number, number, number]): string {
  return rgbToHex([linearToSrgb(r), linearToSrgb(g), linearToSrgb(b)]);
}

/**
 * Interpolates two hex colours in linear RGB light space so mood shifts stay natural.
 */
export function interpolateLinearRgbHex(hexA: string, hexB: string, t: number): string {
  const alpha = clamp(t, 0, 1);
  const a = hexToLinearRgb(hexA);
  const b = hexToLinearRgb(hexB);
  const mixed: [number, number, number] = [
    a[0] + (b[0] - a[0]) * alpha,
    a[1] + (b[1] - a[1]) * alpha,
    a[2] + (b[2] - a[2]) * alpha,
  ];
  return linearRgbToHex(mixed);
}

/**
 * Maps forecast probability (0.05..0.95) across bear rose -> core blue -> bull mint in linear RGB.
 */
export function probabilityToColor(probability: number): string {
  const p = clamp(probability, 0.05, 0.95);
  const BEAR_ROSE = '#ff6b8e';
  const CORE_BLUE = '#0c9fff';
  const BULL_MINT = '#2ee6b6';
  if (p <= 0.5) {
    const t = (p - 0.05) / (0.5 - 0.05);
    return interpolateLinearRgbHex(BEAR_ROSE, CORE_BLUE, t);
  }
  const t = (p - 0.5) / (0.95 - 0.5);
  return interpolateLinearRgbHex(CORE_BLUE, BULL_MINT, t);
}

export interface TargetMoodInputs {
  status: CoreStatus;
  probability: number;
  progress: number;
  disagreement: number;
  micLevel?: number;
  pulseBoost?: number;
  reducedMotion?: boolean;
}

/**
 * Pure computation mapping discrete CoreStatus + continuous pipeline metrics into CrystalizedBall props.
 */
export function computeTargetMoodProps(input: TargetMoodInputs): Mood {
  const base = MOODS[input.status];
  const prob = clamp(input.probability, 0.05, 0.95);
  const prog = clamp(input.progress, 0, 1);
  const disagree = clamp(input.disagreement, 0, 1);
  const mic = clamp(input.micLevel ?? 0, 0, 1);
  const pulse = clamp(input.pulseBoost ?? 0, 0, 1);

  const probColor = probabilityToColor(prob);
  const shouldTintByProbability =
    input.status === 'bullish' ||
    input.status === 'bearish' ||
    input.status === 'neutral' ||
    input.status === 'judging' ||
    input.status === 'debating';

  const probBlendWeight =
    input.status === 'bullish' || input.status === 'bearish' || input.status === 'neutral'
      ? 0.85
      : input.status === 'judging'
      ? 0.35
      : input.status === 'debating'
      ? 0.45
      : 0;

  const color = shouldTintByProbability
    ? interpolateLinearRgbHex(base.color, probColor, probBlendWeight)
    : base.color;

  const convictionBoost = Math.abs(prob - 0.5) * 0.7;
  const rawSpeed = base.speed + prog * 0.45 + pulse * 0.35;
  const speed = input.reducedMotion ? Math.min(0.4, rawSpeed * 0.4) : rawSpeed;
  const crackle = clamp(base.crackle + prog * 0.2 + mic * 0.45 + pulse * 0.35, 0, 1);
  const flares = clamp(base.flares + disagree * 0.3 + pulse * 0.4, 0, 1);
  const sparks = clamp(base.sparks + pulse * 0.45, 0, 1);
  const glow = clamp(base.glow + convictionBoost + pulse * 0.25, 0.15, 1.5);
  const strands =
    input.status === 'error'
      ? base.strands
      : clamp(Math.round(3 + disagree * 3 + (input.status === 'shock' || input.status === 'alert' ? 0.5 : 0)), 3, 6);

  return {
    ...base,
    color,
    speed,
    crackle,
    flares,
    sparks,
    glow,
    strands,
  };
}

/**
 * Pure table-driven mapping from SSE events to CoreStatus.
 */
export function mapEventToCoreState(evt: RunEvent): {
  status?: CoreStatus;
  progress?: number;
  docsAbsorbedDelta?: number;
  totalDocs?: number;
  disagreement?: number;
  probability?: number;
  pulse?: boolean;
  statusNote?: string;
} {
  switch (evt.type) {
    case 'run.started': {
      const shock = String(evt.payload.shockType ?? 'none');
      return {
        status: shock !== 'none' ? 'shock' : 'researching',
        progress: 0.08,
        pulse: true,
        statusNote: `Started ${String(evt.payload.symbol ?? '')}`,
      };
    }
    case 'research.doc':
      return {
        status: 'researching',
        docsAbsorbedDelta: 1,
        pulse: true,
        statusNote: `Reading ${String(evt.payload.docId ?? '')}: ${String(evt.payload.title ?? '').slice(0, 42)}`,
      };
    case 'research.progress': {
      const done = Number(evt.payload.done ?? 0);
      const total = Math.max(1, Number(evt.payload.total ?? 1));
      return {
        status: 'researching',
        totalDocs: total,
        progress: Number((0.1 + (done / total) * 0.25).toFixed(2)),
        statusNote: `${done} of ${total} documents read`,
      };
    }
    case 'shield.item':
      return {
        status: 'shield',
        progress: 0.45,
        statusNote: `Shield checked ${String(evt.payload.itemId ?? '')}: ${String(evt.payload.verdict ?? '')}`,
      };
    case 'shield.injection':
      return {
        status: 'alert',
        pulse: true,
        statusNote: `Instruction isolated in ${String(evt.payload.docId ?? '')}`,
      };
    case 'quant.stats':
      return {
        status: 'debating',
        progress: 0.52,
        statusNote: 'Quant anchoring empirical base rate',
      };
    case 'debate.turn':
      return {
        status: 'debating',
        progress: 0.68,
        disagreement: 0.55,
        statusNote: 'Bull, Bear & Quant-Skeptic debating evidence',
      };
    case 'judge.verdict': {
      const prob = Number(evt.payload.probabilityOutperform ?? 0.5);
      const disagree = Number(evt.payload.disagreementScore ?? 0.4);
      const verdictStatus: CoreStatus =
        prob >= 0.55 ? 'bullish' : prob <= 0.45 ? 'bearish' : 'neutral';
      return {
        status: verdictStatus,
        progress: 0.92,
        probability: prob,
        disagreement: disagree,
        pulse: true,
        statusNote: `Verdict: ${Math.round(prob * 100)}% vs NIFTY 50`,
      };
    }
    case 'risk.done':
    case 'explain.done':
      return { progress: 0.97 };
    case 'run.done':
      return { progress: 1 };
    case 'run.error':
      return { status: 'error', statusNote: 'Recovered with cached replay' };
    default:
      return {};
  }
}
