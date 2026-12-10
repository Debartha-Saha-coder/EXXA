import { useState } from 'react';
import { motion } from 'motion/react';
import { Table2, TrendingUp } from 'lucide-react';
import type { PriceBar } from '../../../server/domain/stats';

export interface PriceChartProps {
  symbol: string;
  bars: PriceBar[];
  markerDates?: Array<{ date: string; docId: string; title: string }>;
  onSelectMarker?: (docId: string) => void;
}

export function PriceChart({
  symbol,
  bars,
  markerDates = [],
  onSelectMarker,
}: PriceChartProps) {
  const [showTable, setShowTable] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (bars.length === 0) {
    return (
      <div className="flex h-[240px] items-center justify-center text-sm text-[var(--tx-3)]">
        No historical bars available.
      </div>
    );
  }

  const recent = bars.slice(-90);
  const minLow = Math.min(...recent.map((b) => b.low));
  const maxHigh = Math.max(...recent.map((b) => b.high));
  const range = Math.max(0.01, maxHigh - minLow);

  const width = 760;
  const height = 240;
  const padX = 16;
  const padY = 18;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const toX = (idx: number) => padX + (idx / Math.max(1, recent.length - 1)) * plotW;
  const toY = (price: number) => padY + (1 - (price - minLow) / range) * plotH;

  const linePath = recent
    .map((b, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(b.close).toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${toX(recent.length - 1).toFixed(1)} ${(height - padY).toFixed(
    1
  )} L ${toX(0).toFixed(1)} ${(height - padY).toFixed(1)} Z`;

  const activeBar = hoverIdx !== null ? recent[hoverIdx] : recent[recent.length - 1];
  const barW = Math.max(2.5, Math.min(7, plotW / recent.length - 1.5));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-2 text-[11px] min-w-0">
          <span className="font-mono font-semibold text-[var(--tx-1)]">{symbol}</span>
          {activeBar && (
            <span className="font-mono text-[var(--tx-2)] tabular-nums">
              {activeBar.date} · O ₹{activeBar.open.toFixed(1)} · H ₹{activeBar.high.toFixed(1)} ·
              L ₹{activeBar.low.toFixed(1)} · C ₹{activeBar.close.toFixed(1)}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg border border-[var(--glass-border)] px-2.5 py-1 text-xs font-medium text-[var(--tx-2)] hover:text-[var(--tx-1)] cursor-pointer"
        >
          {showTable ? (
            <>
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View chart</span>
            </>
          ) : (
            <>
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View data table</span>
            </>
          )}
        </button>
      </div>

      {showTable ? (
        <div className="max-h-[260px] overflow-auto rounded-xl border border-[var(--glass-border)]">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-[var(--bg-2)] text-[var(--tx-2)]">
              <tr>
                <th className="px-3 py-2 font-medium">Date</th>
                <th className="px-3 py-2 text-right font-medium">Open</th>
                <th className="px-3 py-2 text-right font-medium">High</th>
                <th className="px-3 py-2 text-right font-medium">Low</th>
                <th className="px-3 py-2 text-right font-medium">Close</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--glass-border)] font-mono tabular-nums">
              {[...recent].reverse().slice(0, 24).map((b) => (
                <tr key={b.date}>
                  <td className="px-3 py-1.5 text-[var(--tx-2)]">{b.date}</td>
                  <td className="px-3 py-1.5 text-right">₹{b.open.toFixed(2)}</td>
                  <td className="px-3 py-1.5 text-right">₹{b.high.toFixed(2)}</td>
                  <td className="px-3 py-1.5 text-right">₹{b.low.toFixed(2)}</td>
                  <td className="px-3 py-1.5 text-right font-semibold">₹{b.close.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-[240px] w-full select-none touch-pan-y"
            role="img"
            aria-label={`${symbol} price history chart`}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
              const idx = Math.min(
                recent.length - 1,
                Math.max(0, Math.round(relX * (recent.length - 1)))
              );
              setHoverIdx(idx);
            }}
            onPointerLeave={() => setHoverIdx(null)}
          >
            <defs>
              <linearGradient id="exxaAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent-1)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="var(--accent-1)" stopOpacity="0" />
              </linearGradient>
            </defs>

            <path d={areaPath} fill="url(#exxaAreaGrad)" />
            <motion.path
              key={`${symbol}-${recent.length}`}
              d={linePath}
              fill="none"
              stroke="var(--accent-1)"
              strokeWidth="1.6"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            />

            {recent.map((b, i) => {
              const x = toX(i);
              const isUp = b.close >= b.open;
              const yTop = toY(Math.max(b.open, b.close));
              const yBot = toY(Math.min(b.open, b.close));
              const col = isUp ? 'var(--bull)' : 'var(--bear)';
              return (
                <g key={b.date}>
                  <line
                    x1={x}
                    y1={toY(b.high)}
                    x2={x}
                    y2={toY(b.low)}
                    stroke={col}
                    strokeWidth="1"
                    opacity="0.7"
                  />
                  <rect
                    x={x - barW / 2}
                    y={yTop}
                    width={barW}
                    height={Math.max(1.5, yBot - yTop)}
                    fill={col}
                    rx="1"
                    opacity={hoverIdx === i ? 1 : 0.72}
                  />
                </g>
              );
            })}

            {hoverIdx !== null && recent[hoverIdx] && (
              <line
                x1={toX(hoverIdx)}
                y1={padY}
                x2={toX(hoverIdx)}
                y2={height - padY}
                stroke="rgba(140, 207, 255, 0.45)"
                strokeDasharray="3 3"
              />
            )}

            {markerDates.slice(0, 4).map((m, idx) => {
              const posIdx = Math.max(4, recent.length - 1 - idx * 6);
              const bar = recent[posIdx];
              if (!bar) return null;
              return (
                <g
                  key={m.docId}
                  className="cursor-pointer"
                  onClick={() => onSelectMarker?.(m.docId)}
                >
                  <circle
                    cx={toX(posIdx)}
                    cy={toY(bar.high) - 8}
                    r="8"
                    fill="var(--bg-2)"
                    stroke="var(--accent-1)"
                    strokeWidth="1.5"
                  />
                  <text
                    x={toX(posIdx)}
                    y={toY(bar.high) - 5}
                    textAnchor="middle"
                    fontSize="8"
                    fill="var(--tx-1)"
                    fontFamily="var(--font-mono)"
                  >
                    {m.docId}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
