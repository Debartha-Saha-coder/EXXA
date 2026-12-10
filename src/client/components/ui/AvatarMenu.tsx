import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { LayoutDashboard, LogIn, LogOut, Settings, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthStore } from '../../lib/authStore';
import { useI18n } from '../../lib/i18n';

export function AvatarMenu() {
  const t = useI18n();
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const navigate = useNavigate();

  if (!user) {
    return (
      <Link
        to="/sign-in"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--glass-border)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--tx-1)] transition-all hover:border-[var(--line-strong)] hover:bg-[var(--surface-3)] active:scale-95 whitespace-nowrap shrink-0"
      >
        <LogIn className="h-3.5 w-3.5 text-[var(--accent-1)]" aria-hidden="true" />
        <span className="hidden sm:inline">{t('Sign In')}</span>
      </Link>
    );
  }

  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'EX';

  const handleSignOut = async () => {
    await signOut();
    toast.success(t('Signed out'));
    navigate('/');
  };

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`${t('Account menu')} ${user.name}`}
          className="inline-flex h-9 items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--surface-2)] px-2 text-xs font-medium text-[var(--tx-1)] transition-all hover:border-[var(--line-strong)] hover:bg-[var(--surface-3)] active:scale-95 cursor-pointer shrink-0"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[image:var(--accent-grad)] text-[10px] font-bold text-white">
            {initials}
          </span>
          <span className="hidden lg:inline max-w-[96px] truncate">{user.name}</span>
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          sideOffset={8}
          align="end"
          className="glass-solid z-50 min-w-[200px] p-1.5 shadow-2xl border border-[var(--line-strong)] bg-[var(--bg-2)]"
        >
          <div className="px-2.5 py-2 border-b border-[var(--line)] mb-1">
            <p className="text-xs font-semibold text-[var(--tx-1)] truncate">{user.name}</p>
            <p className="text-[11px] text-[var(--tx-3)] truncate">
              {user.role === 'judge' ? t('Judge Guest Session') : user.email}
            </p>
          </div>

          <DropdownMenu.Item asChild>
            <Link
              to="/dashboard"
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[var(--tx-2)] outline-none hover:bg-[var(--surface-3)] hover:text-[var(--tx-1)] focus:bg-[var(--surface-3)] focus:text-[var(--tx-1)]"
            >
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('Dashboard')}</span>
            </Link>
          </DropdownMenu.Item>

          <DropdownMenu.Item asChild>
            <Link
              to="/profile"
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[var(--tx-2)] outline-none hover:bg-[var(--surface-3)] hover:text-[var(--tx-1)] focus:bg-[var(--surface-3)] focus:text-[var(--tx-1)]"
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('Profile')}</span>
            </Link>
          </DropdownMenu.Item>

          <DropdownMenu.Item asChild>
            <Link
              to="/settings"
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[var(--tx-2)] outline-none hover:bg-[var(--surface-3)] hover:text-[var(--tx-1)] focus:bg-[var(--surface-3)] focus:text-[var(--tx-1)]"
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('Settings')}</span>
            </Link>
          </DropdownMenu.Item>

          <DropdownMenu.Separator className="my-1 h-px bg-[var(--line)]" />

          <DropdownMenu.Item
            onSelect={() => void handleSignOut()}
            className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[var(--bear)] outline-none hover:bg-[var(--bear-soft)] focus:bg-[var(--bear-soft)] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('Sign Out')}</span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
