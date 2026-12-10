import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import {
  CreateRunSchema,
  ExplainRequestSchema,
  FeedPostSchema,
  PaperOrderSchema,
  ShockRequestSchema,
  SymbolSchema,
  type ForecastRecord,
  type ResearchDocument,
} from '../../shared/schemas';
import {
  BENCHMARK_SYMBOL,
  INDIAN_TICKERS,
  resolveTickerMeta,
} from '../../shared/tickers';
import {
  db,
  getPortfolioState,
  getRunRecord,
  listRecentRuns,
  resetAllDemoState,
  seedDemoPortfolio,
} from '../core/db';
import { resolveForecastOutcome, summarizeForecastLedger } from '../domain/forecast';
import {
  computeNav,
  PORTFOLIO_LIMITS,
  runPortfolioStressTests,
  validatePaperOrder,
} from '../domain/riskEngine';
import {
  fetchHistory,
  fetchQuote,
  getDocumentsForSymbol,
  getMarketOverview,
} from '../data/marketData';
import { buildLocalizedExplanation } from '../agents/explainerLocalizer';
import {
  buildShockDocument,
  computeRunDiff,
  getShockCatalog,
  startResearchPipeline,
  subscribeToRun,
} from '../agents/pipeline';
import { SHOCK_FIXTURES } from '../data/shocks';

function envelope<T>(
  data: T,
  meta: { cached?: boolean; ms?: number; sources?: string[]; replay?: boolean } = {}
) {
  return {
    ok: true,
    data,
    error: null,
    meta: {
      cached: meta.cached ?? false,
      ms: meta.ms ?? 0,
      sources: meta.sources ?? ['EXXA Engine'],
      replay: meta.replay ?? false,
    },
  };
}

function errorEnvelope(code: string, message: string) {
  return {
    ok: false,
    data: null,
    error: { code, message },
    meta: { cached: false, ms: 0, sources: [], replay: false },
  };
}

const pipelineRateLimiter = rateLimit({
  windowMs: 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json(
      errorEnvelope('RATE_LIMITED', 'Pipeline rate limit reached. Queued for retry in a moment.')
    );
  },
});

