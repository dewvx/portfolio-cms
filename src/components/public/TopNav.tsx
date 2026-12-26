'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  type Locale,
  getPublicUiCopy,
} from './i18n';

export type TopNavProps = {
  siteName: string;
  showAbout: boolean;
  showFocusAreas: boolean;
  showWorks: boolean;
  showContact: boolean;
  hrefPrefix?: string;
  locale?: Locale;
};

export function TopNav({
  siteName,
  showAbout,
  showFocusAreas,
  showWorks,
  showContact,
  hrefPrefix = '',
  locale = DEFAULT_LOCALE,
}: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = getPublicUiCopy(locale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const handleSelectLocale = (nextLocale: Locale) => {
    if (nextLocale === locale) return;
    document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = nextLocale;
    window.location.reload();
  };

  const navItems = [
    showAbout ? { id: 'about', label: t.nav.about, en: 'About' } : null,
    showFocusAreas ? { id: 'focus-areas', label: t.nav.focusAreas, en: 'Focus' } : null,
    showWorks ? { id: 'works', label: t.nav.works, en: 'Works' } : null,
    showContact ? { id: 'contact', label: t.nav.contact, en: 'Contact' } : null,
  ].filter((item): item is { id: string; label: string; en: string } => item !== null);

  const homeHref = hrefPrefix ? '/' : '#top';

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090B]/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href={homeHref}
          className="group flex min-w-0 items-center gap-2.5 rounded-lg text-[#F5F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451]"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#F5C451]/60 bg-[#14141B] font-display text-sm font-bold text-[#F5C451] shadow-[0_0_16px_-4px_rgba(245,196,81,0.45)] transition-transform duration-300 group-hover:scale-105"
          >
            {siteName.trim().charAt(0).toUpperCase() || 'P'}
          </span>
          <span className="font-display truncate text-sm font-bold tracking-tight text-[#F5F3EE] sm:text-base">
            {siteName}
          </span>
        </Link>

        <div className="flex items-center gap-2">
          {navItems.length > 0 && (
            <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
              {navItems.map((item) => (
                <a
                  key={item.id}
                  href={`${hrefPrefix}#${item.id}`}
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-[#F5C451] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451]"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          )}

          <div
            role="group"
            aria-label={t.nav.switchLanguage}
            className="inline-flex shrink-0 items-center rounded-lg border border-white/15 bg-white/[0.04] p-0.5 text-[11px] font-bold"
          >
            {(['th', 'en'] as const).map((code) => {
              const active = locale === code;
              return (
                <button
                  key={code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectLocale(code)}
                  className={`font-display rounded-md px-2 py-1 uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451] ${
                    active
                      ? 'bg-[#F5C451] text-[#09090B]'
                      : 'text-zinc-400 hover:bg-white/10 hover:text-[#F5F3EE]'
                  }`}
                >
                  {code}
                </button>
              );
            })}
          </div>

          {navItems.length > 0 && (
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] text-[#F5F3EE] transition-colors hover:border-[#F5C451]/50 hover:text-[#F5C451] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451] md:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
        </div>
      </div>

      {menuOpen && navItems.length > 0 && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-white/10 bg-[#09090B]/95 px-4 pb-4 pt-2 backdrop-blur-xl md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {navItems.map((item) => (
              <li key={item.id}>
                <a
                  href={`${hrefPrefix}#${item.id}`}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#F5F3EE] transition-colors hover:bg-white/[0.06] hover:text-[#F5C451]"
                >
                  <span>{item.label}</span>
                  <span className="font-display text-xs uppercase tracking-wider text-zinc-500">
                    {item.en}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
