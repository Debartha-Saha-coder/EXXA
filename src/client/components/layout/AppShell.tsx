import { type ReactNode, Suspense, forwardRef, lazy, useEffect, useMemo, useState } from 'react';
import { Link, type LinkProps, useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import {
  Activity,
  BookOpen,
  Briefcase,
  Compass,
  FlaskConical,
  Home,
  Info,
  LayoutDashboard,
  LayoutGrid,
  LogIn,
  MessageSquare,
  Moon,
  Palette,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Target,
  User,
  Zap,
} from 'lucide-react';
import { useAppStore } from '../../lib/appStore';
import { useI18n } from '../../lib/i18n';
import { toggleThemeWithTransition } from '../../lib/themeTransition';
import type { SupportedLanguage } from '../../../shared/schemas';
import { CoreOrbHost } from '../../features/core-orb/CoreOrbHost';
import { AmbientBackground } from './AmbientBackground';
import { AvatarMenu } from '../ui/AvatarMenu';
import { SelectField } from '../ui/SelectField';
import PillNav, { type PillNavItem } from '../reactbits/PillNav';
import StarBorder from '../reactbits/StarBorder';
import type { StaggeredMenuItem } from '../reactbits/StaggeredMenu';

const LazyStaggeredMenu = lazy(() =>
  import('../reactbits/StaggeredMenu').then((m) => ({ default: m.StaggeredMenu }))
);
const LazyCommandPalette = lazy(() =>
  import('../ui/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);
const LazyJudgeDock = lazy(() =>
  import('../../features/judge/JudgeDock').then((m) => ({ default: m.JudgeDock }))
);

const PRIMARY_NAV = [
  { to: '/', label: 'Home', Icon: Home },
  { to: '/desk', label: 'Desk', Icon: Activity },
  { to: '/shield', label: 'Shield', Icon: ShieldAlert },
  { to: '/portfolio', label: 'Portfolio', Icon: Briefcase },
  { to: '/forecasts', label: 'Forecasts', Icon: Target },
  { to: '/explain', label: 'Explain', Icon: BookOpen },
  { to: '/about', label: 'About', Icon: Info },
] as const;

const DIRECTORY_ITEMS: StaggeredMenuItem[] = [
  { to: '/', label: 'Home', description: 'Live market strip & command bar', Icon: Home },
  { to: '/desk', label: 'Research Desk', description: '6-agent NSE equity analysis', Icon: Activity },
  { to: '/debate', label: 'Agent Debate', description: 'Bull, Bear & Quant-Skeptic', Icon: MessageSquare },
  { to: '/evidence', label: 'Evidence Locker', description: 'Verbatim quote audit', Icon: ShieldCheck },
  { to: '/shield', label: 'Manipulation Shield', description: 'Hype & injection scanner', Icon: ShieldAlert },
  { to: '/shock', label: 'Shock Lab', description: 'Macro & adversarial stress runs', Icon: Zap },
  { to: '/portfolio', label: 'Paper Portfolio', description: 'Risk-capped virtual simulator', Icon: Briefcase },
  { to: '/forecasts', label: 'Forecast Ledger', description: 'Brier calibration & accuracy', Icon: Target },
  { to: '/explain', label: '6-Language Explainer', description: 'Voice & vernacular briefs', Icon: BookOpen },
  { to: '/dashboard', label: 'Dashboard', description: 'Workspace command telemetry', Icon: LayoutDashboard },
  { to: '/judge', label: 'Judge Evaluation', description: 'Deterministic verification mode', Icon: Compass },
  { to: '/orb-lab', label: 'Core Orb Lab', description: 'Moods & WebGL telemetry', Icon: FlaskConical },
  { to: '/about', label: 'Methodology & About', description: 'Safeguards & 6 agents', Icon: Info },
  { to: '/profile', label: 'Profile', description: 'Research account details', Icon: User },
  { to: '/settings', label: 'Settings', description: 'Theme, language & defaults', Icon: Settings },
  { to: '/styleguide', label: 'Design Styleguide', description: 'Midnight Ink v2 tokens', Icon: Palette },
  { to: '/sign-in', label: 'Sign In', description: 'Member or Judge guest entry', Icon: LogIn },
];

const LANG_OPTIONS: ReadonlyArray<{ value: SupportedLanguage; label: string }> = [
  { value: 'en', label: 'EN' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'bn', label: 'বাংলা' },
  { value: 'ta', label: 'தமிழ்' },
  { value: 'mr', label: 'मराठी' },
  { value: 'te', label: 'తెలుగు' },
];

interface RouterPillLinkProps extends Omit<LinkProps, 'to'> {
  href?: string;
}

const RouterPillLink = forwardRef<HTMLAnchorElement, RouterPillLinkProps>(
  ({ href = '/', ...rest }, ref) => <Link ref={ref} to={href} {...rest} />
);
RouterPillLink.displayName = 'RouterPillLink';

function ExxaMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" opacity="0.7" />
      <path
        d="M8.5 8.5L15.5 15.5M15.5 8.5L8.5 15.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const t = useI18n();
  const judgeDockOpen = useAppStore((s) => s.judgeDockOpen);
  const setJudgeDockOpen = useAppStore((s) => s.setJudgeDockOpen);
  const commandPaletteOpen = useAppStore((s) => s.commandPaletteOpen);
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);

  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false);
  const [judgeMounted, setJudgeMounted] = useState(false);
  const [paletteMounted, setPaletteMounted] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const [compactTopbar, setCompactTopbar] = useState(false);
  const [topbarHidden, setTopbarHidden] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    if (menuOpen) setMenuMounted(true);
  }, [menuOpen]);

  useEffect(() => {
    if (judgeDockOpen) setJudgeMounted(true);
  }, [judgeDockOpen]);

  useEffect(() => {
    if (commandPaletteOpen) setPaletteMounted(true);
  }, [commandPaletteOpen]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!useAppStore.getState().commandPaletteOpen);
      }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [setCommandPaletteOpen]);

  useEffect(() => {
    const lenis = new Lenis({ duration: 1.2, smoothWheel: true, anchors: true });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, y / maxScroll)));
      setCompactTopbar(y > 24);
      const delta = y - lastY;
      if (y > 160 && delta > 10) {
        setTopbarHidden(true);
      } else if (delta < -6 || y <= 80) {
        setTopbarHidden(false);
      }
      lastY = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  const activeNavHref = useMemo(() => {
    const match = PRIMARY_NAV.find((item) =>
      item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
    );
    return match?.to;
  }, [location.pathname]);

  const pillItems: PillNavItem[] = useMemo(
    () =>
      PRIMARY_NAV.map((item) => ({
        label: t(item.label),
        href: item.to,
        ariaLabel: t(item.label),
      })),
    [t]
  );
  const directoryItems = useMemo(
    () =>
      DIRECTORY_ITEMS.map((item) => ({
        ...item,
        label: t(item.label),
        description: item.description ? t(item.description) : undefined,
      })),
    [t]
  );

  return (
    <div className="relative min-h-dvh flex flex-col">
      {/* Ambient Midnight Ink Field */}
      <AmbientBackground />

      {/* Accessibility Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[var(--z-toast)] focus:rounded-xl focus:bg-[var(--accent-2)] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        {t('Skip to main content')}
      </a>

      {/* Floating Glass Pill Topbar (Desktop PillNav + Mobile Compact Header) */}
      <header
        data-topbar="true"
        className={`no-print fixed top-3 inset-x-0 z-[var(--z-nav)] px-3 sm:px-6 pointer-events-none transition-transform duration-300 ease-[var(--ease-out)] ${
          topbarHidden ? '-translate-y-24' : 'translate-y-0'
        }`}
      >
        <div
          className={`pointer-events-auto relative mx-auto flex max-w-[1440px] items-center justify-between gap-2 sm:gap-3 rounded-full border border-[var(--line-strong)] bg-[var(--glass-strong)] backdrop-blur-2xl shadow-[var(--shadow-1)] transition-all duration-300 ${
            compactTopbar ? 'h-12 px-2.5 sm:px-3.5' : 'h-14 px-3 sm:px-4'
          }`}
        >
          {/* Left: Mobile/Tablet Compact Brand + Desktop PillNav */}
          <div className="flex items-center gap-2 min-w-0">
            <Link
              to="/"
              aria-label="EXXA Home"
              className="lg:hidden inline-flex h-9 items-center gap-2 rounded-full bg-[var(--surface-2)] border border-[var(--line)] px-3 font-display text-sm font-bold tracking-tight text-[var(--tx-1)] shrink-0"
            >
              <span className="text-[var(--accent-1)]">
                <ExxaMark />
              </span>
              <span>EXXA</span>
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={t('Browse all workspaces')}
              className="hidden md:inline-flex lg:hidden h-9 items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--tx-1)] hover:bg-[var(--surface-3)] cursor-pointer shrink-0"
            >
              <LayoutGrid className="h-3.5 w-3.5 text-[var(--accent-1)]" aria-hidden="true" />
              <span>{t('Workspaces')}</span>
            </button>

            <div className="hidden lg:flex items-center min-w-0">
              <PillNav
                logo={<ExxaMark />}
                logoAlt="EXXA Home"
                logoHref="/"
                items={pillItems}
                activeHref={activeNavHref}
                linkComponent={RouterPillLink}
                theme={theme}
                layout="joined"
                size="sm"
                surface="none"
                itemStyle="plain"
                hoverEffect="glide"
                indicator="pill"
                collapse="never"
                highlightColor="#4f6bff"
                highlightTextColor="#ffffff"
                textColor={theme === 'dark' ? '#f5f8ff' : '#0c1222'}
                ariaLabel={t('Primary navigation')}
              />
            </div>
          </div>

          {/* Right Cluster: Command Search, Language, Theme View Transition, Judge Mode, Avatar */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label={t('Open command search')}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-2.5 sm:px-3 text-xs text-[var(--tx-2)] transition-all hover:border-[var(--line-strong)] hover:text-[var(--tx-1)] active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--accent-1)]" aria-hidden="true" />
              <span className="hidden xl:inline">{t('Search ticker...')}</span>
              <kbd className="hidden sm:inline rounded border border-[var(--line)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--tx-3)]">
                ⌘K
              </kbd>
            </button>

            <div className="hidden sm:block">
              <SelectField
                id="header-lang-select"
                ariaLabel={t('Website language')}
                size="sm"
                value={language}
                onValueChange={setLanguage}
                options={LANG_OPTIONS}
                className="rounded-full"
              />
            </div>

            <button
              type="button"
              onClick={(e) => toggleThemeWithTransition(e, toggleTheme)}
              aria-label={t(theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme')}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-2)] text-[var(--tx-2)] transition-all hover:border-[var(--line-strong)] hover:text-[var(--tx-1)] active:scale-95 cursor-pointer shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[var(--warn)]" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-[var(--accent-2)]" aria-hidden="true" />
              )}
            </button>

            <StarBorder
              theme={theme}
              color="#7fb2ff"
              trailColor="#4f6bff"
              radius={9999}
              duration={4.2}
              thickness={1.2}
              glow={0.55}
              onClick={() => setJudgeDockOpen(true)}
              backgroundColor="var(--accent-2)"
              textColor="#ffffff"
              borderColor="rgba(127, 178, 255, 0.35)"
              className="!h-9 !px-3 sm:!px-3.5 !py-0 text-xs font-semibold whitespace-nowrap shrink-0 shadow-[0_0_20px_rgba(79,107,255,0.28)] active:scale-95 transition-transform"
              aria-label={t('Judge Mode')}
            >
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <Zap className="h-3.5 w-3.5 hidden sm:inline" aria-hidden="true" />
              <span className="hidden md:inline">{t('Judge Mode')}</span>
              <span className="md:hidden">{t('Judge')}</span>
            </StarBorder>

            <AvatarMenu />

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={t('All workspaces')}
              className="hidden lg:inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-2)] text-[var(--tx-2)] hover:text-[var(--tx-1)] hover:border-[var(--line-strong)] cursor-pointer shrink-0"
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Route / Scroll Progress Indicator */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-5 bottom-0 h-[2px] overflow-hidden rounded-full"
          >
            <div
              className="h-full w-full origin-left bg-[image:var(--accent-grad)] transition-transform duration-150"
              style={{ transform: `scaleX(${scrollProgress})` }}
            />
          </div>
        </div>
      </header>

      {/* Main Content Canvas (Zero Left Rail — Full Responsive Width) */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 px-4 sm:px-6 pb-28 md:pb-10">
        <main id="main-content" className="relative z-[var(--z-content)] min-w-0 flex-1 flex flex-col gap-8">
          <div className="flex-1">{children}</div>

          {/* Mandatory Educational Guardrail & Footer Credit on Every Page */}
          <footer className="border-t border-[var(--line)] pt-6 pb-2 text-xs text-[var(--tx-3)] flex flex-col gap-3">
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] px-4 py-2.5 text-[11px] text-[var(--tx-2)]">
              {t('EXXA is for education and research only. Not investment advice. Paper trading only. Markets carry risk.')}
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-semibold text-[var(--tx-1)] exxa-credit-link">
                  Made by Souhardya
                </span>
                <span aria-hidden="true">·</span>
                <span>EXXA · Built for promptwaves by jsmyn.labs</span>
                <span aria-hidden="true">·</span>
                <Link to="/about" className="text-[var(--accent-1)] hover:underline">
                  {t('Methodology & About')}
                </Link>
                <span aria-hidden="true">·</span>
                <Link to="/orb-lab" className="text-[var(--accent-1)] hover:underline">
                  {t('Orb Lab')}
                </Link>
                <span aria-hidden="true">·</span>
                <Link to="/styleguide" className="text-[var(--accent-1)] hover:underline">
                  {t('Styleguide')}
                </Link>
              </div>
              <div>
                {t('Verified citations · Calibrated probabilities · Multi-script shield')}
              </div>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Tabs */}
      {isMobileViewport && (
        <nav
          aria-label={t('Mobile navigation')}
          className="no-print fixed inset-x-0 bottom-0 z-[var(--z-nav)] px-3 pt-2 md:hidden"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 8px)' }}
        >
          <div className="mx-auto grid max-w-xl grid-cols-6 gap-1 rounded-2xl border border-[var(--line-strong)] bg-[var(--glass-strong)] p-1.5 shadow-2xl backdrop-blur-2xl">
            {PRIMARY_NAV.slice(0, 5).map(({ to, label, Icon }) => {
              const active =
                to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[9px] font-medium transition-colors ${
                    active
                      ? 'bg-[var(--surface-3)] text-[var(--accent-1)] shadow-[var(--glow)]'
                      : 'text-[var(--tx-3)] hover:bg-[var(--surface-2)] hover:text-[var(--tx-1)]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="max-w-full truncate">{t(label)}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={t('More workspaces')}
              aria-expanded={menuOpen}
              className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[9px] font-medium transition-colors ${
                menuOpen
                  ? 'bg-[var(--surface-3)] text-[var(--accent-1)] shadow-[var(--glow)]'
                  : 'text-[var(--tx-3)] hover:bg-[var(--surface-2)] hover:text-[var(--tx-1)]'
              }`}
            >
              <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('More')}</span>
            </button>
          </div>
        </nav>
      )}

      {/* Staggered Workspace Directory Drawer */}
      {menuMounted && (
        <Suspense fallback={null}>
          <LazyStaggeredMenu
            open={menuOpen}
            onClose={() => setMenuOpen(false)}
            items={directoryItems}
          />
        </Suspense>
      )}

      {paletteMounted && (
        <Suspense fallback={null}>
          <LazyCommandPalette
            open={commandPaletteOpen}
            onOpenChange={setCommandPaletteOpen}
            onOpenJudgeDock={() => setJudgeDockOpen(true)}
          />
        </Suspense>
      )}
      {judgeMounted && (
        <Suspense fallback={null}>
          <LazyJudgeDock />
        </Suspense>
      )}
      <CoreOrbHost />
    </div>
  );
}
