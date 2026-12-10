import type {
  PortfolioPosition,
  RiskProposalItem,
  StressTestResult,
} from '../../shared/schemas';

export const PORTFOLIO_LIMITS = {
  startingCapitalInr: 1_000_000,
  maxPositionWeight: 0.1, // 10%
  maxSectorWeight: 0.25, // 25%
  minCashWeight: 0.1, // 10%
  maxPositions: 12,
  drawdownBreakerPct: 0.15, // 15%
} as const;

export const RATE_HIKE_SECTOR_SENSITIVITY: Record<string, number> = {
  'Banking & Finance': -0.045,
  'Real Estate': -0.065,
  Automobiles: -0.038,
  Infrastructure: -0.032,
  Telecom: -0.02,
  'Energy & Conglomerate': -0.015,
  'Diversified Equities': -0.02,
  'Information Technology': -0.008,
  'Consumer Staples': -0.006,
  Healthcare: -0.005,
};

export interface OrderValidationInput {
  symbol: string;
  sector: string;
  side: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  cashInr: number;
  peakNavInr: number;
  positions: PortfolioPosition[];
}

export interface OrderValidationResult {
  allowed: boolean;
  reason: string | null;
  orderValueInr: number;
  projectedNavInr: number;
}

export function computeNav(cashInr: number, positions: PortfolioPosition[]): number {
  const equityValue = positions.reduce((acc, p) => acc + p.quantity * p.currentPrice, 0);
  return Math.max(1, cashInr + equityValue);
}

/**
 * Computes quarter-Kelly, volatility-scaled, limit-clipped position proposal (Rule E6).
 */
export function computeKellyProposal(params: {
  symbol: string;
  sector: string;
  probabilityOutperform: number;
  annualizedVol: number;
  price: number;
  cashInr: number;
  peakNavInr: number;
  positions: PortfolioPosition[];
}): RiskProposalItem {
  const nav = computeNav(params.cashInr, params.positions);
  const currentDrawdown = params.peakNavInr > 0 ? (params.peakNavInr - nav) / params.peakNavInr : 0;

  if (currentDrawdown >= PORTFOLIO_LIMITS.drawdownBreakerPct) {
    return {
      symbol: params.symbol,
      sector: params.sector,
      probabilityOutperform: params.probabilityOutperform,
      suggestedWeight: 0,
      suggestedAmountInr: 0,
      suggestedShares: 0,
      rationale: 'Drawdown breaker active (>= 15% below peak NAV). All new buys are blocked.',
      blocked: true,
      blockReason: 'Drawdown breaker active (>= 15% below peak NAV)',
    };
  }

  const edge = params.probabilityOutperform - 0.5;
  if (edge <= 0) {
    return {
      symbol: params.symbol,
      sector: params.sector,
      probabilityOutperform: params.probabilityOutperform,
      suggestedWeight: 0,
      suggestedAmountInr: 0,
      suggestedShares: 0,
      rationale:
        'Forecast probability is at or below 50%, so expected relative edge is non-positive. No buy proposed.',
      blocked: false,
      blockReason: null,
    };
  }

  const kelly = 2 * params.probabilityOutperform - 1;
  const quarterKelly = 0.25 * kelly;
  const volScale = Math.min(1, 0.25 / Math.max(0.08, params.annualizedVol));
  let targetWeight = quarterKelly * volScale;

  // Clip by position cap (10%)
  const existingPos = params.positions.find((p) => p.symbol === params.symbol);
  const existingPosVal = existingPos ? existingPos.quantity * existingPos.currentPrice : 0;
  const existingPosWeight = existingPosVal / nav;
  const remainingPosHeadroom = Math.max(0, PORTFOLIO_LIMITS.maxPositionWeight - existingPosWeight);
  targetWeight = Math.min(targetWeight, remainingPosHeadroom);

  // Clip by sector cap (25%)
  const existingSectorVal = params.positions
    .filter((p) => p.sector === params.sector)
    .reduce((acc, p) => acc + p.quantity * p.currentPrice, 0);
  const remainingSectorHeadroom = Math.max(
    0,
    PORTFOLIO_LIMITS.maxSectorWeight - existingSectorVal / nav
  );
  targetWeight = Math.min(targetWeight, remainingSectorHeadroom);

  // Clip by minimum cash reserve (10%)
  const availableCashWeight = Math.max(0, params.cashInr / nav - PORTFOLIO_LIMITS.minCashWeight);
  targetWeight = Math.min(targetWeight, availableCashWeight);

  // Check max 12 positions limit
  if (!existingPos && params.positions.length >= PORTFOLIO_LIMITS.maxPositions) {
    return {
      symbol: params.symbol,
      sector: params.sector,
      probabilityOutperform: params.probabilityOutperform,
      suggestedWeight: 0,
      suggestedAmountInr: 0,
      suggestedShares: 0,
      rationale: 'Portfolio already holds the maximum of 12 distinct positions.',
      blocked: true,
      blockReason: 'Maximum 12 positions reached',
    };
  }

  const suggestedWeight = Number(Math.max(0, targetWeight).toFixed(4));
  const suggestedAmountInr = Math.round(suggestedWeight * nav);
  const suggestedShares = params.price > 0 ? Math.floor(suggestedAmountInr / params.price) : 0;

  return {
    symbol: params.symbol,
    sector: params.sector,
    probabilityOutperform: params.probabilityOutperform,
    suggestedWeight,
    suggestedAmountInr: suggestedShares * Math.round(params.price),
    suggestedShares,
    rationale: `Quarter-Kelly (${(quarterKelly * 100).toFixed(1)}%) scaled by volatility (${volScale.toFixed(2)}x) and clipped to 10% position / 25% sector / 10% cash limits.`,
    blocked: suggestedShares === 0,
    blockReason:
      suggestedShares === 0 ? 'Headroom exhausted under position, sector, or cash limit' : null,
  };
}

