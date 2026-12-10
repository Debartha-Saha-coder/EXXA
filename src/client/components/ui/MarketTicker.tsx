import { useEffect, useRef, useState, type CSSProperties } from 'react';

export interface MarketIndexItem {
  symbol: string;
  name: string;
  value: number;
  changePct: number;
}

export interface MarketTickerProps {
  indices: MarketIndexItem[];
  replay?: boolean;
}

/**
 * Single 48px fixed-height index ticker row with edge fade mask and pause-on-hover.
 * Displays market indices only (no stock rows interleaved, zero overlap).
 */
export function MarketTicker({ indices, replay }: MarketTickerProps) {
  const [loop, setLoop] = useState({ copies: 2, distance: 0 });
  const viewportRef = useRef<HTMLDivElement>(null);
  const sequenceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    const sequence = sequenceRef.current;
    if (!viewport || !sequence || indices.length === 0) return undefined;

    const updateLoop = () => {
      const distance = sequence.getBoundingClientRect().width;
      if (distance <= 0) return;

      const copies = Math.max(2, Math.ceil(viewport.clientWidth / distance) + 1);
      setLoop((current) =>
        current.copies === copies && Math.abs(current.distance - distance) < 0.5
          ? current
          : { copies, distance }
      );
    };

    updateLoop();
    const observer = new ResizeObserver(updateLoop);
    observer.observe(viewport);
    observer.observe(sequence);
    return () => observer.disconnect();
  }, [indices]);

  return (
    <section
      aria-label="Indian market indices"
      data-no-overlap="true"
      className="glass-solid h-12 flex items-center overflow-hidden px-3 sm:px-4"
    >
      <div className="flex items-center gap-2 pr-3 mr-2 border-r border-[var(--line)] shrink-0">
        <span className="h-2 w-2 rounded-full bg-[var(--accent-1)]" aria-hidden="true" />
        <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--tx-2)] whitespace-nowrap">
          {replay ? 'NSE REPLAY' : 'NSE INDICES'}
        </span>
      </div>

      {indices.length === 0 ? (
        <div className="text-xs text-[var(--tx-3)] whitespace-nowrap">
          Loading NIFTY 50, SENSEX, BANK NIFTY & USD/INR...
        </div>
      ) : (
        <div
          ref={viewportRef}
          className="exxa-marquee exxa-ticker-mask flex-1 min-w-0 overflow-hidden"
          data-marquee="true"
        >
          <div
            className="exxa-marquee-track"
            style={{ '--marquee-shift': `-${loop.distance}px` } as CSSProperties}
          >
            {Array.from({ length: loop.copies }, (_, copyIndex) => (
              <div
                key={`ticker-sequence-${copyIndex}`}
                ref={copyIndex === 0 ? sequenceRef : undefined}
                className="exxa-marquee-sequence flex shrink-0 items-center gap-8 pr-8"
                aria-hidden={copyIndex > 0}
              >
                {indices.map((idx) => (
                  <div
                    key={idx.symbol}
                    className="flex items-center gap-2.5 text-xs whitespace-nowrap shrink-0"
                  >
                    <span className="font-semibold text-[var(--tx-2)]">{idx.name}</span>
                    <span className="font-mono font-semibold text-[var(--tx-1)] tabular-nums">
                      {idx.value.toLocaleString('en-IN')}
                    </span>
                    <span
                      className={`font-mono font-medium tabular-nums ${
                        idx.changePct >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'
                      }`}
                    >
                      {idx.changePct >= 0 ? '+' : ''}
                      {idx.changePct.toFixed(2)}%
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
