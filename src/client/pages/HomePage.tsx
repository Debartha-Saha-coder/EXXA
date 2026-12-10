import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Mic,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { INDIAN_TICKERS } from '../../shared/tickers';
import type { SupportedLanguage } from '../../shared/schemas';
import { api } from '../lib/api';
import { useAppStore } from '../lib/appStore';
import { useI18n } from '../lib/i18n';
import { useCoreStore } from '../features/core-orb/coreStore';
import { CoreOrbSlot } from '../features/core-orb/CoreOrbSlot';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { Sparkline } from '../components/ui/Sparkline';
import { MarketTicker } from '../components/ui/MarketTicker';
import { WatchlistGrid } from '../components/ui/WatchlistGrid';
import { SelectField } from '../components/ui/SelectField';
import BlurText from '../components/reactbits/BlurText';
import GradientText from '../components/reactbits/GradientText';
import ShinyText from '../components/reactbits/ShinyText';
import Magnet from '../components/reactbits/Magnet';
import ClickSpark from '../components/reactbits/ClickSpark';
import CountUp from '../components/reactbits/CountUp';
import { Animated } from '../motion/Animated';
import { fadeRise, staggerContainer } from '../motion/presets';

export function HomePage() {
  const navigate = useNavigate();
  const t = useI18n();
  const setStatus = useCoreStore((s) => s.setStatus);
  const setMicLevel = useCoreStore((s) => s.setMicLevel);
  const triggerPulse = useCoreStore((s) => s.triggerPulse);
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const horizonDays = useAppStore((s) => s.horizonDays);
  const setHorizonDays = useAppStore((s) => s.setHorizonDays);
  const setJudgeDockOpen = useAppStore((s) => s.setJudgeDockOpen);

  const [query, setQuery] = useState('');
  const [selectedSymbol, setSelectedSymbol] = useState('RELIANCE.NS');
  const [showDropdown, setShowDropdown] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [listeningVoice, setListeningVoice] = useState(false);
  const [voiceShakeKey, setVoiceShakeKey] = useState(0);
  const [submittingAnalyse, setSubmittingAnalyse] = useState(false);
  const [analyseSuccess, setAnalyseSuccess] = useState(false);
  const [marketData, setMarketData] = useState<{
    indices: Array<{ symbol: string; name: string; value: number; changePct: number }>;
    tickers: Array<{ symbol: string; shortName: string; price: number; changePct: number }>;
    replay: boolean;
  } | null>(null);

  useEffect(() => {
    setStatus('idle', 'Core standing by');
    void api
      .getMarketOverview()
      .then((res) => setMarketData(res.data))
      .catch(() => {});
  }, [setStatus]);

  const matches = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return INDIAN_TICKERS.slice(0, 6);
    return INDIAN_TICKERS.filter(
      (t) =>
        t.shortName.includes(q) ||
        t.symbol.includes(q) ||
        t.companyName.toUpperCase().includes(q) ||
        t.sector.toUpperCase().includes(q)
    ).slice(0, 6);
  }, [query]);

  useLayoutEffect(() => {
    if (!showDropdown || matches.length === 0) return undefined;

    let rafId = 0;
    const updateDropdownPosition = () => {
      const rect = formRef.current?.getBoundingClientRect();
      const dropdown = dropdownRef.current;
      if (rect && dropdown) {
        dropdown.style.visibility =
          rect.bottom < 0 || rect.top > window.innerHeight ? 'hidden' : 'visible';
        dropdown.style.transform = `translate3d(${rect.left}px, ${rect.bottom + 8}px, 0)`;
        dropdown.style.width = `${rect.width}px`;
      }
      rafId = requestAnimationFrame(updateDropdownPosition);
    };

    updateDropdownPosition();
    return () => cancelAnimationFrame(rafId);
  }, [showDropdown, matches.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingAnalyse) return;
    const typed = query.trim().toUpperCase();
    const matched = INDIAN_TICKERS.find(
      (t) => t.shortName === typed || t.symbol === typed || typed.includes(t.shortName)
    );
    const targetSymbol = matched?.symbol ?? selectedSymbol;
    setSubmittingAnalyse(true);
    triggerPulse();
    setTimeout(() => {
      setSubmittingAnalyse(false);
      setAnalyseSuccess(true);
      setTimeout(() => {
        navigate(`/desk?symbol=${encodeURIComponent(targetSymbol)}&run=1`);
      }, 220);
    }, 180);
  };

  const handleVoiceInput = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SR = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SR) {
      setVoiceShakeKey((k) => k + 1);
      setQuery('RELIANCE');
      setShowDropdown(true);
      setStatus('listening', 'Voice unsupported here; prefilled RELIANCE');
      setMicLevel(0.65);
      setTimeout(() => setMicLevel(0), 1200);
      return;
    }

    let cleanupAudio = () => {};
    if (navigator.mediaDevices?.getUserMedia) {
      void navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (!AudioCtx) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          const ctx = new AudioCtx();
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          const buf = new Uint8Array(analyser.frequencyBinCount);
          let active = true;
          const sample = () => {
            if (!active) return;
            analyser.getByteFrequencyData(buf);
            let sum = 0;
            for (let i = 0; i < buf.length; i++) sum += buf[i]!;
            setMicLevel(Math.min(1, sum / (buf.length * 90)));
            requestAnimationFrame(sample);
          };
          sample();
          cleanupAudio = () => {
            active = false;
            setMicLevel(0);
            stream.getTracks().forEach((t) => t.stop());
            void ctx.close().catch(() => {});
          };
        })
        .catch(() => {});
    }

    const rec = new SR();
    rec.lang = 'en-IN';
    setListeningVoice(true);
    setStatus('listening', 'Listening to microphone...');
    rec.onresult = (evt) => {
      const transcript = evt.results[0]?.[0]?.transcript ?? '';
      setQuery(transcript);
      setShowDropdown(true);
    };
    rec.onerror = () => {
      setListeningVoice(false);
      cleanupAudio();
    };
    rec.onend = () => {
      setListeningVoice(false);
      cleanupAudio();
    };
    rec.start();
  };

  const langSamples: Record<SupportedLanguage, { label: string; text: string }> = {
    en: {
      label: 'English',
      text: 'The model estimates a 62% chance Reliance beats NIFTY 50 over 4 weeks, backed by Jio ARPU expansion [D1].',
    },
    hi: {
      label: 'हिन्दी',
      text: 'मॉडल का अनुमान है कि अगले 4 हफ्तों में रिलायंस के निफ्टी 50 से आगे रहने की 62% संभावना है [D1]।',
    },
    bn: {
      label: 'বাংলা',
      text: 'মডেলের অনুমান অনুযায়ী আগামী ৪ সপ্তাহে রিলায়েন্স নিফটি ৫০-কে ছাড়িয়ে যাওয়ার সম্ভাবনা ৬২% [D1]।',
    },
    ta: {
      label: 'தமிழ்',
      text: 'அடுத்த 4 வாரங்களில் ரிலையன்ஸ் நிஃப்டி 50-ஐ விட சிறப்பாக செயல்பட 62% வாய்ப்பு உள்ளதாக மாடல் மதிப்பிடுகிறது [D1].',
    },
    mr: {
      label: 'मराठी',
      text: 'पुढील ४ आठवड्यांत रिलायन्स निफ्टी ५० पेक्षा पुढे जाण्याची ६२% शक्यता मॉडेलने वर्तवली आहे [D1].',
    },
    te: {
      label: 'తెలుగు',
      text: 'రాబోయే 4 వారాల్లో రిలయన్స్ నిఫ్టీ 50 కంటే మెరుగ్గా ఉండే అవకాశం 62% అని మోడల్ అంచనా వేస్తోంది [D1].',
    },
  };

  return (
    <motion.div
      initial="initial"
      animate="animate"
      variants={staggerContainer}
      className="space-y-12"
    >
      {/* Hero Section */}
      <section data-no-overlap="true" className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
        <div className="lg:col-span-5 flex justify-center lg:order-2 min-w-0">
          <CoreOrbSlot size="hero" />
        </div>

        <motion.div
          variants={fadeRise}
          className="lg:col-span-7 lg:order-1 space-y-6 min-w-0 relative rounded-3xl bg-gradient-to-br from-[var(--bg-0)]/85 via-[var(--bg-0)]/55 to-transparent p-2 sm:p-3 backdrop-blur-[2px]"
        >
          <div className="space-y-3">
            <p className="font-mono text-xs tracking-wider text-[var(--accent-1)]">
              <ShinyText
                text="EXXA · AI RESEARCH DESK"
                color="var(--accent-1)"
                shineColor="#ffffff"
                speed={4.5}
              />
            </p>
            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[var(--tx-1)] leading-[1.22] pb-0.5">
              <BlurText
                as="span"
                text={t('Find the signal.')}
                delay={70}
                animateBy="words"
                direction="bottom"
                trigger="load"
                className="inline-flex mr-2"
              />
              <GradientText
                colors={['#7fb2ff', '#4f6bff', '#8b7bff']}
                animationSpeed={6}
                className="inline-flex"
              >
                {t('Ignore')}
              </GradientText>{' '}
              {t('the noise.')}
            </h1>
            <p className="max-w-xl text-base sm:text-lg text-[var(--tx-2)]">
              {t('Cited research. Honest probabilities. Paper-only portfolios. Built to resist market hype and prompt injection across Indian equities.')}
            </p>
          </div>

          {/* Glass Command Bar (2-Row Aligned Grid + ClickSpark + Magnet CTA) */}
          <ClickSpark sparkColor="#6ea8ff" sparkCount={8} sparkRadius={16}>
          <form ref={formRef} onSubmit={handleSubmit} className="relative" data-no-overlap="true">
            <div className="glass p-2.5 min-[375px]:p-3 sm:p-3.5 space-y-2 sm:space-y-3">
              <div className="grid grid-cols-1 min-[375px]:grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2.5">
                <div className="relative flex items-center gap-2.5 px-2 min-w-0 rounded-xl bg-[var(--surface-2)]/60 border border-[var(--line)]">
                  <Search className="h-4 w-4 text-[var(--accent-1)] shrink-0" aria-hidden="true" />
                  <label htmlFor="home-command-input" className="sr-only">
                    {t('Ask EXXA to analyze an NSE company')}
                  </label>
                  <input
                    id="home-command-input"
                    value={query}
                    onFocus={() => {
                      setShowDropdown(true);
                      setStatus('listening', 'Selecting NSE equity');
                    }}
                    onBlur={() => setTimeout(() => setShowDropdown(false), 180)}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setShowDropdown(true);
                      setStatus('listening', `Typing ${e.target.value || '...'}`);
                    }}
                    placeholder={t('Ask EXXA...')}
                    className="w-full min-h-[44px] bg-transparent text-sm sm:text-base text-[var(--tx-1)] placeholder:text-[var(--tx-3)] focus:outline-none min-w-0"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 sm:contents">
                  <motion.button
                    key={voiceShakeKey}
                    type="button"
                    onClick={handleVoiceInput}
                    animate={
                      voiceShakeKey > 0
                        ? { x: [0, -5, 5, -3, 3, 0] }
                        : undefined
                    }
                    transition={{ duration: 0.35 }}
                    whileTap={{ scale: 0.94 }}
                    aria-label="Voice query input"
                    className={`relative flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--line)] cursor-pointer transition-colors shrink-0 ${
                      listeningVoice
                        ? 'bg-[var(--surface-3)] text-[var(--accent-1)] border-[var(--accent-1)]'
                        : 'text-[var(--tx-2)] hover:text-[var(--tx-1)] hover:bg-[var(--surface-2)]'
                    }`}
                  >
                    {listeningVoice && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-xl border border-[var(--accent-1)] animate-ping opacity-60"
                      />
                    )}
                    <Mic className="h-4 w-4 relative z-10" />
                  </motion.button>
                  <Magnet padding={28} magnetStrength={0.18}>
                    <Button
                      type="submit"
                      loading={submittingAnalyse}
                      success={analyseSuccess}
                      iconRight={<ArrowRight className="h-4 w-4" />}
                    >
                      {t('Analyse')}
                    </Button>
                  </Magnet>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-1 pt-2.5 border-t border-[var(--line)] text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-[var(--tx-3)] whitespace-nowrap max-[420px]:sr-only">{t('Target:')}</span>
                  <SelectField
                    ariaLabel={t('Selected ticker')}
                    size="sm"
                    value={selectedSymbol}
                    onValueChange={setSelectedSymbol}
                    options={INDIAN_TICKERS.map((t) => ({
                      value: t.symbol,
                      label: t.shortName,
                    }))}
                    className="font-mono"
                  />
                </div>

                <div role="group" aria-label={t('Forecast horizon')} className="flex items-center gap-1.5">
                  <span className="text-[var(--tx-3)] whitespace-nowrap mr-1 max-[420px]:sr-only">{t('Horizon:')}</span>
                  {([7, 28, 84] as const).map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setHorizonDays(days)}
                      className={`h-8 rounded-lg px-1.5 min-[375px]:px-2.5 font-mono text-xs cursor-pointer transition-colors whitespace-nowrap ${
                        horizonDays === days
                          ? 'bg-[image:var(--accent-grad)] text-white font-semibold'
                          : 'bg-[var(--surface-2)] text-[var(--tx-2)] hover:text-[var(--tx-1)] border border-[var(--line)]'
                      }`}
                    >
                      {days === 7 ? '1W' : days === 28 ? '4W' : '12W'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Autocomplete Dropdown */}
            {showDropdown &&
              matches.length > 0 &&
              createPortal(
                <div
                  ref={dropdownRef}
                  role="listbox"
                  aria-label={t('NSE stock suggestions')}
                  className="fixed z-[var(--z-modal)] max-h-72 overflow-y-auto rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-strong)] p-2 shadow-2xl backdrop-blur-xl"
                  style={{ top: 0, left: 0, width: 0, visibility: 'hidden', willChange: 'transform' }}
                >
                  {matches.map((t) => {
                    const pct = ((t.basePrice - t.prevClose) / t.prevClose) * 100;
                    return (
                      <button
                        key={t.symbol}
                        type="button"
                        role="option"
                        aria-selected={selectedSymbol === t.symbol}
                        onMouseDown={(ev) => {
                          ev.preventDefault();
                          setSelectedSymbol(t.symbol);
                          setQuery(t.shortName);
                          setShowDropdown(false);
                          navigate(`/desk?symbol=${encodeURIComponent(t.symbol)}&run=1`);
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-sky-500/12 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-sky-400">
                              {t.shortName}
                            </span>
                            <span className="text-xs font-medium text-[var(--tx-1)] truncate">
                              {t.companyName}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--tx-3)]">{t.sector}</div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <Sparkline
                            values={[t.prevClose * 0.99, t.prevClose, t.basePrice * 0.996, t.basePrice]}
                            positive={pct >= 0}
                            width={56}
                            height={20}
                          />
                          <div className="text-right font-mono text-xs tabular-nums">
                            <div className="text-[var(--tx-1)]">₹{t.basePrice.toFixed(1)}</div>
                            <div className={pct >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'}>
                              {pct >= 0 ? '+' : ''}
                              {pct.toFixed(2)}%
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>,
                document.body
              )}
          </form>
          </ClickSpark>
        </motion.div>
      </section>

      {/* Block 1: Single-row 48px Indices Ticker */}
      <MarketTicker indices={marketData?.indices ?? []} replay={marketData?.replay} />

      {/* Block 2: Responsive Watchlist Card Grid */}
      <WatchlistGrid
        tickers={
          marketData?.tickers ??
          INDIAN_TICKERS.slice(0, 8).map((t) => ({
            symbol: t.symbol,
            shortName: t.shortName,
            price: t.basePrice,
            changePct: ((t.basePrice - t.prevClose) / t.prevClose) * 100,
          }))
        }
        onSelect={(sym) => navigate(`/desk?symbol=${encodeURIComponent(sym)}&run=1`)}
      />

      {/* 4 Quick Action Cards (Equal Height Auto-Fit Grid, 44x44 Icon Tile) */}
      <section
        aria-label={t('Quick workflows')}
        data-no-overlap="true"
        data-card-row="true"
        data-orb="dim"
        className="grid gap-5 items-stretch"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}
      >
        <GlassCard animateIn className="exxa-card-grid gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--surface-2)] border border-[var(--line)] text-[var(--accent-1)]">
            <TrendingUp className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 min-w-0">
            <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
              {t('Research a Company')}
            </h2>
            <p className="text-xs text-[var(--tx-2)] leading-relaxed">
              {t('Watch Bull, Bear, and Quant-Skeptic debate live filings and verify every quote.')}
            </p>
          </div>
          <div className="mt-auto pt-2">
            <Button
              size="sm"
              variant="secondary"
              className="w-full justify-between"
              onClick={() => navigate('/desk?symbol=RELIANCE.NS&run=1')}
              iconRight={<ArrowRight className="h-3.5 w-3.5" />}
            >
              {t('Open RELIANCE Desk')}
            </Button>
          </div>
        </GlassCard>

        <GlassCard animateIn className="exxa-card-grid gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/12 border border-amber-400/20 text-[var(--warn)]">
            <Zap className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 min-w-0">
            <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
              {t('Run a Market Shock')}
            </h2>
            <p className="text-xs text-[var(--tx-2)] leading-relaxed">
              {t('Test RBI rate hikes, fake fraud rumours, and prompt-injection attacks in Judge Mode.')}
            </p>
          </div>
          <div className="mt-auto pt-2">
            <Button
              size="sm"
              variant="secondary"
              className="w-full justify-between"
              onClick={() => setJudgeDockOpen(true)}
              iconRight={<ArrowRight className="h-3.5 w-3.5" />}
            >
              {t('Launch Shock Lab')}
            </Button>
          </div>
        </GlassCard>

        <GlassCard animateIn className="exxa-card-grid gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/12 border border-emerald-400/20 text-[var(--bull)]">
            <Briefcase className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 min-w-0">
            <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
              {t('Paper Portfolio & Risk')}
            </h2>
            <p className="text-xs text-[var(--tx-2)] leading-relaxed">
              Explore the ₹10,00,000 Quarter-Kelly portfolio, position limits, and 5 stress tests.
            </p>
          </div>
          <div className="mt-auto pt-2">
            <Button
              size="sm"
              variant="secondary"
              className="w-full justify-between"
              onClick={() => navigate('/portfolio')}
              iconRight={<ArrowRight className="h-3.5 w-3.5" />}
            >
              {t('Review Portfolio')}
            </Button>
          </div>
        </GlassCard>

        <GlassCard animateIn className="exxa-card-grid gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/12 border border-indigo-400/20 text-[var(--accent-3)]">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 min-w-0">
            <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
              {t('Explain Like I Am New')}
            </h2>
            <p className="text-xs text-[var(--tx-2)] leading-relaxed">
              {t('Plain-language summaries in 6 Indian languages with everyday analogies and voice playback.')}
            </p>
          </div>
          <div className="mt-auto pt-2">
            <Button
              size="sm"
              variant="secondary"
              className="w-full justify-between"
              onClick={() => navigate('/explain')}
              iconRight={<ArrowRight className="h-3.5 w-3.5" />}
            >
              {t('Open Explainer')}
            </Button>
          </div>
        </GlassCard>
      </section>

      {/* Architecture Metrics Strip with Animated CountUp */}
      <Animated variant="fadeRise">
        <section
          aria-label={t('EXXA verification metrics')}
          data-no-overlap="true"
          data-card-row="true"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
        >
          <GlassCard padding="sm" className="exxa-card-grid gap-1 text-center">
            <div className="font-mono text-2xl font-bold text-[var(--accent-1)] tabular-nums">
              <CountUp to={6} duration={1.1} />
            </div>
            <div className="text-xs font-medium text-[var(--tx-1)]">{t('Specialised Agents')}</div>
            <div className="text-[11px] text-[var(--tx-3)]">{t('Adversarial & Quant')}</div>
          </GlassCard>
          <GlassCard padding="sm" className="exxa-card-grid gap-1 text-center">
            <div className="font-mono text-2xl font-bold text-[var(--bull)] tabular-nums">
              <CountUp to={100} suffix="%" duration={1.2} />
            </div>
            <div className="text-xs font-medium text-[var(--tx-1)]">{t('Quote Verification')}</div>
            <div className="text-[11px] text-[var(--tx-3)]">{t('Server verbatim audit')}</div>
          </GlassCard>
          <GlassCard padding="sm" className="exxa-card-grid gap-1 text-center">
            <div className="font-mono text-2xl font-bold text-[var(--tx-1)] tabular-nums">
              <CountUp to={10} prefix="₹" suffix="L" duration={1.2} />
            </div>
            <div className="text-xs font-medium text-[var(--tx-1)]">{t('Paper Portfolio')}</div>
            <div className="text-[11px] text-[var(--tx-3)]">{t('Quarter-Kelly risk cap')}</div>
          </GlassCard>
          <GlassCard padding="sm" className="exxa-card-grid gap-1 text-center">
            <div className="font-mono text-2xl font-bold text-[var(--accent-3)] tabular-nums">
              <CountUp to={6} duration={1.1} />
            </div>
            <div className="text-xs font-medium text-[var(--tx-1)]">{t('Indian Languages')}</div>
            <div className="text-[11px] text-[var(--tx-3)]">{t('Multi-script defense')}</div>
          </GlassCard>
        </section>
      </Animated>

      {/* Short Teaser Cards Linking to Dedicated Routes */}
      <section aria-label={t('Explore EXXA architecture and languages')} data-no-overlap="true" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch" data-card-row="true">
          <GlassCard animateIn className="exxa-card-grid gap-3">
            <div className="font-mono text-xs text-[var(--bull)]">            01 · {t('Manipulation Shield')}</div>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
                {t('Injection & Rumour Defense')}
              </h2>
              <p className="text-xs text-[var(--tx-2)] leading-relaxed">
                {t('Zero-width stripping, Hindi/Bengali/English heuristics & shingle hype detection.')}
              </p>
            </div>
            <div className="mt-auto pt-2">
              <Button size="sm" variant="secondary" onClick={() => navigate('/shield')} iconRight={<ArrowRight className="h-3.5 w-3.5" />}>
                {t('Inspect Shield')}
              </Button>
            </div>
          </GlassCard>

          <GlassCard animateIn className="exxa-card-grid gap-3">
            <div className="font-mono text-xs text-[var(--warn)]">            02 · {t('Market Shock Lab')}</div>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
                {t('Live Stress & Poison Tests')}
              </h2>
              <p className="text-xs text-[var(--tx-2)] leading-relaxed">
                {t('Fire real RBI macro shocks, fake rumours, or poisoned docs and inspect the diff.')}
              </p>
            </div>
            <div className="mt-auto pt-2">
              <Button size="sm" variant="secondary" onClick={() => navigate('/shock')} iconRight={<ArrowRight className="h-3.5 w-3.5" />}>
                {t('Open Shock Lab')}
              </Button>
            </div>
          </GlassCard>

          <GlassCard animateIn className="exxa-card-grid gap-3">
            <div className="font-mono text-xs text-[var(--accent-1)]">            03 · {t('How EXXA Thinks')}</div>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
                {t('6 Agents & Verbatim Audit')}
              </h2>
              <p className="text-xs text-[var(--tx-2)] leading-relaxed">
                {t('Explore the 4 safeguard gates, Bull/Bear/Quant roles & server citation proofs.')}
              </p>
            </div>
            <div className="mt-auto pt-2">
              <Button size="sm" variant="secondary" onClick={() => navigate('/about')} iconRight={<ArrowRight className="h-3.5 w-3.5" />}>
                {t('Meet the Agents')}
              </Button>
            </div>
          </GlassCard>

          <GlassCard animateIn className="exxa-card-grid gap-3">
            <div className="font-mono text-xs text-[var(--accent-3)]">            04 · {t('Brier Ledger')}</div>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-[var(--tx-1)]">
                {t('Honest Probability Calibration')}
              </h2>
              <p className="text-xs text-[var(--tx-2)] leading-relaxed">
                {t('Compare predicted NIFTY 50 outperformance odds against resolved outcomes.')}
              </p>
            </div>
            <div className="mt-auto pt-2">
              <Button size="sm" variant="secondary" onClick={() => navigate('/forecasts')} iconRight={<ArrowRight className="h-3.5 w-3.5" />}>
                {t('View Brier Ledger')}
              </Button>
            </div>
          </GlassCard>
        </div>

        {/* Built for First-Time Indian Investors (6 Languages) */}
        <GlassCard className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-1)]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{t('6 Indian Languages · Plain Language')}</span>
            </div>
            <h2 className="font-display text-xl font-semibold text-[var(--tx-1)]">
              {t('Built for first-time investors')}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(langSamples) as SupportedLanguage[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    language === code
                      ? 'bg-[image:var(--accent-grad)] text-white'
                      : 'border border-[var(--line)] text-[var(--tx-2)] hover:text-[var(--tx-1)]'
                  }`}
                >
                  {langSamples[code].label}
                </button>
              ))}
            </div>
            <blockquote
              lang={language}
              className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-4 text-sm text-[var(--tx-1)] leading-relaxed"
            >
              {langSamples[language].text}
            </blockquote>
          </div>

          <div className="flex items-center justify-between text-xs text-[var(--tx-3)] pt-2 border-t border-[var(--line)]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[var(--bull)]" aria-hidden="true" />
              <span>{t('No broker keys · Paper trades only')}</span>
            </span>
            <button
              type="button"
              onClick={() => navigate('/explain')}
              className="font-medium text-[var(--accent-1)] hover:underline cursor-pointer"
            >
              {t('Open Explainer')} →
            </button>
          </div>
        </GlassCard>
      </section>
    </motion.div>
  );
}
