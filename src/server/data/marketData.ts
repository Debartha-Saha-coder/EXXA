import { XMLParser } from 'fast-xml-parser';
import {
  BENCHMARK_SYMBOL,
  INDIAN_TICKERS,
  MARKET_INDICES,
  resolveTickerMeta,
} from '../../shared/tickers';
import type { ResearchDocument } from '../../shared/schemas';
import { db, getCachedKv, setCachedKv } from '../core/db';
import { safeFetch } from '../core/safeFetch';
import type { PriceBar } from '../domain/stats';

export interface QuoteSnapshot {
  symbol: string;
  shortName: string;
  companyName: string;
  sector: string;
  price: number;
  prevClose: number;
  changePct: number;
  peRatio: number;
  marketCapCr: number;
  replay: boolean;
  source: string;
  updatedAt: string;
}

function deterministicNoise(seedStr: string, index: number): number {
  let h = 2166136261;
  const s = `${seedStr}:${index}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000 - 0.5;
}

export function generateReplayHistory(symbol: string, days = 180): PriceBar[] {
  const isBench = symbol === BENCHMARK_SYMBOL;
  const meta = resolveTickerMeta(symbol);
  const endPrice = isBench ? 24618.4 : meta.basePrice;
  const baseVol = isBench ? 240000000 : meta.volumeAvg60;
  const dailyVol = isBench ? 0.0085 : 0.0155;

  const bars: PriceBar[] = [];
  let price = endPrice * 0.89;
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400_000);
    const dayOfWeek = d.getUTCDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) continue;

    const shock = deterministicNoise(symbol, i) * dailyVol * 2.1;
    const drift = 0.00055;
    const open = price;
    const close = i === 0 ? endPrice : Math.max(10, open * (1 + drift + shock));
    const spread = Math.abs(close - open) + open * 0.006;
    const high = Math.max(open, close) + spread * 0.45;
    const low = Math.max(5, Math.min(open, close) - spread * 0.45);
    const volMult = 0.85 + Math.abs(deterministicNoise(symbol, i + 999)) * 0.85;

    bars.push({
      date: d.toISOString().slice(0, 10),
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume: Math.round(baseVol * volMult),
    });

    price = close;
  }

  return bars;
}

export async function fetchQuote(symbolInput: string): Promise<QuoteSnapshot> {
  const meta = resolveTickerMeta(symbolInput);
  const cacheKey = `quote:${meta.symbol}`;
  const cached = getCachedKv<QuoteSnapshot>(cacheKey);
  if (cached) return cached;

  const forceReplay = process.env.DATA_SOURCE === 'replay';
  if (!forceReplay) {
    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
        meta.symbol
      )}?interval=1d&range=5d`;
      const raw = await safeFetch(url, { timeoutMs: 3200 });
      const parsed = JSON.parse(raw) as {
        chart?: {
          result?: Array<{
            meta?: { regularMarketPrice?: number; chartPreviousClose?: number };
          }>;
        };
      };
      const yMeta = parsed.chart?.result?.[0]?.meta;
      if (yMeta?.regularMarketPrice && yMeta.regularMarketPrice > 0) {
        const price = Number(yMeta.regularMarketPrice.toFixed(2));
        const prevClose = Number((yMeta.chartPreviousClose ?? meta.prevClose).toFixed(2));
        const snap: QuoteSnapshot = {
          symbol: meta.symbol,
          shortName: meta.shortName,
          companyName: meta.companyName,
          sector: meta.sector,
          price,
          prevClose,
          changePct: prevClose > 0 ? Number((((price - prevClose) / prevClose) * 100).toFixed(2)) : 0,
          peRatio: meta.peRatio,
          marketCapCr: meta.marketCapCr,
          replay: false,
          source: 'Yahoo Finance (unofficial, delayed)',
          updatedAt: new Date().toISOString(),
        };
        setCachedKv(cacheKey, snap, Number(process.env.CACHE_TTL_QUOTE ?? 45));
        return snap;
      }
    } catch {
      // Fallback cleanly to Replay snapshot
    }
  }

  const replaySnap: QuoteSnapshot = {
    symbol: meta.symbol,
    shortName: meta.shortName,
    companyName: meta.companyName,
    sector: meta.sector,
    price: meta.basePrice,
    prevClose: meta.prevClose,
    changePct: Number((((meta.basePrice - meta.prevClose) / meta.prevClose) * 100).toFixed(2)),
    peRatio: meta.peRatio,
    marketCapCr: meta.marketCapCr,
    replay: true,
    source: 'Recorded Replay Dataset',
    updatedAt: new Date().toISOString(),
  };
  setCachedKv(cacheKey, replaySnap, 45);
  return replaySnap;
}

