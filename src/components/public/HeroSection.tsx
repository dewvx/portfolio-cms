import React from 'react';
import type { FocusArea } from '@prisma/client';
import { ArrowDownRight, ArrowUpRight, FileText, Mail, User } from 'lucide-react';
import type { SiteProfileDTO } from '@/server/services/profile.service';
import {
  CompassDialRing,
  CrosshairMark,
  HudBarcode,
  PixelCursorArrow,
  PixelQuoteSticker,
  PlanetOrbitIcon,
  SparkleStar,
} from './CraftOrnaments';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';
import { InteractiveTiltCard } from './InteractiveTiltCard';
import { safeUrlTransform } from './MarkdownContent';
import { KineticHeadline } from './MotionPrimitives';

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
  const initials = profile.siteName.trim().slice(0, 2).toUpperCase() || 'DX';
  const currentYear = new Date().getFullYear();

  return (
    <section
      id="top"
      className="obsidian-stage relative flex min-h-[calc(100vh-4rem)] flex-col justify-center overflow-x-clip px-4 pb-16 pt-8 sm:px-6 sm:pb-24 sm:pt-12"
    >
      {/* Background Rotating Sapphire Compass Dial (from Portfolio Graphic Design 2026 cover) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -z-0 -translate-x-1/2 -translate-y-1/2 overflow-hidden"
      >
        <CompassDialRing className="dial-spin h-[540px] w-[540px] text-sky-300/45 sm:h-[740px] sm:w-[740px]" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-6xl">
        {/* @dxvvgraphics_ Top Poster Registration Bar (from Arctic Monkeys & WARRIOR posters) */}
        <div
          aria-hidden="true"
          className="hero-enter mb-8 flex items-center justify-between gap-3 border-b border-sky-300/20 pb-3 font-display text-[10px] font-bold uppercase tracking-[0.24em] text-sky-200/75"
        >
          <span className="inline-flex items-center gap-2">
            <CrosshairMark double />
            <span className="hidden sm:inline">STUDIO ARCHIVE //</span>
            <span className="text-white">DXVVGRAPHICS_</span>
          </span>

          <span className="inline-flex items-center gap-2.5">
            <span className="text-sky-300/60">••</span>
            <span className="rounded-full border border-sky-200/45 bg-sky-400/15 px-3 py-0.5 text-[10px] tracking-[0.26em] text-white">
              DXVV
            </span>
            <span className="text-sky-300/60">••</span>
          </span>

          <span className="inline-flex items-center gap-2 text-[#F5C451]">
            <span>{String(currentYear).split('').join(' ')}</span>
            <SparkleStar className="h-3 w-3" />
          </span>
        </div>

        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Sapphire-Prism Editorial Typography & 3D Glossy Pills */}
          <div className="lg:col-span-7">
            <div className="hero-enter mb-6 flex flex-wrap items-center gap-3">
              <PixelQuoteSticker className="h-7 w-9 shrink-0" />
              {profile.heroBadge && (
                <div className="inline-flex items-center gap-2.5 rounded-full border border-[#F5C451]/45 bg-[#F5C451]/12 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#F5C451] shadow-[0_0_24px_-6px_rgba(245,196,81,0.45)] backdrop-blur-sm sm:text-sm">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 rounded-full bg-[#F5C451] shadow-[0_0_10px_#F5C451]"
                  />
                  <span>{profile.heroBadge}</span>
                </div>
              )}
            </div>

            <div className="hero-enter-delay-1">
              {profile.heroSubtitle && (
                <p className="font-display mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.26em] text-sky-300 sm:text-sm">
                  <PlanetOrbitIcon className="h-5 w-7 text-[#F5C451]" />
                  <span>{profile.heroSubtitle}</span>
                </p>
              )}

              <h1 className="font-display text-balance text-4xl font-bold leading-[1.05] tracking-tight text-white drop-shadow-[0_10px_30px_rgba(29,99,255,0.35)] sm:text-6xl lg:text-[66px]">
                <KineticHeadline text={profile.heroTitle} className="text-prism-gradient" />
                <SparkleStar className="ml-3 inline-block h-6 w-6 align-top text-[#F5C451] drop-shadow-[0_0_12px_rgba(245,196,81,0.8)] sm:h-8 sm:w-8" />
              </h1>
            </div>

            {profile.heroIntro && (
              <p className="hero-enter-delay-2 mt-6 max-w-xl text-[15px] leading-[1.85] text-sky-100/85 sm:text-lg">
                {profile.heroIntro}
              </p>
            )}

            {/* Discipline chips styled as Glossy 3D Cobalt Pills (Social Media DESIGNS 2026 DNA) */}
            {chips.length > 0 && (
              <ul
                aria-label={t.hero.specialtiesAria}
                className="hero-enter-delay-2 mt-7 flex flex-wrap items-center gap-2.5"
              >
                {chips.map((area, idx) => (
                  <li
                    key={area.id}
                    className={`rounded-full px-3.5 py-1 text-xs font-semibold text-white transition-transform duration-300 hover:-translate-y-0.5 sm:text-[13px] ${
                      idx % 2 === 0
                        ? 'glossy-pill'
                        : 'border border-sky-300/30 bg-[#0A1A44]/80 text-sky-100 backdrop-blur-md'
                    }`}
                  >
                    {area.title}
                  </li>
                ))}
              </ul>
            )}

            {/* Primary, Secondary, and Resume CTAs */}
            <div className="hero-enter-delay-2 mt-9 flex flex-wrap items-center gap-3 sm:gap-4">
              {profile.heroPrimaryCta &&
                (profile.showWorks ||
                  profile.showFocusAreas ||
                  profile.showAbout ||
                  profile.showContact) && (
                  <a
                    href={primaryHref}
                    className="btn-shimmer tap-spring inline-flex items-center gap-2 rounded-xl bg-[#F5C451] px-6 py-3 text-sm font-bold text-[#040817] shadow-[0_0_30px_-4px_rgba(245,196,81,0.68)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#FAD474] hover:shadow-[0_0_38px_-2px_rgba(245,196,81,0.85)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/45 sm:text-base"
                  >
                    <span>{profile.heroPrimaryCta}</span>
                    <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}

              {profile.heroSecondaryCta && profile.showContact && (
                <a
                  href={secondaryHref}
                  className="tap-spring inline-flex items-center gap-2 rounded-xl border border-sky-300/35 bg-[#0A1942]/75 px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F5C451]/70 hover:text-[#F5C451] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/35 sm:text-base"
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
                  className="glossy-pill tap-spring inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F5C451] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-400/45 sm:text-base"
                >
                  <FileText className="h-4 w-4 text-[#F5C451]" aria-hidden="true" />
                  <span>{t.hero.resumeButton}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {/* Right Column: Interactive 3D Tilt @dxvvgraphics_ Cyber-HUD Poster Card */}
          <div className="hero-enter-delay-1 relative mx-auto w-full max-w-[405px] lg:col-span-5 lg:ml-auto lg:mr-0">
            {/* Giant Condensed Watermark Letters behind poster (Arctic Monkeys / DXVV statue DNA) */}
            <span
              aria-hidden="true"
              className="font-display pointer-events-none absolute -top-9 left-1/2 -z-10 -translate-x-1/2 text-7xl font-bold uppercase tracking-tighter text-sky-300/[0.12] select-none sm:text-8xl"
            >
              DXVV
            </span>

            {/* Electric Sapphire + Gold + Violet Aura Halo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-5 -z-10 rounded-[30px] bg-gradient-to-tr from-[#1D63FF]/45 via-[#F5C451]/25 to-[#A855F7]/38 opacity-90 blur-2xl"
            />

            {/* Floating Retro Pixel Cursor Arrow clicking the poster edge */}
            <PixelCursorArrow className="pointer-events-none absolute -bottom-4 -right-3 z-40 h-11 w-10 rotate-[-6deg]" />

            <InteractiveTiltCard maxTiltDeg={7} className="rounded-2xl">
              <div className="aura-card scanline-surface relative overflow-hidden rounded-2xl p-3.5 shadow-[0_32px_90px_-22px_rgba(2,6,23,0.95)]">
                {/* Top Poster Header Strip */}
                <div className="mb-3 flex items-center justify-between px-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-200/80">
                  <span className="truncate font-display text-white">{profile.siteName}</span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-[#F5C451]">
                    <span>Edition 01</span>
                    <SparkleStar className="h-3 w-3" />
                  </span>
                </div>

                {/* Portrait Showcase Frame with Halftone Accent & @dxvv_ui Tilted Frosted Sticker */}
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-sky-200/25 bg-[#040817]">
                  <div
                    aria-hidden="true"
                    className="halftone-surface pointer-events-none absolute inset-x-0 top-0 z-10 h-20 opacity-45"
                  />

                  {profile.profileImageUrl ? (
                    <img
                      src={profile.profileImageUrl}
                      alt={profile.siteName}
                      className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#0E2460] via-[#071336] to-[#040817] text-sky-300/50">
                      <User className="h-16 w-16 opacity-40" aria-hidden="true" />
                      <span className="font-editorial text-prism-gradient text-6xl italic">
                        {initials}
                      </span>
                    </div>
                  )}

                  {/* Cinematic Sapphire-Gold bottom vignette */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#040817]/95 via-[#061233]/50 to-transparent"
                  />

                  {/* Signature Calligraphic Script + Tilted Frosted @dxvv Sticker Tag */}
                  <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex items-end justify-between gap-2">
                    <div>
                      <span className="font-editorial text-gold-gradient block text-3xl italic leading-none drop-shadow-[0_2px_10px_rgba(245,196,81,0.45)]">
                        Portfolio
                      </span>
                      <span className="font-display mt-0.5 block text-[9px] font-bold uppercase tracking-[0.24em] text-sky-200/80">
                        Studio Archive
                      </span>
                    </div>

                    <span className="-rotate-6 rounded-lg border border-purple-300/40 bg-purple-500/25 px-2.5 py-1 font-editorial text-sm italic text-purple-100 shadow-lg backdrop-blur-md">
                      @dxvv_ui
                    </span>
                  </div>
                </div>

                {/* @dxvvgraphics_ Cyber-Editorial HUD Spec Table + Barcode (WARRIOR / SERAPH DNA) */}
                <div className="mt-3.5 overflow-hidden rounded-xl border border-sky-200/25 bg-[#040A1F]/80">
                  <div
                    aria-hidden="true"
                    className="flex items-center justify-between divide-x divide-sky-200/20 border-b border-sky-200/20 text-[9px] font-bold uppercase tracking-[0.18em] text-sky-200/80"
                  >
                    <span className="flex items-center justify-center px-2.5 py-1.5 text-[#F5C451]">
                      <PlanetOrbitIcon className="h-4 w-6" />
                    </span>
                    <span className="flex-1 truncate px-2.5 py-1.5 font-display">
                      VISUAL &amp; CODE FX
                    </span>
                    <span className="px-2.5 py-1.5 text-sky-200/70">
                      <HudBarcode className="h-3.5 w-14" />
                    </span>
                  </div>

                  {metaItems.length > 0 && (
                    <dl className="divide-y divide-sky-200/12 px-3 py-1">
                      {metaItems.map((meta, idx) => (
                        <div
                          key={`${meta.label}-${idx}`}
                          className="flex items-baseline justify-between gap-3 py-1.5"
                        >
                          <dt className="font-display shrink-0 text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-300/70">
                            {String(idx + 1).padStart(2, '0')} · {meta.label}
                          </dt>
                          <dd className="min-w-0 truncate text-right text-xs font-medium text-white">
                            {meta.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </div>
            </InteractiveTiltCard>
          </div>
        </div>
      </div>
    </section>
  );
}
