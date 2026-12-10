import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import { api } from '../lib/api';
import { useAppStore } from '../lib/appStore';
import { useI18n } from '../lib/i18n';
import type { ReadingLevel, SupportedLanguage } from '../../shared/schemas';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { PillTabs } from '../components/ui/PillTabs';
import { fadeRise } from '../motion/presets';

export function SettingsPage() {
  const t = useI18n();
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const readingLevel = useAppStore((s) => s.readingLevel);
  const setReadingLevel = useAppStore((s) => s.setReadingLevel);
  const horizonDays = useAppStore((s) => s.horizonDays);
  const setHorizonDays = useAppStore((s) => s.setHorizonDays);

  return (
    <motion.div initial="initial" animate="animate" variants={fadeRise} className="max-w-3xl mx-auto space-y-6">
      <div>
        <div className="font-mono text-xs text-[var(--accent-1)]">{t('PREFERENCES')}</div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tx-1)]">
          {t('Workspace Settings')}
        </h1>
        <p className="text-sm text-[var(--tx-2)]">
          {t('Configure appearance, regional explanation script, and default research horizon.')}
        </p>
      </div>

      <GlassCard className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-[var(--tx-1)]">{t('Theme Surface')}</h2>
            <p className="text-xs text-[var(--tx-2)]">
              {t('Switch between Midnight Ink (Dark) and Frosted Ice (Light).')}
            </p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={toggleTheme}
            iconLeft={theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          >
            {t(theme === 'dark' ? 'Switch to Light' : 'Switch to Dark')}
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-[var(--tx-1)]">
              {t('Website & Explanation Language')}
            </h2>
            <p className="text-xs text-[var(--tx-2)]">
              {t('Changes the interface language and the language used for summaries and voice playback.')}
            </p>
          </div>
          <PillTabs
            ariaLabel={t('Website language')}
            value={language}
            onChange={(v) => setLanguage(v as SupportedLanguage)}
            options={[
              { value: 'en', label: 'EN' },
              { value: 'hi', label: 'हिन्दी' },
              { value: 'bn', label: 'বাংলা' },
              { value: 'ta', label: 'தமிழ்' },
              { value: 'mr', label: 'मराठी' },
              { value: 'te', label: 'తెలుగు' },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-[var(--tx-1)]">
              {t('Reading Level & Horizon')}
            </h2>
            <p className="text-xs text-[var(--tx-2)]">
              {t('Default depth and forecast window for new NSE analyses.')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <PillTabs
              ariaLabel="Default reading level"
              value={readingLevel}
              onChange={(v) => setReadingLevel(v as ReadingLevel)}
              options={[
                { value: 'simple', label: t('Simple') },
                { value: 'standard', label: t('Standard') },
              ]}
            />
            <PillTabs
              ariaLabel="Default horizon"
              value={String(horizonDays)}
              onChange={(v) => setHorizonDays(Number(v) as 7 | 28 | 84)}
              options={[
                { value: '7', label: '1W' },
                { value: '28', label: '4W' },
                { value: '84', label: '12W' },
              ]}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-[var(--tx-1)]">
              {t('Demo Workspace Reset')}
            </h2>
            <p className="text-xs text-[var(--tx-2)]">
              {t('Restore the ₹10,00,000 paper portfolio and clear injected shock items.')}
            </p>
          </div>
          <Button
            size="sm"
            variant="danger"
            iconLeft={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={() =>
              void api.resetDemo().then(() => toast.success(t('Demo workspace restored cleanly.')))
            }
          >
            {t('Reset Demo Data')}
          </Button>
        </div>
      </GlassCard>
    </motion.div>
  );
}
