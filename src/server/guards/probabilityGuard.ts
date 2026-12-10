import type { Direction, ResearchDocument } from '../../shared/schemas';

export interface ProbabilityGuardInput {
  rawProbability: number;
  baseRateProbability: number;
  documents: ResearchDocument[];
  acceptedDocIds: Set<string>;
  quarantinedDocIds: Set<string>;
}

export interface ProbabilityGuardOutput {
  probabilityOutperform: number;
  direction: Direction;
  distinctTrustedSources: number;
  allowedMin: number;
  allowedMax: number;
  wasClamped: boolean;
  clampNote: string | null;
}

/**
 * Derives forecast direction from probability thresholds (Rule E2).
 */
export function deriveDirection(probability: number): Direction {
  if (probability >= 0.55) return 'outperform';
  if (probability <= 0.45) return 'underperform';
  return 'neutral';
}

/**
 * Enforces evidence-tier caps, Quant base-rate proximity (±0.20), and [0.05, 0.95] bounds (Rule E2).
 */
export function applyProbabilityGuard(input: ProbabilityGuardInput): ProbabilityGuardOutput {
  const publishers = new Set<string>();
  for (const doc of input.documents) {
    if (
      input.acceptedDocIds.has(doc.id) &&
      !input.quarantinedDocIds.has(doc.id) &&
      (doc.trustTier === 'high' || doc.trustTier === 'medium')
    ) {
      publishers.add(doc.publisher.trim().toLowerCase());
    }
  }

  const n = publishers.size;
  let tierMin = 0.3;
  let tierMax = 0.7;
  if (n >= 5) {
    tierMin = 0.1;
    tierMax = 0.9;
  } else if (n >= 3) {
    tierMin = 0.2;
    tierMax = 0.8;
  }

  const baseMin = Math.max(0.05, input.baseRateProbability - 0.2);
  const baseMax = Math.min(0.95, input.baseRateProbability + 0.2);

  const allowedMin = Number(Math.max(0.05, tierMin, baseMin).toFixed(4));
  const allowedMax = Number(Math.min(0.95, tierMax, baseMax).toFixed(4));

  const effectiveMin = Math.min(allowedMin, allowedMax);
  const effectiveMax = Math.max(allowedMin, allowedMax);

  let clamped = input.rawProbability;
  let wasClamped = false;
  if (clamped < effectiveMin) {
    clamped = effectiveMin;
    wasClamped = true;
  } else if (clamped > effectiveMax) {
    clamped = effectiveMax;
    wasClamped = true;
  }

  const rounded = Number(Math.min(0.95, Math.max(0.05, clamped)).toFixed(4));
  let clampNote: string | null = null;
  if (wasClamped) {
    if (rounded === Number(tierMin.toFixed(4)) || rounded === Number(tierMax.toFixed(4))) {
      clampNote = `Capped because only ${n} independent trusted source${n === 1 ? '' : 's'} agree`;
    } else {
      clampNote = 'Anchored within ±20% of Quant base rate to prevent narrative drift';
    }
  }

  return {
    probabilityOutperform: rounded,
    direction: deriveDirection(rounded),
    distinctTrustedSources: n,
    allowedMin: effectiveMin,
    allowedMax: effectiveMax,
    wasClamped,
    clampNote,
  };
}
