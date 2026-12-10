import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export interface PillNavItem {
  label: string;
  href: string;
  ariaLabel?: string;
}

interface PillNavProps {
  logo: ReactNode;
  logoAlt: string;
  logoHref: string;
  items: PillNavItem[];
  activeHref?: string;
  ariaLabel?: string;
  [key: string]: unknown;
}

export default function PillNav({ logo, logoAlt, logoHref, items, activeHref = '', ariaLabel }: PillNavProps) {
  return (
    <nav aria-label={ariaLabel} className="flex items-center gap-1">
      <Link to={logoHref} aria-label={logoAlt} className="flex h-9 w-9 items-center justify-center">{logo}</Link>
      {items.map((item) => (
        <Link
          key={item.href}
          to={item.href}
          aria-label={item.ariaLabel}
          aria-current={activeHref === item.href ? 'page' : undefined}
          className={`rounded-full px-3 py-2 text-xs font-medium ${activeHref === item.href ? 'bg-[var(--accent-2)] text-white' : 'text-[var(--tx-2)] hover:text-[var(--tx-1)]'}`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}