import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { motion } from 'motion/react';
import { Sparkline } from './Sparkline';
import { resolveTickerMeta } from '../../../shared/tickers';
import { EASE_OUT, SPRING_SNAPPY } from '../../motion/presets';

export interface WatchlistTickerItem {
  symbol: string;
  shortName: string;
  price: number;
  changePct: number;
}

export interface WatchlistGridProps {
  tickers: WatchlistTickerItem[];
  onSelect: (symbol: string) => void;
}

/**
 * Responsive NSE watchlist card grid (`auto-fit, minmax(260px, 1fr)`).
 * Clean 3-area card geometry: symbol/company/sector left, price/change right, 96x32 Sparkline bottom.
 */
export function WatchlistGrid({ tickers, onSelect }: WatchlistGridProps) {
  return (
    <section aria-label="NSE watchlist" data-no-overlap="true" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
          NSE Watchlist · Live Tape
        </h2>
        <span className="font-mono text-xs text-[var(--tx-3)]">
          Click any stock to open its research desk
        </span>
      </div>

      <div
        data-card-row="true"
        className="grid gap-4 items-stretch"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}
      >
        {tickers.map((t, index) => {
          const meta = resolveTickerMeta(t.symbol);
          const positive = t.changePct >= 0;
          const prev = t.price / (1 + t.changePct / 100);
          const points = [
            prev * 0.992,
            prev * (positive ? 0.997 : 1.004),
            prev,
            (prev + t.price) / 2,
            t.price * (positive ? 0.998 : 1.002),
            t.price,
          ];

          return (
            <motion.button
              key={t.symbol}
              type="button"
              data-card="true"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: Math.min(0.24, index * 0.03), ease: EASE_OUT }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onSelect(t.symbol)}
              className="glass group grid grid-rows-[auto_1fr_auto] gap-3 p-4 text-left cursor-pointer transition-colors hover:border-[var(--line-strong)] focus-visible:outline-2"
            >
              {/* Top Row: Identity Left + Price/Change Right */}
              <div className="flex items-start justify-between gap-3 min-w-0">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs font-bold text-[var(--accent-1)] whitespace-nowrap shrink-0">
                      {t.shortName}
                    </span>
                    <span className="text-[11px] font-mono text-[var(--tx-3)] whitespace-nowrap">
                      NSE
                    </span>
                  </div>
                  <div
                    title={meta.companyName}
                    data-allow-truncate="true"
                    className="text-xs font-medium text-[var(--tx-1)] truncate"
                  >
                    {meta.companyName}
                  </div>
                  <div
                    title={meta.sector}
                    data-allow-truncate="true"
                    className="text-[11px] text-[var(--tx-3)] truncate"
                  >
                    {meta.sector}
                  </div>
                </div>

                <div className="text-right shrink-0 space-y-1">
                  <div className="font-mono text-sm font-bold text-[var(--tx-1)] tabular-nums whitespace-nowrap">
                    ₹{t.price.toLocaleString('en-IN', { maximumFractionDigits: 1 })}
                  </div>
                  <span
                    className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap ${
                      positive
                        ? 'bg-emerald-500/12 text-[var(--bull)]'
                        : 'bg-rose-500/12 text-[var(--bear)]'
                    }`}
                  >
                    {positive ? (
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
                    )}
                    {positive ? '+' : ''}
                    {t.changePct.toFixed(2)}%
                  </span>
                </div>
              </div>

              <div aria-hidden="true" />

              {/* Bottom Row: 96x32 Sparkline + Open hint */}
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--line)]">
                <Sparkline values={points} positive={positive} width={96} height={32} />
                <motion.span
                  transition={SPRING_SNAPPY}
                  className="text-[11px] font-medium text-[var(--tx-3)] group-hover:text-[var(--accent-1)] whitespace-nowrap"
                >
                  Open desk →
                </motion.span>
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
