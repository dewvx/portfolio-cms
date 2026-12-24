'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

export type TopNavProps = {
  siteName: string;
  showAbout: boolean;
  showFocusAreas: boolean;
  showWorks: boolean;
  showContact: boolean;
  hrefPrefix?: string;
};

export function TopNav({
  siteName,
  showAbout,
  showFocusAreas,
  showWorks,
  showContact,
  hrefPrefix = '',
}: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    showAbout ? { id: 'about', label: 'เกี่ยวกับ', en: 'About' } : null,
    showFocusAreas ? { id: 'focus-areas', label: 'ความเชี่ยวชาญ', en: 'Focus' } : null,
    showWorks ? { id: 'works', label: 'ผลงาน', en: 'Works' } : null,
    showContact ? { id: 'contact', label: 'ติดต่อ', en: 'Contact' } : null,
  ].filter((item): item is { id: string; label: string; en: string } => item !== null);

  const homeHref = hrefPrefix ? '/' : '#top';

  return (
    <header className="sticky top-0 z-40 border-b border-white/20 bg-[#0D348C]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href={homeHref}
          className="group flex min-w-0 items-center gap-2.5 text-[#FFFDF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD23F] rounded-lg"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#071A42] bg-[#FFD23F] font-display text-sm font-bold text-[#071A42] sticker-shadow-sm transition-transform group-hover:-rotate-6"
          >
            {siteName.trim().charAt(0).toUpperCase() || 'P'}
          </span>
          <span className="font-display truncate text-sm font-bold tracking-tight sm:text-base">
            {siteName}
          </span>
        </Link>

        {navItems.length > 0 && (
          <>
            <nav aria-label="Primary navigation" className="hidden items-center gap-1.5 md:flex">
              {navItems.map((item) => (
                <a
                  key={item.id}
                  href={`${hrefPrefix}#${item.id}`}
                  className="rounded-lg px-3.5 py-2 text-sm font-semibold text-blue-50 transition-colors hover:bg-white/15 hover:text-[#FFD23F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD23F]"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'ปิดเมนูนำทาง' : 'เปิดเมนูนำทาง'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-[#FFFDF9] transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD23F] md:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </>
        )}
      </div>

      {menuOpen && navItems.length > 0 && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-white/15 bg-[#071A42]/95 px-4 pb-4 pt-2 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {navItems.map((item) => (
              <li key={item.id}>
                <a
                  href={`${hrefPrefix}#${item.id}`}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-semibold text-[#FFFDF9] transition-colors hover:bg-white/10 hover:text-[#FFD23F]"
                >
                  <span>{item.label}</span>
                  <span className="font-display text-xs uppercase tracking-wider text-blue-200">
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
