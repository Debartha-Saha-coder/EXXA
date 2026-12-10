import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { LogOut, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuthStore } from '../lib/authStore';
import { useI18n } from '../lib/i18n';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { fadeRise } from '../motion/presets';

export function ProfilePage() {
  const t = useI18n();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const signOut = useAuthStore((s) => s.signOut);
  const [name, setName] = useState(user?.name ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(user?.name ?? '');
  }, [user?.name]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Display name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile(name.trim());
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <motion.div initial="initial" animate="animate" variants={fadeRise} className="max-w-lg mx-auto py-8">
        <GlassCard className="space-y-4 text-center">
          <UserCheck className="h-8 w-8 text-[var(--accent-1)] mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-[var(--tx-1)]">{t('Not signed in')}</h1>
          <p className="text-sm text-[var(--tx-2)]">
            Sign in with your EXXA account or enter as Judge Guest to manage your workspace profile.
          </p>
          <div className="flex justify-center gap-3">
            <Button onClick={() => navigate('/sign-in')}>Sign In</Button>
            <Button variant="secondary" onClick={() => navigate('/sign-up')}>
              Create Account
            </Button>
          </div>
        </GlassCard>
      </motion.div>
    );
  }

  return (
    <motion.div initial="initial" animate="animate" variants={fadeRise} className="max-w-2xl mx-auto space-y-6">
      <div>
        <div className="font-mono text-xs text-[var(--accent-1)]">ACCOUNT PROFILE</div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--tx-1)]">
          {t('Workspace Identity')}
        </h1>
      </div>

      <GlassCard className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-4">
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-2xl font-display text-lg font-bold text-white shrink-0"
              style={{ background: user.avatarColor }}
            >
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="font-display text-base font-semibold text-[var(--tx-1)]">{user.name}</div>
              <div className="text-xs text-[var(--tx-2)]">{user.email}</div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line-strong)] bg-[var(--surface-2)] px-2.5 py-1 font-mono text-xs text-[var(--accent-1)]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{user.role === 'judge' ? 'Judge Guest' : 'Analyst Member'}</span>
          </span>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium text-[var(--tx-2)] mb-1.5">
              Display Name
            </label>
            <input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3.5 text-sm text-[var(--tx-1)]"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button type="submit" loading={saving}>
              Save Profile
            </Button>
            <Button
              type="button"
              variant="danger"
              iconLeft={<LogOut className="h-4 w-4" />}
              onClick={() =>
                void signOut().then(() => {
                  toast.success('Signed out cleanly');
                  navigate('/');
                })
              }
            >
              Sign Out
            </Button>
          </div>
        </form>
      </GlassCard>
    </motion.div>
  );
}