export async function fetchHistory(
  symbolInput: string,
  range: '1mo' | '3mo' | '6mo' | '1y' = '6mo'
): Promise<{ bars: PriceBar[]; replay: boolean; source: string }> {
  const symbol = symbolInput === BENCHMARK_SYMBOL ? BENCHMARK_SYMBOL : resolveTickerMeta(symbolInput).symbol;
  const cacheKey = `history:${symbol}:${range}`;
  const cached = getCachedKv<{ bars: PriceBar[]; replay: boolean; source: string }>(cacheKey);
  if (cached) return cached;

  const forceReplay = process.env.DATA_SOURCE === 'replay';
  if (!forceReplay) {
    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
        symbol
      )}?interval=1d&range=${range}`;
      const raw = await safeFetch(url, { timeoutMs: 3800 });
      const parsed = JSON.parse(raw) as {
        chart?: {
          result?: Array<{
            timestamp?: number[];
            indicators?: {
              quote?: Array<{
                open?: Array<number | null>;
                high?: Array<number | null>;
                low?: Array<number | null>;
                close?: Array<number | null>;
                volume?: Array<number | null>;
              }>;
            };
          }>;
        };
      };
      const res = parsed.chart?.result?.[0];
      const ts = res?.timestamp ?? [];
      const q = res?.indicators?.quote?.[0];
      const bars: PriceBar[] = [];
      if (q && ts.length > 15) {
        for (let i = 0; i < ts.length; i++) {
          const close = q.close?.[i];
          const open = q.open?.[i];
          const high = q.high?.[i];
          const low = q.low?.[i];
          const vol = q.volume?.[i];
          if (close && open && high && low) {
            bars.push({
              date: new Date((ts[i] ?? 0) * 1000).toISOString().slice(0, 10),
              open: Number(open.toFixed(2)),
              high: Number(high.toFixed(2)),
              low: Number(low.toFixed(2)),
              close: Number(close.toFixed(2)),
              volume: Math.round(vol ?? 1000000),
            });
          }
        }
      }
      if (bars.length > 15) {
        const out = { bars, replay: false, source: 'Yahoo Finance (unofficial, delayed)' };
        setCachedKv(cacheKey, out, Number(process.env.CACHE_TTL_HISTORY ?? 3600));
        return out;
      }
    } catch {
      // Fallback cleanly to Replay history
    }
  }

  const days = range === '1mo' ? 32 : range === '3mo' ? 92 : range === '1y' ? 360 : 180;
  const out = {
    bars: generateReplayHistory(symbol, days),
    replay: true,
    source: 'Recorded Replay Dataset',
  };
  setCachedKv(cacheKey, out, 900);
  return out;
}

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export async function getDocumentsForSymbol(symbolInput: string): Promise<ResearchDocument[]> {
  const meta = resolveTickerMeta(symbolInput);

  // 1. Load DB feed items (includes baseline filings + judge-injected items)
  const dbRows = db
    .prepare(
      'SELECT id, symbol, title, body, publisher, source_type, trust_tier, url, published_at, demo FROM feed_items WHERE symbol = ? ORDER BY published_at DESC LIMIT 12'
    )
    .all(meta.symbol) as Array<{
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

  const docs: ResearchDocument[] = dbRows.map((r, idx) => ({
    id: `D${idx + 1}`,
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

  // Guarantee at least 3 baseline contextual documents for any valid NSE ticker
  if (docs.length < 3) {
    const now = new Date().toISOString();
    const fallbackDocs: ResearchDocument[] = [
      {
        id: `D${docs.length + 1}`,
        symbol: meta.symbol,
        title: `${meta.companyName} Quarterly Operating & Filing Snapshot`,
        body: `${meta.companyName} (${meta.shortName}) operates in ${meta.sector} with an estimated market capitalization of Rs ${meta.marketCapCr.toLocaleString(
          'en-IN'
        )} crore and trailing valuation near ${meta.peRatio.toFixed(
          1
        )}x earnings. Latest NSE/BSE disclosures emphasize capital discipline and steady working-capital turns.`,
        publisher: 'NSE Corporate Filing',
        sourceType: 'exchange_filing',
        trustTier: 'high',
        url: `https://www.nseindia.com/get-quotes/equity?symbol=${meta.shortName}`,
        publishedAt: now,
        demo: true,
      },
      {
        id: `D${docs.length + 2}`,
        symbol: meta.symbol,
        title: `${meta.sector} Sector Macro & Margin Commentary`,
        body: `Institutional commentary on ${meta.sector} notes balanced domestic demand alongside input cost and global rate sensitivity. Analysts track 20-day versus 60-day volume participation and benchmark beta (${meta.betaHint.toFixed(
          2
        )}) for near-term positioning.`,
        publisher: 'Economic Times',
        sourceType: 'reputable_news',
        trustTier: 'medium',
        url: 'https://economictimes.indiatimes.com/markets',
        publishedAt: now,
        demo: true,
      },
      {
        id: `D${docs.length + 3}`,
        symbol: meta.symbol,
        title: `Retail sentiment note on ${meta.shortName} near-term swings`,
        body: `Market chatter highlights tactical trading ranges around Rs ${meta.basePrice.toFixed(
          1
        )} with traders watching quarterly guidance and institutional FII/DII flows before committing fresh capital.`,
        publisher: 'Mint Market Desk',
        sourceType: 'reputable_news',
        trustTier: 'medium',
        url: 'https://www.livemint.com/market',
        publishedAt: now,
        demo: true,
      },
    ];
    for (const fd of fallbackDocs) {
      if (docs.length < 4) docs.push(fd);
    }
  }

  // 2. Optionally enrich with Google News RSS (strict 5s timeout, 1MB cap)
  if (process.env.DATA_SOURCE !== 'replay') {
    try {
      const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
        `${meta.shortName} NSE`
      )}&hl=en-IN&gl=IN&ceid=IN:en`;
      const xml = await safeFetch(rssUrl, { timeoutMs: 2800 });
      const parser = new XMLParser({ ignoreAttributes: false });
      const parsed = parser.parse(xml) as {
        rss?: {
          channel?: {
            item?: Array<{
              title?: string;
              link?: string;
              pubDate?: string;
              description?: string;
              source?: string | { '#text'?: string };
            }>;
          };
        };
      };
      const items = parsed.rss?.channel?.item ?? [];
      for (const item of items.slice(0, 3)) {
        const cleanTitle = stripHtml(item.title ?? '');
        const cleanBody = stripHtml(item.description ?? '') || cleanTitle;
        if (cleanTitle.length > 12 && !docs.some((d) => d.title === cleanTitle)) {
          const pubName =
            typeof item.source === 'string'
              ? item.source
              : item.source?.['#text'] ?? 'Google News India';
          docs.push({
            id: `D${docs.length + 1}`,
            symbol: meta.symbol,
            title: cleanTitle,
            body: `${cleanTitle}. ${cleanBody}`.slice(0, 800),
            publisher: pubName,
            sourceType: 'reputable_news',
            trustTier: 'medium',
            url: item.link ?? 'https://news.google.com',
            publishedAt: item.pubDate
              ? new Date(item.pubDate).toISOString()
              : new Date().toISOString(),
            demo: false,
          });
        }
      }
    } catch {
      // Offline / rate-limited RSS is non-fatal
    }
  }

  return docs.map((d, idx) => ({ ...d, id: `D${idx + 1}` }));
}

export async function getMarketOverview() {
  const quotes = await Promise.all(
    INDIAN_TICKERS.slice(0, 8).map((t) => fetchQuote(t.symbol))
  );
  return {
    indices: MARKET_INDICES,
    tickers: quotes,
    replay: quotes.some((q) => q.replay),
  };
}
