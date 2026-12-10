import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import {
  AlertOctagon,
  Briefcase,
  RotateCcw,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { INDIAN_TICKERS } from '../../shared/tickers';
import type { OrderRecord, PortfolioPosition, StressTestResult } from '../../shared/schemas';
import { api } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { SelectField } from '../components/ui/SelectField';
import { fadeRise } from '../motion/presets';

interface PortfolioPayload {
  nav: number;
  cashInr: number;
  cashPct: number;
  peakNavInr: number;
  dayPnlInr: number;
  totalReturnPct: number;
  drawdownPct: number;
  drawdownBreakerActive: boolean;
  annualizedVol: number;
  var95Daily: number;
  portfolioBeta: number;
  limits: {
    startingCapitalInr: number;
    maxPositionWeight: number;
    maxSectorWeight: number;
    minCashWeight: number;
    maxPositions: number;
    drawdownBreakerPct: number;
  };
  positions: PortfolioPosition[];
  orders: OrderRecord[];
  stressTests: StressTestResult[];
}

export function PortfolioPage() {
  const t = useI18n();
  const [data, setData] = useState<PortfolioPayload | null>(null);
  const [symbol, setSymbol] = useState('RELIANCE.NS');
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [quantity, setQuantity] = useState('10');
  const [submitting, setSubmitting] = useState(false);
  const [rejectShakeKey, setRejectShakeKey] = useState(0);
  const [rejectReason, setRejectReason] = useState<string | null>(null);

  const load = () => {
    void api.getPortfolio().then((res) => setData(res.data));
  };

  useEffect(() => {
    load();
  }, []);

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      toast.error('Quantity must be a positive whole number.');
      return;
    }
    setSubmitting(true);
    setRejectReason(null);
    try {
      const res = await api.placePaperOrder({ symbol, side, quantity: qty });
      toast.success(
        `Paper ${res.data.side} filled: ${res.data.quantity} × ${res.data.symbol} @ ₹${res.data.price.toFixed(
          1
        )}`
      );
      load();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Order rejected by risk engine';
      setRejectReason(msg);
      setRejectShakeKey((k) => k + 1);
      toast.error(msg);
      load();
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async () => {
    await api.resetPortfolio();
    setRejectReason(null);
    toast.success('Paper portfolio reset to ₹10,00,000 demo allocation.');
    load();
  };

  if (!data) {
    return (
      <GlassCard>
        <p className="text-sm text-[var(--tx-3)]">Loading paper portfolio & risk engine...</p>
      </GlassCard>
    );
  }

  const sectorMap = new Map<string, number>();
  for (const p of data.positions) {
    sectorMap.set(p.sector, (sectorMap.get(p.sector) ?? 0) + p.weightPct);
  }
  const sectors = Array.from(sectorMap.entries()).sort((a, b) => b[1] - a[1]);
  const maxPosWeight = Math.max(0, ...data.positions.map((p) => p.weightPct));
  const maxSectorWeight = Math.max(0, ...sectors.map(([, w]) => w));

  return (
    <motion.div initial="initial" animate="animate" variants={fadeRise} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tx-1)]">
            {t('Paper Portfolio & Risk Engine')}
          </h1>
          <p className="text-sm text-[var(--tx-2)]">
            ₹10,00,000 simulated capital · Long-only · Server-enforced limits & stress tests
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={handleReset} iconLeft={<RotateCcw className="h-3.5 w-3.5" />}>
          Reset Paper Portfolio
        </Button>
      </div>

      {data.drawdownBreakerActive && (
        <GlassCard className="border-rose-400/50 bg-rose-500/12 flex items-center gap-3 text-sm text-[var(--bear)]">
          <AlertOctagon className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>
            Drawdown circuit breaker active (&gt;=15% below peak NAV). All new BUY orders are blocked until reset.
          </span>
        </GlassCard>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch" data-card-row="true">
        {[
          { label: 'Paper NAV', value: `₹${data.nav.toLocaleString('en-IN')}`, sub: `Peak ₹${data.peakNavInr.toLocaleString('en-IN')}` },
          {
            label: 'Day P&L',
            value: `${data.dayPnlInr >= 0 ? '+' : ''}₹${data.dayPnlInr.toLocaleString('en-IN')}`,
            sub: `Total ${data.totalReturnPct >= 0 ? '+' : ''}${data.totalReturnPct}%`,
            tone: data.dayPnlInr >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]',
          },
          { label: 'Cash Reserve', value: `${data.cashPct}%`, sub: `₹${data.cashInr.toLocaleString('en-IN')} (Min 10%)` },
          {
            label: '1D 95% VaR / Beta',
            value: `${(data.var95Daily * 100).toFixed(2)}%`,
            sub: `Beta ${data.portfolioBeta} · Vol ${(data.annualizedVol * 100).toFixed(1)}%`,
          },
        ].map((kpi) => (
          <GlassCard key={kpi.label} padding="sm" className="flex flex-col justify-between gap-1">
            <span className="text-xs text-[var(--tx-3)]">{kpi.label}</span>
            <span className={`font-mono text-xl font-bold tabular-nums ${kpi.tone ?? 'text-[var(--tx-1)]'}`}>
              {kpi.value}
            </span>
            <span className="font-mono text-[11px] text-[var(--tx-3)] tabular-nums">{kpi.sub}</span>
          </GlassCard>
        ))}
      </div>

      {/* Risk Limit Gauges + Paper Trade Ticket */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <GlassCard className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
              Hard Risk Limit Gauges
            </h2>
            <span className="inline-flex items-center gap-1 text-xs text-[var(--bull)]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Enforced server-side</span>
            </span>
          </div>

          <div className="space-y-3.5 text-xs">
            {[
              { label: 'Max Single Position', current: maxPosWeight, limit: 10, unit: '%' },
              { label: 'Max Sector Exposure', current: maxSectorWeight, limit: 25, unit: '%' },
              { label: 'Current Drawdown vs Peak', current: data.drawdownPct, limit: 15, unit: '%' },
              { label: 'Position Count', current: data.positions.length, limit: 12, unit: '' },
            ].map((g) => {
              const pct = Math.min(100, (g.current / g.limit) * 100);
              const color = pct >= 90 ? 'var(--bear)' : pct >= 70 ? 'var(--warn)' : 'var(--bull)';
              return (
                <div key={g.label} className="space-y-1">
                  <div className="flex justify-between font-mono tabular-nums">
                    <span className="text-[var(--tx-2)] font-sans">{g.label}</span>
                    <span className="text-[var(--tx-1)]">
                      {g.current.toFixed(g.unit ? 1 : 0)}
                      {g.unit} / {g.limit}
                      {g.unit}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-2)]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[var(--glass-border)] space-y-2">
            <div className="text-xs font-semibold text-[var(--tx-2)]">Sector Allocation</div>
            <div className="flex flex-wrap gap-3 text-xs font-mono tabular-nums">
              {sectors.map(([sec, w]) => (
                <span key={sec} className="text-[var(--tx-1)]">
                  {sec}: <strong className="text-sky-400">{w.toFixed(1)}%</strong>
                </span>
              ))}
            </div>
          </div>
        </GlassCard>

        {/* Paper Order Ticket with Reject Shake */}
        <motion.div
          key={rejectShakeKey}
          animate={rejectShakeKey > 0 ? { x: [0, -8, 8, -6, 6, 0] } : undefined}
          transition={{ duration: 0.38 }}
          className="lg:col-span-5"
        >
          <GlassCard className="h-full flex flex-col justify-between gap-4">
            <form onSubmit={handleOrder} className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
                  Paper Order Ticket
                </h2>
                <span className="font-mono text-[11px] text-sky-400">
                  Paper trade. No real money.
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(['BUY', 'SELL'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSide(s)}
                    className={`min-h-[40px] rounded-xl font-mono text-xs font-bold cursor-pointer transition-colors ${
                      side === s
                        ? s === 'BUY'
                          ? 'bg-emerald-500/20 text-[var(--bull)] border border-emerald-400/50'
                          : 'bg-rose-500/20 text-[var(--bear)] border border-rose-400/50'
                        : 'border border-[var(--glass-border)] text-[var(--tx-2)]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div>
                <label htmlFor="order-symbol" className="block text-xs text-[var(--tx-2)] mb-1">
                  NSE Symbol
                </label>
                <SelectField
                  id="order-symbol"
                  ariaLabel="NSE Symbol"
                  value={symbol}
                  onValueChange={setSymbol}
                  options={INDIAN_TICKERS.map((t) => ({
                    value: t.symbol,
                    label: `${t.shortName} (₹${t.basePrice.toFixed(1)})`,
                  }))}
                  className="w-full"
                />
              </div>

              <div>
                <label htmlFor="order-qty" className="block text-xs text-[var(--tx-2)] mb-1">
                  Quantity (Shares)
                </label>
                <input
                  id="order-qty"
                  type="number"
                  min={1}
                  max={50000}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--bg-2)] px-3 py-2 font-mono text-sm text-[var(--tx-1)]"
                />
              </div>

              {rejectReason && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-400/40 bg-rose-500/12 p-3 text-xs text-[var(--bear)]"
                >
                  Rejected: {rejectReason}
                </div>
              )}

              <Button type="submit" loading={submitting} className="w-full" iconLeft={<Briefcase className="h-4 w-4" />}>
                Submit Paper {side} Order
              </Button>
            </form>
          </GlassCard>
        </motion.div>
      </div>

      {/* Positions Table (Desktop) / Stacked Cards (Mobile) */}
      <GlassCard className="space-y-4">
        <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
          Current Paper Holdings ({data.positions.length})
        </h2>

        {/* Mobile Stacked Cards */}
        <div className="grid grid-cols-1 gap-3 md:hidden">
          {data.positions.map((p) => (
            <div
              key={p.symbol}
              className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-2)]/50 p-3.5 text-xs space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-sky-400">{p.symbol}</span>
                <span className="font-mono font-semibold text-[var(--tx-1)] tabular-nums">
                  {p.weightPct.toFixed(1)}% weight
                </span>
              </div>
              <div className="flex justify-between text-[var(--tx-2)] font-mono tabular-nums">
                <span>{p.quantity} sh @ ₹{p.avgPrice.toFixed(1)}</span>
                <span className={p.unrealizedPnl >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'}>
                  {p.unrealizedPnl >= 0 ? '+' : ''}₹{Math.round(p.unrealizedPnl).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--glass-border)] text-[var(--tx-3)]">
              <tr>
                <th className="py-2.5 pr-4 font-medium">Ticker</th>
                <th className="py-2.5 pr-4 font-medium">Sector</th>
                <th className="py-2.5 px-3 text-right font-medium">Qty</th>
                <th className="py-2.5 px-3 text-right font-medium">Avg Cost</th>
                <th className="py-2.5 px-3 text-right font-medium">LTP</th>
                <th className="py-2.5 px-3 text-right font-medium">Value</th>
                <th className="py-2.5 px-3 text-right font-medium">Weight</th>
                <th className="py-2.5 pl-3 text-right font-medium">Unrealized P&L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--glass-border)] font-mono tabular-nums">
              {data.positions.map((p) => (
                <tr key={p.symbol}>
                  <td className="py-3 pr-4 font-bold text-sky-400">{p.symbol}</td>
                  <td className="py-3 pr-4 font-sans text-[var(--tx-2)]">{p.sector}</td>
                  <td className="py-3 px-3 text-right">{p.quantity}</td>
                  <td className="py-3 px-3 text-right">₹{p.avgPrice.toFixed(1)}</td>
                  <td className="py-3 px-3 text-right">₹{p.currentPrice.toFixed(1)}</td>
                  <td className="py-3 px-3 text-right">₹{Math.round(p.marketValue).toLocaleString('en-IN')}</td>
                  <td className="py-3 px-3 text-right">{p.weightPct.toFixed(1)}%</td>
                  <td
                    className={`py-3 pl-3 text-right font-semibold ${
                      p.unrealizedPnl >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'
                    }`}
                  >
                    {p.unrealizedPnl >= 0 ? '+' : ''}₹{Math.round(p.unrealizedPnl).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* 5 Stress Tests */}
      <section aria-labelledby="stress-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="stress-heading" className="font-display text-lg font-semibold text-[var(--tx-1)]">
            Portfolio Stress Tests (Illustrative Scenarios)
          </h2>
          <span className="text-xs text-[var(--tx-3)]">
            Deterministic shocks computed from current holdings & shrunk beta
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {data.stressTests.map((st) => (
            <GlassCard key={st.id} padding="sm" className="flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-[var(--tx-1)]">
                    {st.name}
                  </span>
                  <TrendingDown className="h-4 w-4 text-[var(--bear)] shrink-0" aria-hidden="true" />
                </div>
                <p className="text-[11px] text-[var(--tx-3)]">{st.assumptionLabel}</p>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[var(--glass-border)]">
                <div className="flex items-baseline justify-between font-mono tabular-nums">
                  <span className="text-base font-bold text-[var(--bear)]">
                    {st.pnlInr.toLocaleString('en-IN')} ₹
                  </span>
                  <span className="text-xs font-semibold text-[var(--bear)]">{st.pnlPct}%</span>
                </div>
                {st.limitBreached && (
                  <div className="text-[11px] font-semibold text-[var(--warn)]">
                    Alert: {st.limitBreached}
                  </div>
                )}
                <p className="text-xs text-[var(--tx-2)]">{st.mitigation}</p>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Paper Order Log */}
      <GlassCard className="space-y-3">
        <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
          Paper Trade Audit Log
        </h2>
        <div className="space-y-2 text-xs">
          {data.orders.slice(0, 8).map((o) => (
            <div
              key={o.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-2)]/40 px-3 py-2"
            >
              <div className="flex items-center gap-2">
                {o.status === 'FILLED' ? (
                  <TrendingUp className="h-3.5 w-3.5 text-[var(--bull)]" aria-hidden="true" />
                ) : (
                  <AlertOctagon className="h-3.5 w-3.5 text-[var(--bear)]" aria-hidden="true" />
                )}
                <span className="font-mono font-semibold text-[var(--tx-1)]">
                  {o.side} {o.quantity} {o.symbol}
                </span>
                <span className="text-[var(--tx-3)]">· {o.reason}</span>
              </div>
              <span
                className={`font-mono font-semibold ${
                  o.status === 'FILLED' ? 'text-[var(--bull)]' : 'text-[var(--bear)]'
                }`}
              >
                {o.status}
              </span>
            </div>
          ))}
        </div>
      </GlassCard>
    </motion.div>
  );
}
