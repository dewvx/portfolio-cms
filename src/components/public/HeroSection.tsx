import React from 'react';
import type { FocusArea } from '@prisma/client';
import { ArrowDownRight, ArrowUpRight, FileText, Mail, User } from 'lucide-react';
import type { SiteProfileDTO } from '@/server/services/profile.service';
import { SparkleStar } from './CraftOrnaments';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';
import { safeUrlTransform } from './MarkdownContent';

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

  return (
    <section
      id="top"
      className="obsidian-stage relative flex min-h-[calc(100vh-4rem)] items-center overflow-x-clip px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-16"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Asymmetric Editorial Typography */}
          <div className="lg:col-span-7">
            {profile.heroBadge && (
              <div className="hero-enter mb-6 inline-flex items-center gap-2.5 rounded-full border border-[#F5C451]/35 bg-[#F5C451]/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#F5C451] backdrop-blur-sm sm:text-sm">
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 rounded-full bg-[#F5C451] shadow-[0_0_10px_#F5C451]"
                />
                <span>{profile.heroBadge}</span>
              </div>
            )}

            <div className="hero-enter-delay-1">
              {profile.heroSubtitle && (
                <p className="font-display mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-[#F5C451] sm:text-sm">
                  {profile.heroSubtitle}
                </p>
              )}

              <h1 className="font-display text-balance text-4xl font-bold leading-[1.06] tracking-tight text-[#F5F3EE] sm:text-6xl lg:text-[66px]">
                {profile.heroTitle}
                <SparkleStar className="ml-3 inline-block h-6 w-6 align-top text-[#F5C451] sm:h-8 sm:w-8" />
              </h1>
            </div>

            {profile.heroIntro && (
              <p className="hero-enter-delay-2 mt-6 max-w-xl text-[15px] leading-[1.85] text-zinc-300 sm:text-lg">
                {profile.heroIntro}
              </p>
            )}

            {/* Discipline chips from visible Focus Areas */}
            {chips.length > 0 && (
              <ul
                aria-label={t.hero.specialtiesAria}
                className="hero-enter-delay-2 mt-7 flex flex-wrap items-center gap-2"
              >
                {chips.map((area) => (
                  <li
                    key={area.id}
                    className="rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1 text-xs font-medium text-zinc-200 backdrop-blur-sm sm:text-[13px]"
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
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F5C451] px-6 py-3 text-sm font-bold text-[#09090B] shadow-[0_0_28px_-6px_rgba(245,196,81,0.55)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#FAD474] hover:shadow-[0_0_36px_-4px_rgba(245,196,81,0.72)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/45 sm:text-base"
                  >
                    <span>{profile.heroPrimaryCta}</span>
                    <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}

              {profile.heroSecondaryCta && profile.showContact && (
                <a
                  href={secondaryHref}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-[#F5F3EE] backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F5C451]/60 hover:text-[#F5C451] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/35 sm:text-base"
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
                  className="inline-flex items-center gap-2 rounded-xl border border-[#A855F7]/45 bg-[#A855F7]/12 px-5 py-3 text-sm font-semibold text-[#F5F3EE] backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F5C451]/60 hover:bg-[#F5C451]/15 hover:text-[#F5C451] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#A855F7]/40 sm:text-base"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>{t.hero.resumeButton}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {/* Right Column: Cinematic Editorial Poster Frame */}
          <div className="hero-enter-delay-1 relative mx-auto w-full max-w-[390px] lg:col-span-5 lg:ml-auto lg:mr-0">
            {/* Soft layered Gold + Violet ambient glow behind poster */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 -z-10 rounded-[28px] bg-gradient-to-tr from-[#F5C451]/20 via-transparent to-[#A855F7]/25 opacity-80 blur-2xl"
            />

            <div className="aura-card relative overflow-hidden rounded-2xl p-3.5 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.92)]">
              {/* Top micro-label header */}
              <div className="mb-3 flex items-center justify-between px-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-400">
                <span className="truncate font-display text-[#F5F3EE]">{profile.siteName}</span>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-[#F5C451]">
                  <span>Edition 01</span>
                  <SparkleStar className="h-3 w-3" />
                </span>
              </div>

              {/* Portrait showcase frame */}
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-white/10 bg-[#09090B]">
                {profile.profileImageUrl ? (
                  <img
                    src={profile.profileImageUrl}
                    alt={profile.siteName}
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#14141C] to-[#09090B] text-zinc-500">
                    <User className="h-16 w-16 opacity-35" aria-hidden="true" />
                    <span className="font-editorial text-5xl italic text-[#F5C451]/70">
                      {initials}
                    </span>
                  </div>
                )}

                {/* Subtle cinematic vignette */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#09090B]/90 via-[#09090B]/35 to-transparent"
                />

                <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                  <span className="font-editorial text-2xl italic leading-none text-[#F5C451] drop-shadow-md">
                    Portfolio
                  </span>
                  <span className="rounded-full border border-white/20 bg-[#09090B]/70 px-2.5 py-0.5 font-display text-[10px] font-semibold uppercase tracking-widest text-zinc-200 backdrop-blur-md">
                    Studio Archive
                  </span>
                </div>
              </div>

              {/* Tracklist-style Profile Metadata strip */}
              {metaItems.length > 0 && (
                <dl className="mt-3.5 divide-y divide-white/[0.08] px-1">
                  {metaItems.map((meta, idx) => (
                    <div
                      key={`${meta.label}-${idx}`}
                      className="flex items-baseline justify-between gap-3 py-2 first:pt-1 last:pb-0.5"
                    >
                      <dt className="font-display shrink-0 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                        {String(idx + 1).padStart(2, '0')} · {meta.label}
                      </dt>
                      <dd className="min-w-0 truncate text-right text-xs font-medium text-[#F5F3EE]">
                        {meta.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
