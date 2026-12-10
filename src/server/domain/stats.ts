import type { QuantStats } from '../../shared/schemas';

export interface PriceBar {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

function simpleReturn(closes: number[], lookback: number): number {
  if (closes.length <= lookback) return 0;
  const end = closes[closes.length - 1] ?? 1;
  const start = closes[closes.length - 1 - lookback] ?? end;
  return start > 0 ? (end - start) / start : 0;
}

function computeDailyLogReturns(closes: number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    const prev = closes[i - 1] ?? 0;
    const curr = closes[i] ?? 0;
    if (prev > 0 && curr > 0) {
      out.push(Math.log(curr / prev));
    }
  }
  return out;
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = mean(values);
  const variance = values.reduce((acc, v) => acc + (v - avg) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

/**
 * Computes maximum drawdown as a positive fraction in [0, 1] from a price series.
 */
export function computeMaxDrawdown(closes: number[]): number {
  if (closes.length === 0) return 0;
  let peak = closes[0] ?? 0;
  let maxDd = 0;
  for (const price of closes) {
    if (price > peak) peak = price;
    if (peak > 0) {
      const dd = (peak - price) / peak;
      if (dd > maxDd) maxDd = dd;
    }
  }
  return maxDd;
}

/**
 * Computes OLS beta of stock daily returns against benchmark daily returns.
 */
export function computeOlsBeta(stockReturns: number[], benchReturns: number[]): number {
  const len = Math.min(stockReturns.length, benchReturns.length);
  if (len < 10) return 1.0;
  const xs = benchReturns.slice(-len);
  const ys = stockReturns.slice(-len);
  const mx = mean(xs);
  const my = mean(ys);

  let cov = 0;
  let varX = 0;
  for (let i = 0; i < len; i++) {
    const dx = (xs[i] ?? 0) - mx;
    const dy = (ys[i] ?? 0) - my;
    cov += dx * dy;
    varX += dx * dx;
  }
  if (varX === 0) return 1.0;
  return cov / varX;
}

/**
 * Computes 1-day 95% historical VaR (positive loss magnitude fraction).
 */
export function computeHistoricalVar95(dailyReturns: number[]): number {
  if (dailyReturns.length === 0) return 0.02;
  const sorted = [...dailyReturns].sort((a, b) => a - b);
  const idx = Math.max(0, Math.floor(sorted.length * 0.05));
  const percentile5 = sorted[idx] ?? 0;
  return Math.max(0.005, -percentile5);
}

/**
 * Full deterministic Quant statistics from price bars (Rule E4).
 */
export function computeQuantStats(
  symbol: string,
  benchmark: string,
  stockBars: PriceBar[],
  benchmarkBars: PriceBar[]
): QuantStats {
  const closes = stockBars.map((b) => b.close);
  const benchCloses = benchmarkBars.map((b) => b.close);
  const volumes = stockBars.map((b) => b.volume);

  const lastPrice = closes[closes.length - 1] ?? 1000;
  const return1w = simpleReturn(closes, 5);
  const return4w = simpleReturn(closes, 20);
  const return12w = simpleReturn(closes, 60);
  const logReturn4w = Math.log(1 + Math.max(-0.95, return4w));

  const benchReturn4w = simpleReturn(benchCloses, 20);
  const relativeStrength4w = return4w - benchReturn4w;

  const stockLogRets = computeDailyLogReturns(closes);
  const benchLogRets = computeDailyLogReturns(benchCloses);

  const annualizedVol = Math.max(0.08, stdDev(stockLogRets) * Math.sqrt(252));
  const maxDrawdown = computeMaxDrawdown(closes);
  const rawBeta = computeOlsBeta(stockLogRets, benchLogRets);
  const adjustedBeta = 0.67 * rawBeta + 0.33;

  const vol20 = mean(volumes.slice(-20));
  const vol60 = mean(volumes.slice(-60));
  const volumeRatio20v60 = vol60 > 0 ? vol20 / vol60 : 1.0;
  const var95Daily = computeHistoricalVar95(stockLogRets);

  // Base-rate probability starts at 0.50 and nudges conservatively by relative strength & vol-adjusted momentum
  const momentumZ = relativeStrength4w / Math.max(0.06, annualizedVol * Math.sqrt(20 / 252));
  const baseRateProbability = Number(
    Math.min(0.68, Math.max(0.32, 0.5 + Math.tanh(momentumZ * 0.45) * 0.14)).toFixed(4)
  );

  const signals = [
    {
      name: '4W Relative Strength vs NIFTY 50',
      reading: `${(relativeStrength4w * 100).toFixed(2)}%`,
      implication:
        relativeStrength4w >= 0
          ? 'Mild positive relative momentum versus benchmark.'
          : 'Lagging benchmark over the trailing 20 sessions.',
    },
    {
      name: 'Annualized Volatility',
      reading: `${(annualizedVol * 100).toFixed(1)}%`,
      implication:
        annualizedVol > 0.3
          ? 'Elevated dispersion widens forecast uncertainty bands.'
          : 'Contained realized volatility supports tighter sizing.',
    },
    {
      name: 'Shrunk OLS Beta',
      reading: adjustedBeta.toFixed(2),
      implication:
        adjustedBeta > 1.1
          ? 'Higher sensitivity to broad NIFTY 50 swings.'
          : 'Defensive or near-market sensitivity.',
    },
    {
      name: 'Volume Trend (20D / 60D)',
      reading: `${volumeRatio20v60.toFixed(2)}x`,
      implication:
        volumeRatio20v60 > 1.15
          ? 'Accumulation/activity above 60-day baseline.'
          : 'Normal institutional participation.',
    },
  ];

  const warnings: string[] = [];
  if (annualizedVol > 0.32) {
    warnings.push('Realized volatility exceeds 32% annualized; mean-reversion risk is elevated.');
  }
  if (maxDrawdown > 0.15) {
    warnings.push(`Trailing max drawdown of ${(maxDrawdown * 100).toFixed(1)}% highlights downside tail risk.`);
  }
  if (Math.abs(relativeStrength4w) > 0.08) {
    warnings.push('Short-term outperformance/underperformance may mean-revert.');
  }

  return {
    symbol,
    benchmark,
    lastPrice: Number(lastPrice.toFixed(2)),
    return1w: Number(return1w.toFixed(4)),
    return4w: Number(return4w.toFixed(4)),
    return12w: Number(return12w.toFixed(4)),
    logReturn4w: Number(logReturn4w.toFixed(4)),
    annualizedVol: Number(annualizedVol.toFixed(4)),
    maxDrawdown: Number(maxDrawdown.toFixed(4)),
    rawBeta: Number(rawBeta.toFixed(3)),
    adjustedBeta: Number(adjustedBeta.toFixed(3)),
    relativeStrength4w: Number(relativeStrength4w.toFixed(4)),
    volumeRatio20v60: Number(volumeRatio20v60.toFixed(3)),
    var95Daily: Number(var95Daily.toFixed(4)),
    baseRateProbability,
    signals,
    warnings,
  };
}
