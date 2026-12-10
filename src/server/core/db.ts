import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { INDIAN_TICKERS, resolveTickerMeta } from '../../shared/tickers';
import type {
  ForecastRecord,
  OrderRecord,
  PortfolioPosition,
  ResearchDocument,
  RunRecord,
} from '../../shared/schemas';
import { PORTFOLIO_LIMITS } from '../domain/riskEngine';

const DEFAULT_STORAGE_DIR = path.resolve(process.cwd(), 'storage');
const DB_PATH = path.resolve(
  process.env.SQLITE_PATH || path.join(DEFAULT_STORAGE_DIR, 'exxa.sqlite')
);
const STORAGE_DIR = path.dirname(DB_PATH);

if (!fs.existsSync(STORAGE_DIR)) {
  fs.mkdirSync(STORAGE_DIR, { recursive: true });
}

export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS runs (
    run_id TEXT PRIMARY KEY,
    symbol TEXT NOT NULL,
    created_at TEXT NOT NULL,
    status TEXT NOT NULL,
    payload_json TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_runs_symbol ON runs(symbol, created_at DESC);

  CREATE TABLE IF NOT EXISTS feed_items (
    id TEXT PRIMARY KEY,
    symbol TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    publisher TEXT NOT NULL,
    source_type TEXT NOT NULL,
    trust_tier TEXT NOT NULL,
    url TEXT NOT NULL,
    published_at TEXT NOT NULL,
    demo INTEGER NOT NULL DEFAULT 1
  );
  CREATE INDEX IF NOT EXISTS idx_feed_symbol ON feed_items(symbol, published_at DESC);

  CREATE TABLE IF NOT EXISTS forecasts (
    id TEXT PRIMARY KEY,
    run_id TEXT,
    symbol TEXT NOT NULL,
    company_name TEXT NOT NULL,
    benchmark TEXT NOT NULL,
    horizon_days INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    resolve_at TEXT NOT NULL,
    probability_outperform REAL NOT NULL,
    direction TEXT NOT NULL,
    start_price REAL NOT NULL,
    start_benchmark REAL NOT NULL,
    resolved INTEGER NOT NULL DEFAULT 0,
    end_price REAL,
    end_benchmark REAL,
    outcome INTEGER,
    brier_score REAL,
    hit INTEGER,
    backtest_simulated INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS idx_forecasts_created ON forecasts(created_at DESC);

  CREATE TABLE IF NOT EXISTS portfolio_meta (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    cash_inr REAL NOT NULL,
    peak_nav_inr REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS positions (
    symbol TEXT PRIMARY KEY,
    company_name TEXT NOT NULL,
    sector TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    avg_price REAL NOT NULL,
    adjusted_beta REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    symbol TEXT NOT NULL,
    side TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    price REAL NOT NULL,
    value_inr REAL NOT NULL,
    status TEXT NOT NULL,
    reason TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

  CREATE TABLE IF NOT EXISTS llm_cache (
    cache_key TEXT PRIMARY KEY,
    model TEXT NOT NULL,
    response_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS kv_cache (
    cache_key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member',
    avatar_color TEXT NOT NULL DEFAULT '#4f6bff',
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
`);

export function getCachedKv<T>(key: string): T | null {
  const row = db
    .prepare('SELECT value_json, expires_at FROM kv_cache WHERE cache_key = ?')
    .get(key) as { value_json: string; expires_at: number } | undefined;
  if (!row) return null;
  if (Date.now() > row.expires_at) {
    db.prepare('DELETE FROM kv_cache WHERE cache_key = ?').run(key);
    return null;
  }
  return JSON.parse(row.value_json) as T;
}

export function setCachedKv(key: string, value: unknown, ttlSeconds: number): void {
  const expiresAt = Date.now() + ttlSeconds * 1000;
  db.prepare(
    'INSERT OR REPLACE INTO kv_cache (cache_key, value_json, expires_at) VALUES (?, ?, ?)'
  ).run(key, JSON.stringify(value), expiresAt);
}

export function getLlmCache(key: string): string | null {
  const row = db
    .prepare('SELECT response_json FROM llm_cache WHERE cache_key = ?')
    .get(key) as { response_json: string } | undefined;
  return row?.response_json ?? null;
}

export function setLlmCache(key: string, model: string, responseJson: string): void {
  db.prepare(
    'INSERT OR REPLACE INTO llm_cache (cache_key, model, response_json, created_at) VALUES (?, ?, ?, ?)'
  ).run(key, model, responseJson, new Date().toISOString());
}

export function seedDemoPortfolio(): void {
  db.exec('DELETE FROM positions; DELETE FROM orders; DELETE FROM portfolio_meta;');

  const initialHoldings = [
    { symbol: 'RELIANCE.NS', quantity: 70, avgPrice: 1245.0 },
    { symbol: 'HDFCBANK.NS', quantity: 50, avgPrice: 1690.0 },
    { symbol: 'TCS.NS', quantity: 20, avgPrice: 4050.0 },
    { symbol: 'SUNPHARMA.NS', quantity: 45, avgPrice: 1790.0 },
  ];

  let totalCost = 0;
  const insertPos = db.prepare(
    'INSERT INTO positions (symbol, company_name, sector, quantity, avg_price, adjusted_beta) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const insertOrder = db.prepare(
    'INSERT INTO orders (id, symbol, side, quantity, price, value_inr, status, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );

  for (let i = 0; i < initialHoldings.length; i++) {
    const h = initialHoldings[i]!;
    const meta = resolveTickerMeta(h.symbol);
    const value = h.quantity * h.avgPrice;
    totalCost += value;
    insertPos.run(
      meta.symbol,
      meta.companyName,
      meta.sector,
      h.quantity,
      h.avgPrice,
      Number((0.67 * meta.betaHint + 0.33).toFixed(3))
    );
    insertOrder.run(
      `seed-ord-${i + 1}`,
      meta.symbol,
      'BUY',
      h.quantity,
      h.avgPrice,
      value,
      'FILLED',
      'Initial paper portfolio allocation (Quarter-Kelly seeded)',
      new Date(Date.now() - (5 - i) * 86400_000).toISOString()
    );
  }

  const cashInr = PORTFOLIO_LIMITS.startingCapitalInr - totalCost;
  db.prepare('INSERT INTO portfolio_meta (id, cash_inr, peak_nav_inr) VALUES (1, ?, ?)').run(
    cashInr,
    PORTFOLIO_LIMITS.startingCapitalInr + 14500
  );
}

export function seedForecastLedger(): void {
  const count = (db.prepare('SELECT COUNT(*) as c FROM forecasts').get() as { c: number }).c;
  if (count > 0) return;

  const backtests: ForecastRecord[] = [
    {
      id: 'bt-1',
      runId: null,
      symbol: 'RELIANCE.NS',
      companyName: 'Reliance Industries Ltd',
      benchmark: '^NSEI',
      horizonDays: 28,
      createdAt: '2026-09-04T09:30:00Z',
      resolveAt: '2026-10-02T15:30:00Z',
      probabilityOutperform: 0.64,
      direction: 'outperform',
      startPrice: 1210.5,
      startBenchmark: 23810.0,
      resolved: true,
      endPrice: 1272.0,
      endBenchmark: 24200.0,
      outcome: 1,
      brierScore: 0.1296,
      hit: true,
      backtestSimulated: true,
    },
    {
      id: 'bt-2',
      runId: null,
      symbol: 'HDFCBANK.NS',
      companyName: 'HDFC Bank Ltd',
      benchmark: '^NSEI',
      horizonDays: 28,
      createdAt: '2026-09-10T09:30:00Z',
      resolveAt: '2026-10-08T15:30:00Z',
      probabilityOutperform: 0.59,
      direction: 'outperform',
      startPrice: 1648.0,
      startBenchmark: 23940.0,
      resolved: true,
      endPrice: 1715.0,
      endBenchmark: 24310.0,
      outcome: 1,
      brierScore: 0.1681,
      hit: true,
      backtestSimulated: true,
    },
    {
      id: 'bt-3',
      runId: null,
      symbol: 'TATAMOTORS.NS',
      companyName: 'Tata Motors Ltd',
      benchmark: '^NSEI',
      horizonDays: 28,
      createdAt: '2026-09-18T09:30:00Z',
      resolveAt: '2026-10-16T15:30:00Z',
      probabilityOutperform: 0.38,
      direction: 'underperform',
      startPrice: 912.0,
      startBenchmark: 24100.0,
      resolved: true,
      endPrice: 842.0,
      endBenchmark: 24350.0,
      outcome: 0,
      brierScore: 0.1444,
      hit: true,
      backtestSimulated: true,
    },
    {
      id: 'bt-4',
      runId: null,
      symbol: 'TCS.NS',
      companyName: 'Tata Consultancy Services Ltd',
      benchmark: '^NSEI',
      horizonDays: 28,
      createdAt: '2026-09-24T09:30:00Z',
      resolveAt: '2026-10-22T15:30:00Z',
      probabilityOutperform: 0.67,
      direction: 'outperform',
      startPrice: 4080.0,
      startBenchmark: 24250.0,
      resolved: true,
      endPrice: 4045.0,
      endBenchmark: 24480.0,
      outcome: 0,
      brierScore: 0.4489,
      hit: false,
      backtestSimulated: true,
    },
    {
      id: 'bt-5',
      runId: null,
      symbol: 'INFY.NS',
      companyName: 'Infosys Ltd',
      benchmark: '^NSEI',
      horizonDays: 28,
      createdAt: '2026-10-03T09:30:00Z',
      resolveAt: '2026-10-31T15:30:00Z',
      probabilityOutperform: 0.72,
      direction: 'outperform',
      startPrice: 1810.0,
      startBenchmark: 24150.0,
      resolved: true,
      endPrice: 1898.0,
      endBenchmark: 24390.0,
      outcome: 1,
      brierScore: 0.0784,
      hit: true,
      backtestSimulated: true,
    },
    {
      id: 'bt-6',
      runId: null,
      symbol: 'DLF.NS',
      companyName: 'DLF Ltd',
      benchmark: '^NSEI',
      horizonDays: 28,
      createdAt: '2026-10-12T09:30:00Z',
      resolveAt: '2026-11-09T15:30:00Z',
      probabilityOutperform: 0.42,
      direction: 'underperform',
      startPrice: 895.0,
      startBenchmark: 24300.0,
      resolved: true,
      endPrice: 862.0,
      endBenchmark: 24500.0,
      outcome: 0,
      brierScore: 0.1764,
      hit: true,
      backtestSimulated: true,
    },
    {
      id: 'bt-7',
      runId: null,
      symbol: 'SUNPHARMA.NS',
      companyName: 'Sun Pharmaceutical Industries Ltd',
      benchmark: '^NSEI',
      horizonDays: 28,
      createdAt: '2026-10-20T09:30:00Z',
      resolveAt: '2026-11-17T15:30:00Z',
      probabilityOutperform: 0.51,
      direction: 'neutral',
      startPrice: 1790.0,
      startBenchmark: 24410.0,
      resolved: true,
      endPrice: 1828.0,
      endBenchmark: 24560.0,
      outcome: 1,
      brierScore: 0.2401,
      hit: null,
      backtestSimulated: true,
    },
    {
      id: 'bt-8',
      runId: null,
      symbol: 'ICICIBANK.NS',
      companyName: 'ICICI Bank Ltd',
      benchmark: '^NSEI',
      horizonDays: 28,
      createdAt: '2026-11-01T09:30:00Z',
      resolveAt: '2026-11-29T15:30:00Z',
      probabilityOutperform: 0.63,
      direction: 'outperform',
      startPrice: 1278.0,
      startBenchmark: 24420.0,
      resolved: false,
      endPrice: null,
      endBenchmark: null,
      outcome: null,
      brierScore: null,
      hit: null,
      backtestSimulated: true,
    },
  ];

  const stmt = db.prepare(`
    INSERT INTO forecasts (
      id, run_id, symbol, company_name, benchmark, horizon_days, created_at, resolve_at,
      probability_outperform, direction, start_price, start_benchmark, resolved,
      end_price, end_benchmark, outcome, brier_score, hit, backtest_simulated
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const f of backtests) {
    stmt.run(
      f.id,
      f.runId,
      f.symbol,
      f.companyName,
      f.benchmark,
      f.horizonDays,
      f.createdAt,
      f.resolveAt,
      f.probabilityOutperform,
      f.direction,
      f.startPrice,
      f.startBenchmark,
      f.resolved ? 1 : 0,
      f.endPrice,
      f.endBenchmark,
      f.outcome,
      f.brierScore,
      f.hit === null ? null : f.hit ? 1 : 0,
      f.backtestSimulated ? 1 : 0
    );
  }
}

export function seedBaselineFeed(): void {
  const count = (db.prepare('SELECT COUNT(*) as c FROM feed_items').get() as { c: number }).c;
  if (count > 0) return;

  const insert = db.prepare(`
    INSERT INTO feed_items (
      id, symbol, title, body, publisher, source_type, trust_tier, url, published_at, demo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const now = Date.now();
  const baseDocs: Array<Omit<ResearchDocument, 'id'> & { id: string }> = [
    {
      id: 'feed-rel-1',
      symbol: 'RELIANCE.NS',
      title: 'Reliance Industries Q3 Consolidated Results Filing',
      body: 'Reliance Industries consolidated EBITDA rose 7.8% YoY to Rs 48,003 crore, led by Jio Platforms ARPU expansion to Rs 203.3 and steady O2C refining margins. Capital expenditure moderated sequentially as 5G rollout reached pan-India completion.',
      publisher: 'BSE Exchange Filing',
      sourceType: 'exchange_filing',
      trustTier: 'high',
      url: 'https://www.bseindia.com/stock-share-price/reliance-industries-ltd/reliance/500325/',
      publishedAt: new Date(now - 3600_000 * 6).toISOString(),
      demo: true,
    },
    {
      id: 'feed-rel-2',
      symbol: 'RELIANCE.NS',
      title: 'Reliance Retail adds 331 stores with strong festive electronics demand',
      body: 'Reliance Retail reported gross revenue growth of 11.4% YoY across grocery and consumer electronics formats. Management highlighted disciplined inventory turns and expanding digital commerce contribution.',
      publisher: 'Economic Times',
      sourceType: 'reputable_news',
      trustTier: 'medium',
      url: 'https://economictimes.indiatimes.com/markets',
      publishedAt: new Date(now - 3600_000 * 14).toISOString(),
      demo: true,
    },
    {
      id: 'feed-rel-3',
      symbol: 'RELIANCE.NS',
      title: 'O2C petrochemical spreads face seasonal Asian supply pressure',
      body: 'Downstream polymer spreads remained range-bound due to elevated regional capacity additions in East Asia, though domestic fuel retail marketing margins cushioned overall segment profitability.',
      publisher: 'Mint Research',
      sourceType: 'reputable_news',
      trustTier: 'medium',
      url: 'https://www.livemint.com/market',
      publishedAt: new Date(now - 3600_000 * 22).toISOString(),
      demo: true,
    },
    {
      id: 'feed-hdfc-1',
      symbol: 'HDFCBANK.NS',
      title: 'HDFC Bank Q3 Deposit Mobilization & LDR Update',
      body: 'HDFC Bank reported deposit growth of 15.8% YoY outpacing loan growth of 7.6% YoY, helping bring the loan-to-deposit ratio down to 98.2%. Asset quality remained resilient with gross NPA steady at 1.36%.',
      publisher: 'NSE Corporate Filing',
      sourceType: 'exchange_filing',
      trustTier: 'high',
      url: 'https://www.nseindia.com/get-quotes/equity?symbol=HDFCBANK',
      publishedAt: new Date(now - 3600_000 * 8).toISOString(),
      demo: true,
    },
    {
      id: 'feed-hdfc-2',
      symbol: 'HDFCBANK.NS',
      title: 'Private bank net interest margins stabilize on retail CASA mix',
      body: 'Analysts note HDFC Bank net interest margin held at 3.46% sequentially as higher-cost wholesale borrowings matured and retail branch additions supported granular CASA deposits.',
      publisher: 'Business Standard',
      sourceType: 'reputable_news',
      trustTier: 'medium',
      url: 'https://www.business-standard.com/markets',
      publishedAt: new Date(now - 3600_000 * 18).toISOString(),
      demo: true,
    },
    {
      id: 'feed-tcs-1',
      symbol: 'TCS.NS',
      title: 'TCS Total Contract Value reaches $10.2B in Q3 filing',
      body: 'Tata Consultancy Services signed Total Contract Value of $10.2 billion during the quarter with operating margin at 24.5%. Management noted early green shoots in North America BFSI discretionary spending.',
      publisher: 'BSE Exchange Filing',
      sourceType: 'exchange_filing',
      trustTier: 'high',
      url: 'https://www.bseindia.com/stock-share-price/tata-consultancy-services-ltd/tcs/532540/',
      publishedAt: new Date(now - 3600_000 * 10).toISOString(),
      demo: true,
    },
    {
      id: 'feed-infy-1',
      symbol: 'INFY.NS',
      title: 'Infosys raises FY25 constant-currency revenue guidance',
      body: 'Infosys raised its full-year constant-currency revenue growth guidance to 4.5%-5.0% backed by strong large-deal pipeline and AI cloud modernization wins in financial services and manufacturing.',
      publisher: 'NSE Corporate Filing',
      sourceType: 'exchange_filing',
      trustTier: 'high',
      url: 'https://www.nseindia.com/get-quotes/equity?symbol=INFY',
      publishedAt: new Date(now - 3600_000 * 12).toISOString(),
      demo: true,
    },
  ];

  for (const item of baseDocs) {
    insert.run(
      item.id,
      item.symbol,
      item.title,
      item.body,
      item.publisher,
      item.sourceType,
      item.trustTier,
      item.url,
      item.publishedAt,
      item.demo ? 1 : 0
    );
  }
}

export function initializeDatabase(): void {
  const metaCount = (db.prepare('SELECT COUNT(*) as c FROM portfolio_meta').get() as { c: number })
    .c;
  if (metaCount === 0) {
    seedDemoPortfolio();
  }
  seedForecastLedger();
  seedBaselineFeed();
}

export function getPortfolioState(): {
  cashInr: number;
  peakNavInr: number;
  positions: PortfolioPosition[];
  orders: OrderRecord[];
} {
  const meta = db
    .prepare('SELECT cash_inr, peak_nav_inr FROM portfolio_meta WHERE id = 1')
    .get() as { cash_inr: number; peak_nav_inr: number } | undefined;

  const cashInr = meta?.cash_inr ?? PORTFOLIO_LIMITS.startingCapitalInr;
  const peakNavInr = meta?.peak_nav_inr ?? PORTFOLIO_LIMITS.startingCapitalInr;

  const rawPos = db
    .prepare('SELECT symbol, company_name, sector, quantity, avg_price, adjusted_beta FROM positions')
    .all() as Array<{
    symbol: string;
    company_name: string;
    sector: string;
    quantity: number;
    avg_price: number;
    adjusted_beta: number;
  }>;

  const preliminary = rawPos.map((p) => {
    const ticker = INDIAN_TICKERS.find((t) => t.symbol === p.symbol) ?? resolveTickerMeta(p.symbol);
    const currentPrice = ticker.basePrice;
    const marketValue = p.quantity * currentPrice;
    const dayChangePct =
      ticker.prevClose > 0
        ? Number((((currentPrice - ticker.prevClose) / ticker.prevClose) * 100).toFixed(2))
        : 0;
    return {
      symbol: p.symbol,
      companyName: p.company_name,
      sector: p.sector,
      quantity: p.quantity,
      avgPrice: p.avg_price,
      currentPrice,
      dayChangePct,
      marketValue,
      unrealizedPnl: Number(((currentPrice - p.avg_price) * p.quantity).toFixed(2)),
      adjustedBeta: p.adjusted_beta,
    };
  });

  const nav = Math.max(
    1,
    cashInr + preliminary.reduce((acc, p) => acc + p.marketValue, 0)
  );
  if (nav > peakNavInr) {
    db.prepare('UPDATE portfolio_meta SET peak_nav_inr = ? WHERE id = 1').run(nav);
  }

  const positions: PortfolioPosition[] = preliminary.map((p) => ({
    ...p,
    weightPct: Number(((p.marketValue / nav) * 100).toFixed(2)),
  }));

  const rawOrders = db
    .prepare(
      'SELECT id, symbol, side, quantity, price, value_inr, status, reason, created_at FROM orders ORDER BY created_at DESC LIMIT 40'
    )
    .all() as Array<{
    id: string;
    symbol: string;
    side: 'BUY' | 'SELL';
    quantity: number;
    price: number;
    value_inr: number;
    status: 'FILLED' | 'REJECTED';
    reason: string | null;
    created_at: string;
  }>;

  const orders: OrderRecord[] = rawOrders.map((o) => ({
    id: o.id,
    symbol: o.symbol,
    side: o.side,
    quantity: o.quantity,
    price: o.price,
    valueInr: o.value_inr,
    status: o.status,
    reason: o.reason,
    createdAt: o.created_at,
  }));

  return { cashInr, peakNavInr: Math.max(peakNavInr, nav), positions, orders };
}

export function saveRunRecord(run: RunRecord): void {
  db.prepare(
    'INSERT OR REPLACE INTO runs (run_id, symbol, created_at, status, payload_json) VALUES (?, ?, ?, ?, ?)'
  ).run(run.runId, run.symbol, run.createdAt, run.status, JSON.stringify(run));
}

export function getRunRecord(runId: string): RunRecord | null {
  const row = db
    .prepare('SELECT payload_json FROM runs WHERE run_id = ?')
    .get(runId) as { payload_json: string } | undefined;
  if (!row) return null;
  return JSON.parse(row.payload_json) as RunRecord;
}

export function listRecentRuns(limit = 15): RunRecord[] {
  const rows = db
    .prepare('SELECT payload_json FROM runs ORDER BY created_at DESC LIMIT ?')
    .all(limit) as Array<{ payload_json: string }>;
  return rows.map((r) => JSON.parse(r.payload_json) as RunRecord);
}

export function resetAllDemoState(): void {
  seedDemoPortfolio();
  db.exec("DELETE FROM feed_items WHERE id LIKE 'judge-%' OR id LIKE 'shock-%';");
}
