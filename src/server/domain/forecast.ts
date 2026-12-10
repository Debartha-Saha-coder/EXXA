import type { ForecastRecord } from '../../shared/schemas';
import { deriveDirection } from '../guards/probabilityGuard';

export interface CalibrationBucket {
  bucketLabel: string;
  rangeMin: number;
  rangeMax: number;
  count: number;
  meanPredicted: number;
  observedHitRate: number;
}

export interface ForecastScoreSummary {
  totalCount: number;
  resolvedCount: number;
  brierScore: number | null;
  directionalHitRate: number | null;
  buckets: CalibrationBucket[];
}

/**
 * Resolves a single forecast outcome and computes Brier score (Rule E5).
 */
export function resolveForecastOutcome(
  forecast: ForecastRecord,
  endPrice: number,
  endBenchmark: number
): ForecastRecord {
  const stockReturn =
    forecast.startPrice > 0 ? (endPrice - forecast.startPrice) / forecast.startPrice : 0;
  const benchReturn =
    forecast.startBenchmark > 0
      ? (endBenchmark - forecast.startBenchmark) / forecast.startBenchmark
      : 0;

  const outcome: 0 | 1 = stockReturn > benchReturn ? 1 : 0;
  const brierScore = Number(((forecast.probabilityOutperform - outcome) ** 2).toFixed(4));
  const dir = deriveDirection(forecast.probabilityOutperform);

  let hit: boolean | null = null;
  if (dir === 'outperform') hit = outcome === 1;
  else if (dir === 'underperform') hit = outcome === 0;

  return {
    ...forecast,
    resolved: true,
    endPrice: Number(endPrice.toFixed(2)),
    endBenchmark: Number(endBenchmark.toFixed(2)),
    outcome,
    brierScore,
    hit,
  };
}

/**
 * Computes overall Brier score, hit rate, and 0.1-width calibration buckets (Rule E5).
 */
export function summarizeForecastLedger(forecasts: ForecastRecord[]): ForecastScoreSummary {
  const resolved = forecasts.filter((f) => f.resolved && f.brierScore !== null && f.outcome !== null);
  const brierScore =
    resolved.length > 0
      ? Number(
          (
            resolved.reduce((acc, f) => acc + (f.brierScore ?? 0), 0) / resolved.length
          ).toFixed(4)
        )
      : null;

  const directional = resolved.filter((f) => f.hit !== null);
  const directionalHitRate =
    directional.length > 0
      ? Number(
          (directional.filter((f) => f.hit === true).length / directional.length).toFixed(4)
        )
      : null;

  const buckets: CalibrationBucket[] = [];
  for (let i = 0; i < 10; i++) {
    const rangeMin = Number((i * 0.1).toFixed(1));
    const rangeMax = Number(((i + 1) * 0.1).toFixed(1));
    const inBucket = resolved.filter((f) => {
      if (i === 9) return f.probabilityOutperform >= rangeMin && f.probabilityOutperform <= 1;
      return f.probabilityOutperform >= rangeMin && f.probabilityOutperform < rangeMax;
    });
    if (inBucket.length > 0) {
      const meanPred =
        inBucket.reduce((acc, f) => acc + f.probabilityOutperform, 0) / inBucket.length;
      const obsRate =
        inBucket.reduce((acc, f) => acc + (f.outcome ?? 0), 0) / inBucket.length;
      buckets.push({
        bucketLabel: `${Math.round(rangeMin * 100)}–${Math.round(rangeMax * 100)}%`,
        rangeMin,
        rangeMax,
        count: inBucket.length,
        meanPredicted: Number(meanPred.toFixed(3)),
        observedHitRate: Number(obsRate.toFixed(3)),
      });
    }
  }

  return {
    totalCount: forecasts.length,
    resolvedCount: resolved.length,
    brierScore,
    directionalHitRate,
    buckets,
  };
}
