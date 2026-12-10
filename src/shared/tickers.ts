export interface TickerMeta {
  symbol: string;
  shortName: string;
  companyName: string;
  sector: string;
  basePrice: number;
  prevClose: number;
  volumeAvg20: number;
  volumeAvg60: number;
  betaHint: number;
  rateSensitive: boolean;
  peRatio: number;
  marketCapCr: number;
}

export const BENCHMARK_SYMBOL = '^NSEI';

export const INDIAN_TICKERS: TickerMeta[] = [
  {
    symbol: 'RELIANCE.NS',
    shortName: 'RELIANCE',
    companyName: 'Reliance Industries Ltd',
    sector: 'Energy & Conglomerate',
    basePrice: 1294.4,
    prevClose: 1279.8,
    volumeAvg20: 14200000,
    volumeAvg60: 11800000,
    betaHint: 1.08,
    rateSensitive: false,
    peRatio: 26.4,
    marketCapCr: 1752000,
  },
  {
    symbol: 'HDFCBANK.NS',
    shortName: 'HDFCBANK',
    companyName: 'HDFC Bank Ltd',
    sector: 'Banking & Finance',
    basePrice: 1742.6,
    prevClose: 1731.2,
    volumeAvg20: 16800000,
    volumeAvg60: 15200000,
    betaHint: 1.12,
    rateSensitive: true,
    peRatio: 19.8,
    marketCapCr: 1328000,
  },
  {
    symbol: 'TCS.NS',
    shortName: 'TCS',
    companyName: 'Tata Consultancy Services Ltd',
    sector: 'Information Technology',
    basePrice: 4186.5,
    prevClose: 4149.0,
    volumeAvg20: 2450000,
    volumeAvg60: 2100000,
    betaHint: 0.78,
    rateSensitive: false,
    peRatio: 30.2,
    marketCapCr: 1514000,
  },
  {
    symbol: 'INFY.NS',
    shortName: 'INFY',
    companyName: 'Infosys Ltd',
    sector: 'Information Technology',
    basePrice: 1912.3,
    prevClose: 1894.5,
    volumeAvg20: 6800000,
    volumeAvg60: 6150000,
    betaHint: 0.84,
    rateSensitive: false,
    peRatio: 28.5,
    marketCapCr: 794000,
  },
  {
    symbol: 'ICICIBANK.NS',
    shortName: 'ICICIBANK',
    companyName: 'ICICI Bank Ltd',
    sector: 'Banking & Finance',
    basePrice: 1318.9,
    prevClose: 1309.4,
    volumeAvg20: 11900000,
    volumeAvg60: 10900000,
    betaHint: 1.15,
    rateSensitive: true,
    peRatio: 19.2,
    marketCapCr: 929000,
  },
  {
    symbol: 'SBIN.NS',
    shortName: 'SBIN',
    companyName: 'State Bank of India',
    sector: 'Banking & Finance',
    basePrice: 842.75,
    prevClose: 836.1,
    volumeAvg20: 15600000,
    volumeAvg60: 13800000,
    betaHint: 1.24,
    rateSensitive: true,
    peRatio: 11.4,
    marketCapCr: 752000,
  },
  {
    symbol: 'BAJFINANCE.NS',
    shortName: 'BAJFINANCE',
    companyName: 'Bajaj Finance Ltd',
    sector: 'Banking & Finance',
    basePrice: 7184.0,
    prevClose: 7215.5,
    volumeAvg20: 1280000,
    volumeAvg60: 1120000,
    betaHint: 1.32,
    rateSensitive: true,
    peRatio: 29.6,
    marketCapCr: 444000,
  },
  {
    symbol: 'TATAMOTORS.NS',
    shortName: 'TATAMOTORS',
    companyName: 'Tata Motors Ltd',
    sector: 'Automobiles',
    basePrice: 824.3,
    prevClose: 832.1,
    volumeAvg20: 13100000,
    volumeAvg60: 11900000,
    betaHint: 1.29,
    rateSensitive: true,
    peRatio: 9.8,
    marketCapCr: 303000,
  },
  {
    symbol: 'BHARTIARTL.NS',
    shortName: 'BHARTIARTL',
    companyName: 'Bharti Airtel Ltd',
    sector: 'Telecom',
    basePrice: 1628.4,
    prevClose: 1609.0,
    volumeAvg20: 5400000,
    volumeAvg60: 4700000,
    betaHint: 0.88,
    rateSensitive: false,
    peRatio: 52.1,
    marketCapCr: 926000,
  },
  {
    symbol: 'ITC.NS',
    shortName: 'ITC',
    companyName: 'ITC Ltd',
    sector: 'Consumer Staples',
    basePrice: 478.6,
    prevClose: 475.9,
    volumeAvg20: 12400000,
    volumeAvg60: 11500000,
    betaHint: 0.65,
    rateSensitive: false,
    peRatio: 28.1,
    marketCapCr: 598000,
  },
  {
    symbol: 'LT.NS',
    shortName: 'LT',
    companyName: 'Larsen & Toubro Ltd',
    sector: 'Infrastructure',
    basePrice: 3648.0,
    prevClose: 3612.4,
    volumeAvg20: 2150000,
    volumeAvg60: 1920000,
    betaHint: 1.09,
    rateSensitive: true,
    peRatio: 35.4,
    marketCapCr: 501000,
  },
  {
    symbol: 'SUNPHARMA.NS',
    shortName: 'SUNPHARMA',
    companyName: 'Sun Pharmaceutical Industries Ltd',
    sector: 'Healthcare',
    basePrice: 1844.2,
    prevClose: 1831.0,
    volumeAvg20: 2180000,
    volumeAvg60: 1950000,
    betaHint: 0.62,
    rateSensitive: false,
    peRatio: 40.2,
    marketCapCr: 442000,
  },
  {
    symbol: 'DLF.NS',
    shortName: 'DLF',
    companyName: 'DLF Ltd',
    sector: 'Real Estate',
    basePrice: 868.5,
    prevClose: 874.2,
    volumeAvg20: 4900000,
    volumeAvg60: 4100000,
    betaHint: 1.38,
    rateSensitive: true,
    peRatio: 62.4,
    marketCapCr: 215000,
  },
];

export const MARKET_INDICES = [
  { symbol: '^NSEI', name: 'NIFTY 50', value: 24618.4, changePct: 0.64 },
  { symbol: '^BSESN', name: 'SENSEX', value: 81492.15, changePct: 0.58 },
  { symbol: '^NSEBANK', name: 'BANK NIFTY', value: 52840.7, changePct: 0.42 },
  { symbol: 'INR=X', name: 'USD / INR', value: 84.72, changePct: -0.09 },
];

export function resolveTickerMeta(input: string): TickerMeta {
  const clean = input.trim().toUpperCase();
  const found = INDIAN_TICKERS.find(
    (t) => t.symbol === clean || t.shortName === clean || t.symbol === `${clean}.NS`
  );
  if (found) return found;
  const normalized = clean.endsWith('.NS') || clean.endsWith('.BO') ? clean : `${clean}.NS`;
  return {
    symbol: normalized,
    shortName: normalized.replace(/\.(NS|BO)$/, ''),
    companyName: `${normalized.replace(/\.(NS|BO)$/, '')} (NSE)`,
    sector: 'Diversified Equities',
    basePrice: 1000,
    prevClose: 992,
    volumeAvg20: 3200000,
    volumeAvg60: 2950000,
    betaHint: 1.0,
    rateSensitive: false,
    peRatio: 24.0,
    marketCapCr: 150000,
  };
}
