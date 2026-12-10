import { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  Briefcase,
  Search,
  ShieldAlert,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { INDIAN_TICKERS } from '../../../shared/tickers';
import { useCoreStore } from '../../features/core-orb/coreStore';

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenJudgeDock: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  onOpenJudgeDock,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const setStatus = useCoreStore((s) => s.setStatus);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [open, onOpenChange]);

  if (!open) return null;

  const go = (path: string) => {
    onOpenChange(false);
    setQuery('');
    navigate(path);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-[12vh]"
      onClick={() => onOpenChange(false)}
      role="dialog"
      aria-modal="true"
      aria-label="EXXA Command Palette"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-1)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="EXXA Command Palette" shouldFilter>
          <div className="flex items-center gap-2 border-b border-[var(--glass-border)] px-4 py-3">
            <Search className="h-4 w-4 text-[var(--tx-3)] shrink-0" aria-hidden="true" />
            <Command.Input
              value={query}
              onValueChange={(val) => {
                setQuery(val);
                if (val.trim()) setStatus('listening', `Searching ${val.trim()}`);
              }}
              placeholder="Jump to ticker, page, or action..."
              className="w-full bg-transparent text-sm text-[var(--tx-1)] placeholder:text-[var(--tx-3)] focus:outline-none"
              autoFocus
            />
            <kbd className="rounded border border-[var(--glass-border)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--tx-3)]">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2 text-sm">
            <Command.Empty className="py-6 text-center text-xs text-[var(--tx-3)]">
              No matching command or NSE ticker.
            </Command.Empty>

            <Command.Group heading="Pages" className="px-2 py-1.5 text-[11px] font-semibold text-[var(--tx-3)]">
              <Command.Item
                onSelect={() => go('/')}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--tx-1)] aria-selected:bg-sky-500/15"
              >
                <Sparkles className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>Home — EXXA Core</span>
              </Command.Item>
              <Command.Item
                onSelect={() => go('/desk?symbol=RELIANCE.NS')}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--tx-1)] aria-selected:bg-sky-500/15"
              >
                <Activity className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>Research Desk (RELIANCE)</span>
              </Command.Item>
              <Command.Item
                onSelect={() => go('/shield')}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--tx-1)] aria-selected:bg-sky-500/15"
              >
                <ShieldAlert className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>Manipulation Shield & Feed</span>
              </Command.Item>
              <Command.Item
                onSelect={() => go('/portfolio')}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--tx-1)] aria-selected:bg-sky-500/15"
              >
                <Briefcase className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>Paper Portfolio & Stress Lab</span>
              </Command.Item>
              <Command.Item
                onSelect={() => go('/forecasts')}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--tx-1)] aria-selected:bg-sky-500/15"
              >
                <Target className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>Forecast Ledger & Brier Calibration</span>
              </Command.Item>
              <Command.Item
                onSelect={() => go('/explain')}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--tx-1)] aria-selected:bg-sky-500/15"
              >
                <BookOpen className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>Explain Simply (6 Indian Languages)</span>
              </Command.Item>
              <Command.Item
                onSelect={() => go('/orb-lab')}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--tx-1)] aria-selected:bg-sky-500/15"
              >
                <Sparkles className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>Orb Lab — CrystalizedBall Playground</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Actions" className="px-2 py-1.5 text-[11px] font-semibold text-[var(--tx-3)]">
              <Command.Item
                onSelect={() => {
                  onOpenChange(false);
                  onOpenJudgeDock();
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--tx-1)] aria-selected:bg-sky-500/15"
              >
                <Zap className="h-4 w-4 text-[var(--warn)]" aria-hidden="true" />
                <span>Open Judge Mode & Shock Simulator</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="NSE Tickers" className="px-2 py-1.5 text-[11px] font-semibold text-[var(--tx-3)]">
              {INDIAN_TICKERS.map((t) => (
                <Command.Item
                  key={t.symbol}
                  value={`${t.shortName} ${t.companyName} ${t.sector}`}
                  onSelect={() => go(`/desk?symbol=${encodeURIComponent(t.symbol)}&run=1`)}
                  className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-[var(--tx-1)] aria-selected:bg-sky-500/15"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-sky-400">
                      {t.shortName}
                    </span>
                    <span className="text-xs text-[var(--tx-2)] truncate max-w-[200px]">
                      {t.companyName}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-[var(--tx-3)] tabular-nums">
                    ₹{t.basePrice.toFixed(1)}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
