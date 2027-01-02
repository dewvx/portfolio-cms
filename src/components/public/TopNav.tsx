'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { SparkleStar } from './CraftOrnaments';
import { useGlidingHighlight } from './MotionPrimitives';
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  type Locale,
  getPublicUiCopy,
} from './i18n';

export type TopNavProps = {
  siteName: string;
  showShowcase?: boolean;
  showAbout: boolean;
  showFocusAreas: boolean;
  showWorks: boolean;
  showContact: boolean;
  hrefPrefix?: string;
  locale?: Locale;
};

export function TopNav({
  siteName,
  showShowcase = false,
  showAbout,
  showFocusAreas,
  showWorks,
  showContact,
  hrefPrefix = '',
  locale = DEFAULT_LOCALE,
}: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredNavId, setHoveredNavId] = useState<string | null>(null);
  const t = getPublicUiCopy(locale);
  const { containerRef: navHighlightRef, box: navHighlightBox } =
    useGlidingHighlight(hoveredNavId);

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
    showShowcase ? { id: 'showcase', label: t.nav.showcase, en: '3D Gallery' } : null,
    showAbout ? { id: 'about', label: t.nav.about, en: 'About' } : null,
    showFocusAreas ? { id: 'focus-areas', label: t.nav.focusAreas, en: 'Focus' } : null,
    showWorks ? { id: 'works', label: t.nav.works, en: 'Works' } : null,
    showContact ? { id: 'contact', label: t.nav.contact, en: 'Contact' } : null,
  ].filter((item): item is { id: string; label: string; en: string } => item !== null);

  const homeHref = hrefPrefix ? '/' : '#top';

  return (
    <header className="sticky top-0 z-40 border-b border-sky-300/20 bg-[#04091D]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={homeHref}
            className="group flex min-w-0 items-center gap-2.5 rounded-lg text-[#F5F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451]"
          >
            <span
              aria-hidden="true"
              className="glossy-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold text-[#F5C451] transition-transform duration-300 group-hover:scale-105"
            >
              {siteName.trim().charAt(0).toUpperCase() || 'D'}
            </span>
            <span className="font-display truncate text-sm font-bold tracking-tight text-[#F5F3EE] sm:text-base">
              {siteName}
            </span>
          </Link>

          {/* @dxvvgraphics_ Poster Registration Pill */}
          <span
            aria-hidden="true"
            className="hidden items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-400/10 px-2.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-[0.2em] text-sky-200 lg:inline-flex"
          >
            <SparkleStar className="h-2.5 w-2.5 text-[#F5C451]" />
            <span>DXVV</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {navItems.length > 0 && (
            <nav
              ref={navHighlightRef}
              aria-label="Primary navigation"
              onPointerLeave={() => setHoveredNavId(null)}
              className="relative hidden items-center gap-1 md:flex"
            >
              <span
                aria-hidden="true"
                style={{
                  transform: `translate3d(${navHighlightBox.left}px, ${navHighlightBox.top}px, 0)`,
                  width: `${navHighlightBox.width}px`,
                  height: `${navHighlightBox.height}px`,
                }}
                className={`gliding-pill pointer-events-none absolute left-0 top-0 rounded-lg border border-sky-300/30 bg-sky-400/15 shadow-[0_0_18px_-6px_rgba(56,189,248,0.5)] ${
                  navHighlightBox.visible ? 'opacity-100' : 'opacity-0'
                }`}
              />
              {navItems.map((item) => (
                <a
                  key={item.id}
                  data-highlight-id={item.id}
                  onPointerEnter={() => setHoveredNavId(item.id)}
                  onFocus={() => setHoveredNavId(item.id)}
                  href={`${hrefPrefix}#${item.id}`}
                  className="tap-spring relative z-10 rounded-lg px-3.5 py-2 text-sm font-medium text-sky-100/85 transition-colors hover:text-[#F5C451] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451]"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          )}

          <div
            role="group"
            aria-label={t.nav.switchLanguage}
            className="inline-flex shrink-0 items-center rounded-lg border border-sky-300/25 bg-[#081538]/80 p-0.5 text-[11px] font-bold"
          >
            {(['th', 'en'] as const).map((code) => {
              const active = locale === code;
              return (
                <button
                  key={code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectLocale(code)}
                  className={`tap-spring font-display rounded-md px-2 py-1 uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451] ${
                    active
                      ? 'bg-[#F5C451] text-[#040817]'
                      : 'text-sky-200/70 hover:bg-white/10 hover:text-white'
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
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-sky-300/25 bg-[#081538]/80 text-[#F5F3EE] transition-colors hover:border-[#F5C451]/60 hover:text-[#F5C451] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451] md:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
        </div>
      </div>

      {menuOpen && navItems.length > 0 && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-sky-300/15 bg-[#04091D]/95 px-4 pb-4 pt-2 backdrop-blur-xl md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {navItems.map((item) => (
              <li key={item.id}>
                <a
                  href={`${hrefPrefix}#${item.id}`}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#F5F3EE] transition-colors hover:bg-sky-400/12 hover:text-[#F5C451]"
                >
                  <span>{item.label}</span>
                  <span className="font-display text-xs uppercase tracking-wider text-sky-300/60">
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
