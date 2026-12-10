import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import * as Slider from '@radix-ui/react-slider';
import { toast } from 'sonner';
import { BookOpen, Mic, ShieldCheck, Square, Volume2 } from 'lucide-react';
import type { ExplainOutput, ReadingLevel, SupportedLanguage } from '../../shared/schemas';
import { api } from '../lib/api';
import { useAppStore } from '../lib/appStore';
import { useI18n } from '../lib/i18n';
import { useCoreStore } from '../features/core-orb/coreStore';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { PillTabs } from '../components/ui/PillTabs';
import { fadeRise } from '../motion/presets';

const LANGUAGES: Array<{ code: SupportedLanguage; label: string; bcp47: string }> = [
  { code: 'en', label: 'English', bcp47: 'en-IN' },
  { code: 'hi', label: 'हिन्दी', bcp47: 'hi-IN' },
  { code: 'bn', label: 'বাংলা', bcp47: 'bn-IN' },
  { code: 'ta', label: 'தமிழ்', bcp47: 'ta-IN' },
  { code: 'mr', label: 'मराठी', bcp47: 'mr-IN' },
  { code: 'te', label: 'తెలుగు', bcp47: 'te-IN' },
];

const LEVEL_MAP: ReadingLevel[] = ['simple', 'standard', 'detailed'];