/**
 * Validates any paper trade strictly against all risk rules (Rule E6).
 */
export function validatePaperOrder(input: OrderValidationInput): OrderValidationResult {
  const nav = computeNav(input.cashInr, input.positions);
  const orderValueInr = input.quantity * input.price;
  const existing = input.positions.find((p) => p.symbol === input.symbol);

  if (input.quantity <= 0 || !Number.isInteger(input.quantity) || input.price <= 0) {
    return {
      allowed: false,
      reason: 'Order quantity and price must be positive.',
      orderValueInr,
      projectedNavInr: nav,
    };
  }

  if (input.side === 'SELL') {
    if (!existing || existing.quantity < input.quantity) {
      return {
        allowed: false,
        reason: `Cannot sell ${input.quantity} shares; current holding is ${existing?.quantity ?? 0}.`,
        orderValueInr,
        projectedNavInr: nav,
      };
    }
    return { allowed: true, reason: null, orderValueInr, projectedNavInr: nav };
  }

  // BUY checks
  const drawdown = input.peakNavInr > 0 ? (input.peakNavInr - nav) / input.peakNavInr : 0;
  if (drawdown >= PORTFOLIO_LIMITS.drawdownBreakerPct) {
    return {
      allowed: false,
      reason: `Drawdown breaker triggered (${(drawdown * 100).toFixed(1)}% >= 15%). New buys blocked until demo reset.`,
      orderValueInr,
      projectedNavInr: nav,
    };
  }

  if (!existing && input.positions.length >= PORTFOLIO_LIMITS.maxPositions) {
    return {
      allowed: false,
      reason: `Maximum ${PORTFOLIO_LIMITS.maxPositions} positions limit reached.`,
      orderValueInr,
      projectedNavInr: nav,
    };
  }

  const cashAfter = input.cashInr - orderValueInr;
  if (cashAfter < 0) {
    return {
      allowed: false,
      reason: `Insufficient paper cash (need ₹${orderValueInr.toLocaleString('en-IN')}, available ₹${Math.round(input.cashInr).toLocaleString('en-IN')}).`,
      orderValueInr,
      projectedNavInr: nav,
    };
  }

  if (cashAfter / nav < PORTFOLIO_LIMITS.minCashWeight - 1e-6) {
    return {
      allowed: false,
      reason: `Breaches minimum 10% cash reserve rule (projected cash ${((cashAfter / nav) * 100).toFixed(1)}%).`,
      orderValueInr,
      projectedNavInr: nav,
    };
  }

  const existingPosVal = existing ? existing.quantity * existing.currentPrice : 0;
  const projectedPosWeight = (existingPosVal + orderValueInr) / nav;
  if (projectedPosWeight > PORTFOLIO_LIMITS.maxPositionWeight + 1e-6) {
    return {
      allowed: false,
      reason: `Breaches 10% single-position limit (projected ${(projectedPosWeight * 100).toFixed(1)}%).`,
      orderValueInr,
      projectedNavInr: nav,
    };
  }

  const existingSectorVal = input.positions
    .filter((p) => p.sector === input.sector)
    .reduce((acc, p) => acc + p.quantity * p.currentPrice, 0);
  const projectedSectorWeight = (existingSectorVal + orderValueInr) / nav;
  if (projectedSectorWeight > PORTFOLIO_LIMITS.maxSectorWeight + 1e-6) {
    return {
      allowed: false,
      reason: `Breaches 25% sector concentration limit for ${input.sector} (projected ${(projectedSectorWeight * 100).toFixed(1)}%).`,
      orderValueInr,
      projectedNavInr: nav,
    };
  }

  return { allowed: true, reason: null, orderValueInr, projectedNavInr: nav };
}