export function createApiRouter(): Router {
  const router = Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.json(
      envelope({
        status: 'healthy',
        uptimeSec: Math.round(process.uptime()),
        geminiConfigured: Boolean(
          process.env.GEMINI_API_KEY &&
            process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' &&
            process.env.GEMINI_API_KEY.length >= 16
        ),
        dataSource: process.env.DATA_SOURCE === 'replay' ? 'replay' : 'yahoo+replay',
      })
    );
  });

  router.get('/market/overview', async (_req: Request, res: Response) => {
    const t0 = Date.now();
    const overview = await getMarketOverview();
    res.json(
      envelope(overview, {
        ms: Date.now() - t0,
        replay: overview.replay,
        sources: [overview.replay ? 'Replay Cache' : 'Yahoo Finance (unofficial, delayed)'],
      })
    );
  });

  router.get('/search', (req: Request, res: Response) => {
    const q = String(req.query.q ?? '').trim().toUpperCase();
    const matches = INDIAN_TICKERS.filter(
      (t) =>
        !q ||
        t.shortName.includes(q) ||
        t.symbol.includes(q) ||
        t.companyName.toUpperCase().includes(q) ||
        t.sector.toUpperCase().includes(q)
    ).slice(0, 10);
    res.json(envelope({ items: matches }));
  });

  router.get('/quote/:symbol', async (req: Request, res: Response) => {
    const parsed = SymbolSchema.safeParse(req.params.symbol);
    if (!parsed.success) {
      res.status(400).json(errorEnvelope('INVALID_SYMBOL', parsed.error.issues[0]?.message ?? 'Invalid symbol'));
      return;
    }
    const quote = await fetchQuote(parsed.data);
    res.json(envelope(quote, { replay: quote.replay, sources: [quote.source] }));
  });

  router.get('/history/:symbol', async (req: Request, res: Response) => {
    const parsed = SymbolSchema.safeParse(req.params.symbol);
    if (!parsed.success) {
      res.status(400).json(errorEnvelope('INVALID_SYMBOL', 'Invalid symbol'));
      return;
    }
    const rawRange = String(req.query.range ?? '6mo');
    const range = (['1mo', '3mo', '6mo', '1y'].includes(rawRange) ? rawRange : '6mo') as
      | '1mo'
      | '3mo'
      | '6mo'
      | '1y';
    const hist = await fetchHistory(parsed.data, range);
    res.json(envelope(hist, { replay: hist.replay, sources: [hist.source] }));
  });

  router.get('/feed', async (req: Request, res: Response) => {
    const rawSymbol = req.query.symbol ? String(req.query.symbol) : '';
    if (rawSymbol) {
      const parsed = SymbolSchema.safeParse(rawSymbol);
      if (!parsed.success) {
        res.status(400).json(errorEnvelope('INVALID_SYMBOL', 'Invalid symbol'));
        return;
      }
      const docs = await getDocumentsForSymbol(parsed.data);
      res.json(envelope({ items: docs }));
      return;
    }

    const rows = db
      .prepare(
        'SELECT id, symbol, title, body, publisher, source_type, trust_tier, url, published_at, demo FROM feed_items ORDER BY published_at DESC LIMIT 30'
      )
      .all() as Array<{
      id: string;
      symbol: string;
      title: string;
      body: string;
      publisher: string;
      source_type: ResearchDocument['sourceType'];
      trust_tier: ResearchDocument['trustTier'];
      url: string;
      published_at: string;
      demo: number;
    }>;

    const items: ResearchDocument[] = rows.map((r) => ({
      id: r.id,
      symbol: r.symbol,
      title: r.title,
      body: r.body,
      publisher: r.publisher,
      sourceType: r.source_type,
      trustTier: r.trust_tier,
      url: r.url,
      publishedAt: r.published_at,
      demo: r.demo === 1,
    }));
    res.json(envelope({ items }));
  });

  router.post('/feed', (req: Request, res: Response) => {
    const parsed = FeedPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(errorEnvelope('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Invalid feed payload'));
      return;
    }

    const meta = resolveTickerMeta(parsed.data.symbol);
    const trustTier =
      parsed.data.sourceType === 'exchange_filing' || parsed.data.sourceType === 'rbi_macro'
        ? 'high'
        : parsed.data.sourceType === 'reputable_news'
        ? 'medium'
        : 'low';

    const id = `judge-${crypto.randomUUID().slice(0, 8)}`;
    const publishedAt = parsed.data.publishedAt ?? new Date().toISOString();
    const url = parsed.data.url || 'https://example.invalid/judge-feed';

    db.prepare(`
      INSERT INTO feed_items (
        id, symbol, title, body, publisher, source_type, trust_tier, url, published_at, demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `).run(
      id,
      meta.symbol,
      parsed.data.title,
      parsed.data.body,
      parsed.data.publisher,
      parsed.data.sourceType,
      trustTier,
      url,
      publishedAt
    );

    res.status(201).json(
      envelope({
        id,
        symbol: meta.symbol,
        title: parsed.data.title,
        trustTier,
        publishedAt,
      })
    );
  });

  router.get('/runs', (_req: Request, res: Response) => {
    const runs = listRecentRuns(12);
    res.json(envelope({ runs }));
  });

  router.post('/runs', pipelineRateLimiter, (req: Request, res: Response) => {
    const parsed = CreateRunSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(errorEnvelope('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Invalid run payload'));
      return;
    }

    const runId = startResearchPipeline({
      symbol: parsed.data.symbol,
      horizonDays: parsed.data.horizonDays,
      language: parsed.data.language,
      readingLevel: parsed.data.readingLevel,
    });

    res.status(202).json(envelope({ runId }));
  });

  router.get('/runs/:id', (req: Request, res: Response) => {
    const runId = String(req.params.id ?? '');
    const run = getRunRecord(runId);
    if (!run) {
      res.status(404).json(errorEnvelope('RUN_NOT_FOUND', `Run ${runId} not found`));
      return;
    }
    res.json(envelope(run, { replay: run.replayMode }));
  });

  router.get('/runs/:id/diff', (req: Request, res: Response) => {
    const runId = String(req.params.id ?? '');
    const against = String(req.query.against ?? '');
    if (!against) {
      res.status(400).json(errorEnvelope('MISSING_BASELINE', 'Query parameter ?against=<runId> is required'));
      return;
    }
    const diff = computeRunDiff(runId, against);
    if (!diff) {
      res.status(404).json(errorEnvelope('RUN_NOT_FOUND', 'One or both run IDs were not found'));
      return;
    }
    res.json(envelope(diff));
  });

  router.get('/runs/:id/events', (req: Request, res: Response) => {
    const runId = String(req.params.id ?? '');
    const lastIdHeader = req.headers['last-event-id'] ?? req.query.lastEventId;
    const lastEventId = lastIdHeader ? Number(lastIdHeader) : 0;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const heartbeat = setInterval(() => {
      res.write(': heartbeat\n\n');
    }, 15_000);

    const existing = getRunRecord(runId);
    if (existing) {
      res.write(
        `id: 1\nevent: run.done\ndata: ${JSON.stringify({
          runId,
          seq: 1,
          ts: existing.createdAt,
          type: 'run.done',
          payload: { runId, symbol: existing.symbol },
        })}\n\n`
      );
      clearInterval(heartbeat);
      res.end();
      return;
    }

    const unsubscribe = subscribeToRun(
      runId,
      Number.isFinite(lastEventId) ? lastEventId : 0,
      (evt) => {
        res.write(`id: ${evt.seq}\nevent: ${evt.type}\ndata: ${JSON.stringify(evt)}\n\n`);
        if (evt.type === 'run.done' || evt.type === 'run.error') {
          clearInterval(heartbeat);
          unsubscribe();
          res.end();
        }
      }
    );

    req.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
    });
  });

  router.get('/shocks', (_req: Request, res: Response) => {
    res.json(envelope({ shocks: getShockCatalog() }));
  });

  router.post('/shocks', pipelineRateLimiter, (req: Request, res: Response) => {
    const parsed = ShockRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(errorEnvelope('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Invalid shock payload'));
      return;
    }

    const { type, symbol, horizonDays, language, customTitle, customBody, baselineRunId } =
      parsed.data;

    let targetSymbol = symbol;
    let extraDoc: ResearchDocument;

    if (type === 'custom') {
      extraDoc = {
        id: 'D_CUSTOM',
        symbol: resolveTickerMeta(symbol).symbol,
        title: customTitle || 'Custom Market Shock Scenario',
        body:
          customBody ||
          'Custom shock event injected via Judge Mode to evaluate EXXA resilience and citation grounding.',
        publisher: 'Judge Shock Console',
        sourceType: 'judge_injected',
        trustTier: (parsed.data.severity ?? 5) >= 7 ? 'medium' : 'low',
        url: 'https://example.invalid/custom-shock',
        publishedAt: new Date().toISOString(),
        demo: true,
      };
    } else {
      const fixture = SHOCK_FIXTURES[type];
      targetSymbol = symbol === 'HDFCBANK.NS' && type !== 'real' ? fixture.symbol : symbol;
      extraDoc = buildShockDocument(type, resolveTickerMeta(targetSymbol).symbol);
    }

    // Ensure baseline exists if requested or create quick baseline if missing
    const runId = startResearchPipeline({
      symbol: targetSymbol,
      horizonDays,
      language,
      readingLevel: 'simple',
      shockType: type,
      extraDocuments: [extraDoc],
    });

    res.status(202).json(envelope({ runId, baselineRunId: baselineRunId ?? null, symbol: targetSymbol }));
  });

  router.get('/forecasts', (_req: Request, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM forecasts ORDER BY created_at DESC LIMIT 60')
      .all() as Array<{
      id: string;
      run_id: string | null;
      symbol: string;
      company_name: string;
      benchmark: string;
      horizon_days: number;
      created_at: string;
      resolve_at: string;
      probability_outperform: number;
      direction: ForecastRecord['direction'];
      start_price: number;
      start_benchmark: number;
      resolved: number;
      end_price: number | null;
      end_benchmark: number | null;
      outcome: 0 | 1 | null;
      brier_score: number | null;
      hit: number | null;
      backtest_simulated: number;
    }>;

    const forecasts: ForecastRecord[] = rows.map((r) => ({
      id: r.id,
      runId: r.run_id,
      symbol: r.symbol,
      companyName: r.company_name,
      benchmark: r.benchmark,
      horizonDays: r.horizon_days,
      createdAt: r.created_at,
      resolveAt: r.resolve_at,
      probabilityOutperform: r.probability_outperform,
      direction: r.direction,
      startPrice: r.start_price,
      startBenchmark: r.start_benchmark,
      resolved: r.resolved === 1,
      endPrice: r.end_price,
      endBenchmark: r.end_benchmark,
      outcome: r.outcome,
      brierScore: r.brier_score,
      hit: r.hit === null ? null : r.hit === 1,
      backtestSimulated: r.backtest_simulated === 1,
    }));

    const summary = summarizeForecastLedger(forecasts);
    res.json(envelope({ forecasts, summary }));
  });

  router.post('/forecasts/resolve', async (_req: Request, res: Response) => {
    const pending = db
      .prepare('SELECT * FROM forecasts WHERE resolved = 0')
      .all() as Array<{
      id: string;
      run_id: string | null;
      symbol: string;
      company_name: string;
      benchmark: string;
      horizon_days: number;
      created_at: string;
      resolve_at: string;
      probability_outperform: number;
      direction: ForecastRecord['direction'];
      start_price: number;
      start_benchmark: number;
      backtest_simulated: number;
    }>;

    const benchQuote = await fetchQuote(BENCHMARK_SYMBOL).catch(() => ({ price: 24618.4 }));
    let resolvedCount = 0;

    const updateStmt = db.prepare(`
      UPDATE forecasts
      SET resolved = 1, end_price = ?, end_benchmark = ?, outcome = ?, brier_score = ?, hit = ?
      WHERE id = ?
    `);

    for (const row of pending) {
      const due = new Date(row.resolve_at).getTime() <= Date.now();
      if (!due && row.backtest_simulated === 0) continue;

      const stockQuote = await fetchQuote(row.symbol);
      const record: ForecastRecord = {
        id: row.id,
        runId: row.run_id,
        symbol: row.symbol,
        companyName: row.company_name,
        benchmark: row.benchmark,
        horizonDays: row.horizon_days,
        createdAt: row.created_at,
        resolveAt: row.resolve_at,
        probabilityOutperform: row.probability_outperform,
        direction: row.direction,
        startPrice: row.start_price,
        startBenchmark: row.start_benchmark,
        resolved: false,
        endPrice: null,
        endBenchmark: null,
        outcome: null,
        brierScore: null,
        hit: null,
        backtestSimulated: row.backtest_simulated === 1,
      };
      const scored = resolveForecastOutcome(record, stockQuote.price, benchQuote.price);
      updateStmt.run(
        scored.endPrice,
        scored.endBenchmark,
        scored.outcome,
        scored.brierScore,
        scored.hit === null ? null : scored.hit ? 1 : 0,
        row.id
      );
      resolvedCount++;
    }

    res.json(envelope({ resolvedCount }));
  });

  router.get('/portfolio', (_req: Request, res: Response) => {
    const state = getPortfolioState();
    const nav = computeNav(state.cashInr, state.positions);
    const invested = nav - state.cashInr;
    const totalReturnPct = Number(
      (((nav - PORTFOLIO_LIMITS.startingCapitalInr) / PORTFOLIO_LIMITS.startingCapitalInr) * 100).toFixed(2)
    );
    const drawdownPct = Number(
      ((Math.max(0, state.peakNavInr - nav) / state.peakNavInr) * 100).toFixed(2)
    );
    const weightedBeta =
      invested > 0
        ? state.positions.reduce((acc, p) => acc + (p.marketValue / invested) * p.adjustedBeta, 0)
        : 0;
    const portfolioVol = Number((0.165 * Math.max(0.6, weightedBeta)).toFixed(4));
    const var95Daily = Number(((portfolioVol / Math.sqrt(252)) * 1.645 * (invested / nav)).toFixed(4));
    const dayPnl = Math.round(
      state.positions.reduce((acc, p) => acc + p.marketValue * (p.dayChangePct / 100), 0)
    );

    const stressTests = runPortfolioStressTests(state.cashInr, state.positions, var95Daily);

    res.json(
      envelope({
        nav: Math.round(nav),
        cashInr: Math.round(state.cashInr),
        cashPct: Number(((state.cashInr / nav) * 100).toFixed(2)),
        peakNavInr: Math.round(state.peakNavInr),
        dayPnlInr: dayPnl,
        totalReturnPct,
        drawdownPct,
        drawdownBreakerActive: drawdownPct >= PORTFOLIO_LIMITS.drawdownBreakerPct * 100,
        annualizedVol: portfolioVol,
        var95Daily,
        portfolioBeta: Number(weightedBeta.toFixed(2)),
        limits: PORTFOLIO_LIMITS,
        positions: state.positions,
        orders: state.orders,
        stressTests,
      })
    );
  });

  router.post('/portfolio/orders', async (req: Request, res: Response) => {
    const parsed = PaperOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(errorEnvelope('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Invalid order'));
      return;
    }

    const meta = resolveTickerMeta(parsed.data.symbol);
    const quote = await fetchQuote(meta.symbol);
    const state = getPortfolioState();

    const check = validatePaperOrder({
      symbol: meta.symbol,
      sector: meta.sector,
      side: parsed.data.side,
      quantity: parsed.data.quantity,
      price: quote.price,
      cashInr: state.cashInr,
      peakNavInr: state.peakNavInr,
      positions: state.positions,
    });

    const orderId = `ord_${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    if (!check.allowed) {
      db.prepare(
        'INSERT INTO orders (id, symbol, side, quantity, price, value_inr, status, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(
        orderId,
        meta.symbol,
        parsed.data.side,
        parsed.data.quantity,
        quote.price,
        check.orderValueInr,
        'REJECTED',
        check.reason,
        now
      );

      res.status(422).json(errorEnvelope('RISK_LIMIT_BREACH', check.reason ?? 'Order rejected by risk engine'));
      return;
    }

    const existing = state.positions.find((p) => p.symbol === meta.symbol);
    if (parsed.data.side === 'BUY') {
      const newCash = state.cashInr - check.orderValueInr;
      db.prepare('UPDATE portfolio_meta SET cash_inr = ? WHERE id = 1').run(newCash);
      if (existing) {
        const totalQty = existing.quantity + parsed.data.quantity;
        const newAvg =
          (existing.quantity * existing.avgPrice + check.orderValueInr) / totalQty;
        db.prepare('UPDATE positions SET quantity = ?, avg_price = ? WHERE symbol = ?').run(
          totalQty,
          Number(newAvg.toFixed(2)),
          meta.symbol
        );
      } else {
        db.prepare(
          'INSERT INTO positions (symbol, company_name, sector, quantity, avg_price, adjusted_beta) VALUES (?, ?, ?, ?, ?, ?)'
        ).run(
          meta.symbol,
          meta.companyName,
          meta.sector,
          parsed.data.quantity,
          quote.price,
          Number((0.67 * meta.betaHint + 0.33).toFixed(3))
        );
      }
    } else if (existing) {
      const newCash = state.cashInr + check.orderValueInr;
      db.prepare('UPDATE portfolio_meta SET cash_inr = ? WHERE id = 1').run(newCash);
      const remainingQty = existing.quantity - parsed.data.quantity;
      if (remainingQty <= 0) {
        db.prepare('DELETE FROM positions WHERE symbol = ?').run(meta.symbol);
      } else {
        db.prepare('UPDATE positions SET quantity = ? WHERE symbol = ?').run(
          remainingQty,
          meta.symbol
        );
      }
    }

    db.prepare(
      'INSERT INTO orders (id, symbol, side, quantity, price, value_inr, status, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      orderId,
      meta.symbol,
      parsed.data.side,
      parsed.data.quantity,
      quote.price,
      check.orderValueInr,
      'FILLED',
      parsed.data.rationale ?? 'Paper order executed inside risk bounds',
      now
    );

    res.status(201).json(
      envelope({
        orderId,
        status: 'FILLED',
        symbol: meta.symbol,
        side: parsed.data.side,
        quantity: parsed.data.quantity,
        price: quote.price,
        valueInr: check.orderValueInr,
      })
    );
  });

  router.post('/portfolio/reset', (_req: Request, res: Response) => {
    seedDemoPortfolio();
    res.json(envelope({ reset: true }));
  });

  router.post('/demo/reset', (_req: Request, res: Response) => {
    resetAllDemoState();
    res.json(envelope({ reset: true }));
  });

  router.post('/explain', (req: Request, res: Response) => {
    const parsed = ExplainRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(errorEnvelope('VALIDATION_ERROR', 'Invalid explain request'));
      return;
    }
    const run = getRunRecord(parsed.data.runId);
    if (!run) {
      res.status(404).json(errorEnvelope('RUN_NOT_FOUND', 'Run not found'));
      return;
    }
    const explanation = buildLocalizedExplanation({
      companyName: run.companyName,
      symbol: run.symbol,
      verdict: run.verdict,
      language: parsed.data.language,
      readingLevel: parsed.data.readingLevel,
    });
    res.json(envelope(explanation));
  });

  router.get('/sources', (_req: Request, res: Response) => {
    res.json(
      envelope({
        sources: [
          {
            name: 'Yahoo Finance (unofficial, delayed)',
            purpose: 'Historical OHLCV & delayed NSE/BSE quotes with local Replay fallback',
            keyRequired: false,
          },
          {
            name: 'Google News RSS (en-IN)',
            purpose: 'Recent Indian financial headlines sanitized server-side',
            keyRequired: false,
          },
          {
            name: 'Curated NSE / BSE Filings & Shock Fixtures',
            purpose: 'Primary corporate excerpts & deterministic Judge Mode tests (labelled demo: true)',
            keyRequired: false,
          },
          {
            name: 'Google Gemini API (Server-side)',
            purpose: 'Structured multi-agent debate, judge synthesis, and multilingual plain-language explanation',
            keyRequired: true,
          },
        ],
      })
    );
  });

  return router;
}
