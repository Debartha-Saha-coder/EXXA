import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useI18n } from '../../lib/i18n';

export interface StaggeredMenuItem {
  to: string;
  label: string;
  description?: string;
  Icon: LucideIcon;
}

export interface StaggeredMenuProps {
  open: boolean;
  onClose: () => void;
  items: readonly StaggeredMenuItem[];
  title?: string;
}

export function StaggeredMenu({
  open,
  onClose,
  items,
  title = 'EXXA Workspaces',
}: StaggeredMenuProps) {
  const location = useLocation();
  const t = useI18n();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t(title)}
          className="no-print fixed inset-0 z-[var(--z-modal)] flex items-end sm:items-center justify-center p-3 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="glass-solid relative z-10 w-full max-w-lg max-h-[82vh] overflow-y-auto rounded-3xl border border-[var(--line-strong)] bg-[var(--bg-1)] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--line)]">
              <div>
                <div className="font-mono text-[10px] tracking-wider uppercase text-[var(--accent-1)]">
                  {t('Navigation Directory')}
                </div>
                <h2 className="font-display text-lg font-bold text-[var(--tx-1)]">{t(title)}</h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label={t('Close workspace menu')}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface-2)] text-[var(--tx-2)] hover:text-[var(--tx-1)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="All EXXA routes" className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-4">
              {items.map(({ to, label, description, Icon }, idx) => {
                const active =
                  to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
                return (
                  <motion.div
                    key={to}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(idx * 0.035, 0.25), duration: 0.24 }}
                  >
                    <Link
                      to={to}
                      onClick={onClose}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-[48px] items-center gap-3 rounded-2xl border p-3 transition-all ${
                        active
                          ? 'border-[var(--accent-1)] bg-[var(--surface-3)] text-[var(--tx-1)] shadow-[var(--glow)]'
                          : 'border-[var(--line)] bg-[var(--surface-1)] text-[var(--tx-2)] hover:border-[var(--line-strong)] hover:text-[var(--tx-1)]'
                      }`}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--accent-1)]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--tx-1)] truncate">
                          {label}
                        </div>
                        {description && (
                          <div className="text-[11px] text-[var(--tx-3)] truncate">
                            {description}
                          </div>
                        )}
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </nav>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