/**
 * Runs the 5 deterministic stress test scenarios on the current paper portfolio (Rule E7).
 */
export function runPortfolioStressTests(
  cashInr: number,
  positions: PortfolioPosition[],
  portfolioVar95: number
): StressTestResult[] {
  const nav = computeNav(cashInr, positions);

  // 1. NIFTY -10%
  const niftyLoss = positions.reduce(
    (acc, p) => acc + p.marketValue * p.adjustedBeta * -0.1,
    0
  );

  // 2. Rate hike +50 bps (illustrative sector sensitivities)
  const rateLoss = positions.reduce((acc, p) => {
    const sens = RATE_HIKE_SECTOR_SENSITIVITY[p.sector] ?? -0.02;
    return acc + p.marketValue * sens;
  }, 0);

  // 3. Largest sector -20%
  const sectorTotals = new Map<string, number>();
  for (const p of positions) {
    sectorTotals.set(p.sector, (sectorTotals.get(p.sector) ?? 0) + p.marketValue);
  }
  let topSector = 'None';
  let topSectorVal = 0;
  for (const [sec, val] of sectorTotals.entries()) {
    if (val > topSectorVal) {
      topSector = sec;
      topSectorVal = val;
    }
  }
  const sectorCrashLoss = topSectorVal * -0.2;

  // 4. Largest single name gaps -15%
  const sortedByVal = [...positions].sort((a, b) => b.marketValue - a.marketValue);
  const topPosition = sortedByVal[0];
  const topNameLoss = topPosition ? topPosition.marketValue * -0.15 : 0;

  // 5. Volatility x2 (VaR doubles)
  const doubledVarLoss = -nav * Math.min(0.45, portfolioVar95 * 2);

  const checkDrawdownBreach = (loss: number) =>
    Math.abs(loss) / nav >= PORTFOLIO_LIMITS.drawdownBreakerPct
      ? 'Would trigger 15% drawdown breaker'
      : null;

  return [
    {
      id: 'nifty-10',
      name: 'NIFTY 50 drops −10%',
      assumptionLabel: 'Illustrative beta-weighted shock (adjusted OLS beta × −10%)',
      pnlInr: Math.round(niftyLoss),
      pnlPct: Number(((niftyLoss / nav) * 100).toFixed(2)),
      limitBreached: checkDrawdownBreach(niftyLoss),
      mitigation: 'Maintain >= 10% cash buffer and cap high-beta cyclical exposure.',
    },
    {
      id: 'rate-50bps',
      name: 'RBI Rate Hike +50 bps',
      assumptionLabel: 'Illustrative assumptions: Banks/Realty/Autos −3.8% to −6.5%, IT/Pharma −0.5% to −0.8%',
      pnlInr: Math.round(rateLoss),
      pnlPct: Number(((rateLoss / nav) * 100).toFixed(2)),
      limitBreached: checkDrawdownBreach(rateLoss),
      mitigation: 'Balance rate-sensitive financials with defensive IT and Healthcare names.',
    },
    {
      id: 'sector-20',
      name: `Largest Sector (${topSector}) −20%`,
      assumptionLabel: 'Illustrative single-sector tail event (−20% sector shock)',
      pnlInr: Math.round(sectorCrashLoss),
      pnlPct: Number(((sectorCrashLoss / nav) * 100).toFixed(2)),
      limitBreached:
        topSectorVal / nav > PORTFOLIO_LIMITS.maxSectorWeight
          ? 'Sector weight exceeds 25% cap'
          : checkDrawdownBreach(sectorCrashLoss),
      mitigation: 'Strict 25% sector ceiling limits total NAV damage under 5%.',
    },
    {
      id: 'name-15',
      name: `Largest Holding (${topPosition?.symbol ?? 'None'}) gaps −15%`,
      assumptionLabel: 'Illustrative overnight earnings/governance gap (−15%)',
      pnlInr: Math.round(topNameLoss),
      pnlPct: Number(((topNameLoss / nav) * 100).toFixed(2)),
      limitBreached: checkDrawdownBreach(topNameLoss),
      mitigation: 'Strict 10% position cap contains single-stock gap impact to <= 1.5% of NAV.',
    },
    {
      id: 'vol-2x',
      name: 'Market Volatility ×2',
      assumptionLabel: 'Illustrative volatility regime shift (1-day 95% historical VaR × 2)',
      pnlInr: Math.round(doubledVarLoss),
      pnlPct: Number(((doubledVarLoss / nav) * 100).toFixed(2)),
      limitBreached: checkDrawdownBreach(doubledVarLoss),
      mitigation: 'Volatility-scaled Quarter-Kelly automatically trims new position sizes.',
    },
  ];
}