export function ExplainPage() {
  const navigate = useNavigate();
  const t = useI18n();
  const latestRun = useAppStore((s) => s.latestRun);
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const readingLevel = useAppStore((s) => s.readingLevel);
  const setReadingLevel = useAppStore((s) => s.setReadingLevel);
  const runAnalysis = useAppStore((s) => s.runAnalysis);
  const setCoreStatus = useCoreStore((s) => s.setStatus);

  const [explanation, setExplanation] = useState<ExplainOutput | null>(
    latestRun?.explanation ?? null
  );
  const [speaking, setSpeaking] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);

  useEffect(() => {
    if (!latestRun) {
      void runAnalysis({ symbol: 'RELIANCE.NS', horizonDays: 28, language, readingLevel });
    }
  }, [latestRun, language, readingLevel, runAnalysis]);

  useEffect(() => {
    if (!latestRun) return;
    void api
      .explainRun({ runId: latestRun.runId, language, readingLevel })
      .then((res) => setExplanation(res.data))
      .catch(() => setExplanation(latestRun.explanation));
  }, [latestRun, language, readingLevel]);

  const handleListen = () => {
    if (!explanation) return;
    if (!('speechSynthesis' in window)) {
      toast.info('Browser voice synthesis is unavailable here; reading transcript displayed.');
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const fullText = `${explanation.oneSentence} ${explanation.whatsHappening} ${explanation.analogy}`;
    const utter = new SpeechSynthesisUtterance(fullText);
    const langCfg = LANGUAGES.find((l) => l.code === language);
    utter.lang = langCfg?.bcp47 ?? 'en-IN';
    utter.rate = 0.95;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const handleAskVoice = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const SR = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SR) {
      setVoiceTranscript('Voice input is not supported in this browser; use the language pills or Desk.');
      return;
    }
    const rec = new SR();
    rec.lang = LANGUAGES.find((l) => l.code === language)?.bcp47 ?? 'en-IN';
    setCoreStatus('listening', 'Listening to your question...');
    rec.onresult = (e) => {
      const text = e.results[0]?.[0]?.transcript ?? '';
      setVoiceTranscript(`Heard: "${text}" — EXXA estimates are educational only, never buy/sell advice.`);
      setCoreStatus('idle');
    };
    rec.onerror = () => setCoreStatus('idle');
    rec.start();
  };

  const levelIdx = Math.max(0, LEVEL_MAP.indexOf(readingLevel));

  return (
    <motion.div initial="initial" animate="animate" variants={fadeRise} className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tx-1)]">
            {t('Explain Simply')}
          </h1>
          <p className="text-sm text-[var(--tx-2)]">
            {latestRun
              ? `${latestRun.companyName} (${latestRun.symbol}) · Plain words in 6 Indian languages`
              : 'Loading latest research run...'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={handleListen}
            iconLeft={speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          >
            {speaking ? 'Stop Voice' : 'Listen'}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={handleAskVoice}
            iconLeft={<Mic className="h-3.5 w-3.5" />}
          >
            Ask by Voice
          </Button>
        </div>
      </div>

      {/* Language & Reading Level Controls */}
      <GlassCard solid className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <PillTabs
            ariaLabel="Explanation language"
            value={language}
            onChange={(v) => setLanguage(v as SupportedLanguage)}
            options={LANGUAGES.map((l) => ({ value: l.code, label: l.label }))}
          />

          <div className="w-full sm:w-56 space-y-1.5">
            <div className="flex justify-between text-xs text-[var(--tx-2)]">
              <span>Reading level</span>
              <span className="font-mono capitalize text-sky-400">{readingLevel}</span>
            </div>
            <Slider.Root
              value={[levelIdx]}
              onValueChange={([idx]) => setReadingLevel(LEVEL_MAP[idx ?? 0] ?? 'simple')}
              min={0}
              max={2}
              step={1}
              aria-label="Reading level"
              className="relative flex h-5 w-full touch-none select-none items-center"
            >
              <Slider.Track className="relative h-1.5 w-full grow rounded-full bg-[var(--bg-2)]">
                <Slider.Range className="absolute h-full rounded-full bg-sky-400" />
              </Slider.Track>
              <Slider.Thumb className="block h-5 w-5 rounded-full border border-sky-300 bg-white shadow cursor-pointer" />
            </Slider.Root>
          </div>
        </div>

        {voiceTranscript && (
          <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 p-3 text-xs text-[var(--tx-1)]">
            {voiceTranscript}
          </div>
        )}
      </GlassCard>

      {explanation && (
        <div lang={explanation.language} className="space-y-5">
          <GlassCard className="space-y-2">
            <div className="text-xs font-semibold text-sky-400">In One Sentence</div>
            <p className="font-display text-lg sm:text-xl font-semibold text-[var(--tx-1)] leading-snug">
              {explanation.oneSentence}
            </p>
          </GlassCard>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            <GlassCard className="space-y-2">
              <div className="text-xs font-semibold text-sky-400">What Is Going On</div>
              <p className="text-sm text-[var(--tx-2)] leading-relaxed">
                {explanation.whatsHappening}
              </p>
            </GlassCard>

            <GlassCard className="space-y-2">
              <div className="text-xs font-semibold text-sky-400">Everyday Indian Analogy</div>
              <p className="text-sm text-[var(--tx-2)] leading-relaxed">{explanation.analogy}</p>
            </GlassCard>

            <GlassCard className="space-y-2">
              <div className="text-xs font-semibold text-[var(--bull)]">Why EXXA Estimates This</div>
              <p className="text-sm text-[var(--tx-2)] leading-relaxed">
                {explanation.whyExxaThinksThis}
              </p>
            </GlassCard>

            <GlassCard className="space-y-2">
              <div className="text-xs font-semibold text-[var(--bear)]">What Could Go Wrong</div>
              <p className="text-sm text-[var(--tx-2)] leading-relaxed">
                {explanation.whatCouldGoWrong}
              </p>
            </GlassCard>
          </div>

          <GlassCard className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--tx-1)]">
              <BookOpen className="h-4 w-4 text-sky-400" aria-hidden="true" />
              <span>Jargon-Free Glossary</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {explanation.glossary.map((item) => (
                <div
                  key={item.term}
                  className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-2)]/40 p-3 text-xs space-y-1"
                >
                  <div className="font-semibold text-[var(--tx-1)]">{item.term}</div>
                  <div className="text-[var(--tx-2)]">{item.plainMeaning}</div>
                </div>
              ))}
            </div>
          </GlassCard>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--tx-3)]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[var(--bull)]" aria-hidden="true" />
              <span>{explanation.disclosure}</span>
            </span>
            <Button size="sm" variant="secondary" onClick={() => navigate('/desk')}>
              Back to Research Desk
            </Button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
