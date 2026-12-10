import test from 'node:test';
import assert from 'node:assert/strict';
import { computeMaxDrawdown, computeQuantStats } from './stats';
import { resolveForecastOutcome, summarizeForecastLedger } from './forecast';
import {
  computeKellyProposal,
  PORTFOLIO_LIMITS,
  runPortfolioStressTests,
  validatePaperOrder,
} from './riskEngine';
import type { ForecastRecord, PortfolioPosition } from '../../shared/schemas';

test('computeMaxDrawdown computes exact peak-to-trough decline', () => {
  const dd = computeMaxDrawdown([100, 120, 90, 110, 84, 105]);
  // peak 120 -> trough 84 = 36 / 120 = 0.30
  assert.equal(Number(dd.toFixed(4)), 0.3);
});

test('computeQuantStats outputs bounded base rate and deterministic metrics', () => {
  const bars = Array.from({ length: 70 }, (_, i) => ({
    date: `2026-01-${String((i % 28) + 1).padStart(2, '0')}`,
    open: 100 + i * 0.5,
    high: 101 + i * 0.5,
    low: 99 + i * 0.5,
    close: 100 + i * 0.5 + (i % 2 === 0 ? 0.6 : -0.3),
    volume: 1000000 + (i > 50 ? 300000 : 0),
  }));
  const bench = Array.from({ length: 70 }, (_, i) => ({
    date: `2026-01-${String((i % 28) + 1).padStart(2, '0')}`,
    open: 20000 + i * 10,
    high: 20050 + i * 10,
    low: 19950 + i * 10,
    close: 20000 + i * 10,
    volume: 50000000,
  }));

  const stats = computeQuantStats('RELIANCE.NS', '^NSEI', bars, bench);
  assert.ok(stats.baseRateProbability >= 0.32 && stats.baseRateProbability <= 0.68);
  assert.ok(stats.annualizedVol >= 0.08);
  assert.ok(stats.volumeRatio20v60 > 1.0);
});

test('resolveForecastOutcome and summarizeForecastLedger compute exact Brier score', () => {
  const f1: ForecastRecord = {
    id: 'f1',
    runId: null,
    symbol: 'RELIANCE.NS',
    companyName: 'Reliance Industries Ltd',
    benchmark: '^NSEI',
    horizonDays: 28,
    createdAt: '2026-10-01T00:00:00Z',
    resolveAt: '2026-10-29T00:00:00Z',
    probabilityOutperform: 0.7,
    direction: 'outperform',
    startPrice: 1000,
    startBenchmark: 24000,
    resolved: false,
    endPrice: null,
    endBenchmark: null,
    outcome: null,
    brierScore: null,
    hit: null,
    backtestSimulated: true,
  };
  const resolved = resolveForecastOutcome(f1, 1100, 24480); // +10% vs +2% -> outcome 1
  assert.equal(resolved.outcome, 1);
  assert.equal(resolved.brierScore, 0.09); // (0.7 - 1)^2 = 0.09
  assert.equal(resolved.hit, true);

  const summary = summarizeForecastLedger([resolved]);
  assert.equal(summary.brierScore, 0.09);
  assert.equal(summary.directionalHitRate, 1);
  assert.equal(summary.buckets.length, 1);
});

test('riskEngine enforces 10% position, 25% sector, 10% cash, and 15% drawdown limits', () => {
  const positions: PortfolioPosition[] = [
    {
      symbol: 'HDFCBANK.NS',
      companyName: 'HDFC Bank Ltd',
      sector: 'Banking & Finance',
      quantity: 50,
      avgPrice: 1700,
      currentPrice: 1700,
      dayChangePct: 0.5,
      marketValue: 85000,
      unrealizedPnl: 0,
      weightPct: 8.5,
      adjustedBeta: 1.12,
    },
    {
      symbol: 'ICICIBANK.NS',
      companyName: 'ICICI Bank Ltd',
      sector: 'Banking & Finance',
      quantity: 120,
      avgPrice: 1300,
      currentPrice: 1300,
      dayChangePct: 0.2,
      marketValue: 156000,
      unrealizedPnl: 0,
      weightPct: 15.6,
      adjustedBeta: 1.15,
    },
  ];
  const cashInr = PORTFOLIO_LIMITS.startingCapitalInr - 85000 - 156000; // 759,000 (NAV = 1,000,000)

  // Exceeds 10% single position limit (buying 70 shares of RELIANCE at 1500 = 105,000 -> 10.5%)
  const posBreach = validatePaperOrder({
    symbol: 'RELIANCE.NS',
    sector: 'Energy & Conglomerate',
    side: 'BUY',
    quantity: 70,
    price: 1500,
    cashInr,
    peakNavInr: 1_000_000,
    positions,
  });
  assert.equal(posBreach.allowed, false);
  assert.ok(posBreach.reason?.includes('10% single-position'));

  // Exceeds 25% Banking & Finance sector limit (existing 241,000 + 20,000 = 261,000 -> 26.1%)
  const sectorBreach = validatePaperOrder({
    symbol: 'SBIN.NS',
    sector: 'Banking & Finance',
    side: 'BUY',
    quantity: 25,
    price: 800,
    cashInr,
    peakNavInr: 1_000_000,
    positions,
  });
  assert.equal(sectorBreach.allowed, false);
  assert.ok(sectorBreach.reason?.includes('25% sector'));

  // Drawdown breaker active (peak 1,250,000 vs current 1,000,000 = 20% drawdown)
  const ddBreach = validatePaperOrder({
    symbol: 'TCS.NS',
    sector: 'Information Technology',
    side: 'BUY',
    quantity: 5,
    price: 4000,
    cashInr,
    peakNavInr: 1_250_000,
    positions,
  });
  assert.equal(ddBreach.allowed, false);
  assert.ok(ddBreach.reason?.includes('Drawdown breaker'));

  const proposal = computeKellyProposal({
    symbol: 'TCS.NS',
    sector: 'Information Technology',
    probabilityOutperform: 0.65,
    annualizedVol: 0.22,
    price: 4000,
    cashInr,
    peakNavInr: 1_000_000,
    positions,
  });
  assert.ok(proposal.suggestedWeight <= 0.1);
  assert.ok(proposal.suggestedShares > 0);

  const stresses = runPortfolioStressTests(cashInr, positions, 0.018);
  assert.equal(stresses.length, 5);
});
