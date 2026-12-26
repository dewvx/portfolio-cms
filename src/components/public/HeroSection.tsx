import React from 'react';
import type { FocusArea } from '@prisma/client';
import { ArrowDownRight, ArrowUpRight, FileText, Mail } from 'lucide-react';
import type { SiteProfileDTO } from '@/server/services/profile.service';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';
import { safeUrlTransform } from './MarkdownContent';
import {
  BinderClip,
  CursorArrowOrnament,
  CurvedDoodleArrow,
  MiniClipboardOrnament,
  MiniFolderOrnament,
  PencilOrnament,
  SelectionHandles,
  SetSquareOrnament,
  SparkleStar,
} from './CraftOrnaments';

export type HeroSectionProps = {
  profile: SiteProfileDTO;
  focusAreas: FocusArea[];
  locale?: Locale;
};

export function resolveSafeResumeUrl(showResume: boolean, resumeUrl: string | null): string | null {
  if (!showResume || !resumeUrl) return null;
  const safe = safeUrlTransform(resumeUrl);
  if (!safe) return null;
  if (safe.startsWith('/') || safe.startsWith('http://') || safe.startsWith('https://')) {
    return safe;
  }
  return null;
}

export function HeroSection({
  profile,
  focusAreas,
  locale = DEFAULT_LOCALE,
}: HeroSectionProps) {
  const t = getPublicUiCopy(locale);
  const chips = focusAreas.slice(0, 6);
  const safeResumeUrl = resolveSafeResumeUrl(profile.showResume, profile.resumeUrl);
  const primaryHref = profile.showWorks
    ? '#works'
    : profile.showFocusAreas
      ? '#focus-areas'
      : profile.showAbout
        ? '#about'
        : '#contact';
  const secondaryHref = profile.showContact
    ? '#contact'
    : profile.showAbout
      ? '#about'
      : '#top';
  const metaItems = profile.profileMeta.slice(0, 3);

  return (
    <section
      id="top"
      className="blueprint-grid relative overflow-x-clip px-4 pb-16 pt-12 sm:px-6 sm:pb-20 sm:pt-16 lg:pt-20"
    >
      {/* Perimeter cutting-mat stationery accents (desktop/tablet safe inside overflow-x-clip) */}
      <SetSquareOrnament className="pointer-events-none absolute -left-8 -top-6 hidden h-28 w-28 -rotate-12 opacity-95 md:block lg:left-4 lg:top-4 lg:h-32 lg:w-32" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 top-6 hidden h-9 w-48 rotate-24 rounded-md border-2 border-[#071A42] bg-[#60A5FA]/80 shadow-lg md:block lg:right-4"
      >
        <div className="flex h-full items-start justify-around px-3">
          {Array.from({ length: 10 }).map((_, idx) => (
            <span
              key={idx}
              className={`block w-0.5 bg-[#071A42]/75 ${idx % 2 === 0 ? 'h-3.5' : 'h-2'}`}
            />
          ))}
        </div>
      </div>

      <div className="relative mx-auto max-w-5xl">
        {/* Top pink binder clip */}
        <div className="pointer-events-none absolute -top-8 left-1/2 z-20 -translate-x-1/2 sm:-top-9">
          <BinderClip color="pink" className="h-14 w-16 sm:h-16 sm:w-20" />
        </div>

        {/* Left & Right tactile ornaments hugging the sheet edges on lg+ */}
        <MiniFolderOrnament className="pointer-events-none absolute -left-10 top-20 z-20 hidden -rotate-12 lg:block" />
        <PencilOrnament className="pointer-events-none absolute -left-12 bottom-16 z-20 hidden -rotate-32 lg:block" />
        <MiniClipboardOrnament className="pointer-events-none absolute -right-9 top-24 z-20 hidden rotate-12 lg:block" />
        <CursorArrowOrnament className="pointer-events-none absolute -bottom-5 right-10 z-20 hidden rotate-6 sm:block lg:right-20" />

        {/* Central Torn-Edge Notebook Sheet */}
        <div className="paper-sheet paper-fold torn-paper relative z-10 rounded-2xl border-2 border-[#071A42] px-5 pb-12 pt-14 sm:px-10 sm:pb-14 sm:pt-16 lg:px-14">
          {/* Punched notebook holes across the top edge */}
          <div className="pointer-events-none absolute left-5 right-5 top-4 h-4 punch-holes opacity-75 sm:left-8 sm:right-8" />

          {/* Subtle corner sparkles */}
          <SparkleStar className="pointer-events-none absolute left-5 top-12 h-5 w-5 text-[#FF4FA3] sm:left-8 sm:h-6 sm:w-6" />
          <SparkleStar className="pointer-events-none absolute right-5 top-12 h-6 w-6 text-[#FFD23F] sm:right-8 sm:h-7 sm:w-7" />

          <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
            {profile.heroBadge && (
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border-2 border-[#071A42] bg-[#FFD23F] px-4 py-1.5 text-xs font-bold text-[#071A42] sticker-shadow-sm sm:text-sm">
                <span className="inline-block h-2.5 w-2.5 rounded-full border border-[#071A42] bg-[#FF4FA3]" aria-hidden="true" />
                <span>{profile.heroBadge}</span>
              </div>
            )}

            {/* Selection-box framed display headline */}
            <div className="relative mb-6 w-fit max-w-full">
              <CurvedDoodleArrow className="pointer-events-none absolute -right-12 -top-9 hidden h-11 w-14 rotate-6 sm:block" />
              <div className="selection-box bg-[#F6F8FC]/85 px-4 py-3 sm:px-7 sm:py-4">
                <SelectionHandles />
                <h1 className="font-display text-balance text-3xl font-bold leading-[1.12] tracking-tight text-[#1557D6] sm:text-5xl lg:text-6xl">
                  {profile.heroTitle}
                </h1>
              </div>
            </div>

            {profile.heroSubtitle && (
              <p className="font-display mb-4 text-sm font-bold uppercase tracking-[0.14em] text-[#0D348C] sm:text-base">
                {profile.heroSubtitle}
              </p>
            )}

            {profile.heroIntro && (
              <p className="mb-7 max-w-2xl text-[15px] leading-[1.85] text-[#334155] sm:text-lg">
                {profile.heroIntro}
              </p>
            )}

            {/* Discipline chips from visible Focus Areas */}
            {chips.length > 0 && (
              <ul
                aria-label={t.hero.specialtiesAria}
                className="mb-8 flex flex-wrap items-center justify-center gap-2"
              >
                {chips.map((area, idx) => (
                  <li
                    key={area.id}
                    className={`rounded-full border border-[#071A42]/25 px-3.5 py-1 text-xs font-semibold sm:text-[13px] ${
                      idx % 3 === 0
                        ? 'bg-[#DBEAFE] text-[#0D348C]'
                        : idx % 3 === 1
                          ? 'bg-[#FFF3BF] text-[#071A42]'
                          : 'bg-[#FCE7F3] text-[#9D174D]'
                    }`}
                  >
                    {area.title}
                  </li>
                ))}
              </ul>
            )}

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {profile.heroPrimaryCta && (profile.showWorks || profile.showFocusAreas || profile.showAbout || profile.showContact) && (
                <a
                  href={primaryHref}
                  className="inline-flex items-center gap-2 rounded-xl border-2 border-[#071A42] bg-[#1557D6] px-6 py-3 text-sm font-bold text-[#FFFDF9] sticker-shadow transition-transform hover:-translate-y-0.5 hover:bg-[#0F52E8] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFD23F] sm:text-base"
                >
                  <span>{profile.heroPrimaryCta}</span>
                  <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}

              {profile.heroSecondaryCta && profile.showContact && (
                <a
                  href={secondaryHref}
                  className="inline-flex items-center gap-2 rounded-xl border-2 border-[#071A42] bg-[#FFFDF9] px-6 py-3 text-sm font-bold text-[#071A42] sticker-shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#FFD23F] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1557D6] sm:text-base"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>{profile.heroSecondaryCta}</span>
                </a>
              )}

              {safeResumeUrl && (
                <a
                  href={safeResumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border-2 border-[#071A42] bg-[#FFD23F] px-6 py-3 text-sm font-bold text-[#071A42] sticker-shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#FFE066] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1557D6] sm:text-base"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>{t.hero.resumeButton}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Bottom blueprint metadata strip echoing the reference template */}
        {metaItems.length > 0 && (
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-white/25 bg-[#071A42]/35 px-4 py-3 text-xs text-blue-50 backdrop-blur-sm sm:justify-between sm:px-6 sm:text-sm">
            <span className="font-display rounded-full border border-[#FFD23F]/60 bg-[#FFD23F]/15 px-3 py-1 font-bold tracking-wide text-[#FFD23F]">
              {profile.siteName}
            </span>
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
              {metaItems.map((meta, idx) => (
                <span key={`${meta.label}-${idx}`} className="inline-flex items-center gap-2">
                  <span className="font-display text-[11px] uppercase tracking-wider text-blue-200">
                    {meta.label}
                  </span>
                  <span className="font-semibold text-[#FFFDF9]">{meta.value}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
