import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { AppShell } from './client/components/layout/AppShell';
import { useAuthStore } from './client/lib/authStore';
import { CoreOrbFallback } from './client/features/core-orb/CoreOrbFallback';
import { GlassCard } from './client/components/ui/GlassCard';
import { Button } from './client/components/ui/Button';

const HomePage = lazy(() => import('./client/pages/HomePage').then((m) => ({ default: m.HomePage })));
const DeskPage = lazy(() => import('./client/pages/DeskPage').then((m) => ({ default: m.DeskPage })));
const DebatePage = lazy(() => import('./client/pages/DebatePage').then((m) => ({ default: m.DebatePage })));
const EvidencePage = lazy(() => import('./client/pages/EvidencePage').then((m) => ({ default: m.EvidencePage })));
const ShieldPage = lazy(() => import('./client/pages/ShieldPage').then((m) => ({ default: m.ShieldPage })));
const ShockPage = lazy(() => import('./client/pages/ShockPage').then((m) => ({ default: m.ShockPage })));
const JudgePage = lazy(() => import('./client/pages/JudgePage').then((m) => ({ default: m.JudgePage })));
const PortfolioPage = lazy(() => import('./client/pages/PortfolioPage').then((m) => ({ default: m.PortfolioPage })));
const ForecastsPage = lazy(() => import('./client/pages/ForecastsPage').then((m) => ({ default: m.ForecastsPage })));
const ExplainPage = lazy(() => import('./client/pages/ExplainPage').then((m) => ({ default: m.ExplainPage })));
const DashboardPage = lazy(() => import('./client/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const AboutPage = lazy(() => import('./client/pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const OrbLabPage = lazy(() => import('./client/pages/OrbLabPage').then((m) => ({ default: m.OrbLabPage })));
const ProfilePage = lazy(() => import('./client/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const SettingsPage = lazy(() => import('./client/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const StyleguidePage = lazy(() => import('./client/pages/StyleguidePage').then((m) => ({ default: m.StyleguidePage })));
const SignInPage = lazy(() => import('./client/pages/auth/SignInPage').then((m) => ({ default: m.SignInPage })));
const SignUpPage = lazy(() => import('./client/pages/auth/SignUpPage').then((m) => ({ default: m.SignUpPage })));
const ForgotPasswordPage = lazy(() =>
  import('./client/pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);

function RouteLoader() {
  return (
    <div className="glass-solid p-6 text-sm text-[var(--tx-2)]">
      Loading research view...
    </div>
  );
}

function NotFoundPage() {
  return (
    <GlassCard className="max-w-lg mx-auto text-center space-y-5 py-10">
      <CoreOrbFallback size="side" />
      <div className="space-y-2">
        <h1 className="font-display text-2xl font-bold text-[var(--tx-1)]">Signal lost</h1>
        <p className="text-sm text-[var(--tx-2)]">
          This research route does not exist. Return to the EXXA Core to inspect NSE equities.
        </p>
      </div>
      <Button onClick={() => (window.location.href = '/')}>Return Home</Button>
    </GlassCard>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Suspense fallback={<RouteLoader />}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<HomePage />} />
          <Route path="/desk" element={<DeskPage />} />
          <Route path="/debate" element={<DebatePage />} />
          <Route path="/evidence" element={<EvidencePage />} />
          <Route path="/shield" element={<ShieldPage />} />
          <Route path="/feed" element={<Navigate to="/shield" replace />} />
          <Route path="/shock" element={<ShockPage />} />
          <Route path="/judge" element={<JudgePage />} />
          <Route path="/portfolio" element={<PortfolioPage />} />
          <Route path="/forecasts" element={<ForecastsPage />} />
          <Route path="/explain" element={<ExplainPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/sign-in" element={<SignInPage />} />
          <Route path="/sign-up" element={<SignUpPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/orb-lab" element={<OrbLabPage />} />
          <Route path="/styleguide" element={<StyleguidePage />} />
          <Route path="/404" element={<NotFoundPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </AnimatePresence>
  );
}

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate);
  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AppShell>
          <AnimatedRoutes />
        </AppShell>
        <Toaster richColors position="top-right" />
      </BrowserRouter>
    </MotionConfig>
  );
}
