import React from 'react';
import type { FocusArea } from '@prisma/client';
import { Layers } from 'lucide-react';
import {
  CuttingMatRuler,
  GlossyBluePin,
  PlanetOrbitIcon,
  SparkleStar,
} from './CraftOrnaments';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';
import { InteractiveTiltCard } from './InteractiveTiltCard';
import { ScrollReveal } from './ScrollReveal';

export type FocusAreasSectionProps = {
  focusAreas: FocusArea[];
  locale?: Locale;
};

export function FocusAreasSection({
  focusAreas,
  locale = DEFAULT_LOCALE,
}: FocusAreasSectionProps) {
  const t = getPublicUiCopy(locale);
  const sorted = [...focusAreas].sort((a, b) => a.sortOrder - b.sortOrder);

  const gridColsClass =
    sorted.length <= 1
      ? 'lg:grid-cols-1 max-w-md mx-auto'
      : sorted.length === 2
        ? 'lg:grid-cols-2 max-w-3xl mx-auto'
        : sorted.length === 4
          ? 'lg:grid-cols-4'
          : 'lg:grid-cols-3';

  return (
    <section
      id="focus-areas"
      className="obsidian-stage relative overflow-x-clip border-t border-sky-300/15 px-4 pb-20 pt-8 sm:px-6 sm:pb-28 sm:pt-10"
    >
      <div className="mx-auto max-w-6xl">
        {/* Cutting-Mat Centimeter Ruler Scale (MAPEH Cutting Mat Presentation DNA) */}
        <CuttingMatRuler className="mb-12" />

        <ScrollReveal>
          <div className="relative mx-auto mb-14 max-w-2xl text-center sm:mb-16">
            <SparkleStar className="pointer-events-none absolute -top-4 left-4 hidden h-5 w-5 text-[#F5C451] sm:block" />
            <SparkleStar className="pointer-events-none absolute right-4 top-6 hidden h-4 w-4 text-sky-400 sm:block" />

            {/* Tilted Glossy 3D Pill Stickers flanking the title (Social Media DESIGNS 2026 DNA) */}
            <span
              aria-hidden="true"
              className="glossy-pill pointer-events-none absolute -left-8 top-12 hidden -rotate-12 rounded-full px-3 py-1 font-display text-[10px] font-bold tracking-wider text-white lg:inline-block"
            >
              Visual Craft
            </span>
            <span
              aria-hidden="true"
              className="glossy-pill pointer-events-none absolute -right-8 top-14 hidden rotate-10 rounded-full px-3 py-1 font-display text-[10px] font-bold tracking-wider text-white lg:inline-block"
            >
              Code Studio
            </span>

            <p className="font-display mb-3 inline-flex items-center gap-2 rounded-full border border-[#F5C451]/35 bg-[#F5C451]/12 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5C451]">
              02 / Focus Areas
            </p>
            <h2 className="text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[54px]">
              <span className="font-display">What </span>
              <span className="font-editorial text-prism-gradient pr-2 text-5xl font-normal italic sm:text-6xl lg:text-[64px]">
                I Can
              </span>
              <span className="font-display block sm:inline"> Help With</span>
            </h2>
            <p className="mt-4 text-sm text-sky-100/75 sm:text-base">{t.focusAreas.subtitle}</p>
          </div>
        </ScrollReveal>

        {sorted.length === 0 ? (
          <div className="mx-auto max-w-md rounded-2xl border border-dashed border-sky-300/25 bg-[#071334]/50 px-6 py-10 text-center">
            <Layers className="mx-auto mb-3 h-8 w-8 text-sky-300/50" aria-hidden="true" />
            <p className="text-sm font-medium text-sky-100/70">{t.focusAreas.empty}</p>
          </div>
        ) : (
          <div className="relative">
            {/* Curved Overhead Gallery Suspension Cord (Social Media DESIGNS 2026 DNA) */}
            {sorted.length >= 3 && (
              <svg
                aria-hidden="true"
                viewBox="0 0 1200 54"
                fill="none"
                className="pointer-events-none -mb-6 hidden h-12 w-full opacity-80 lg:block"
              >
                <path
                  d="M16 10 Q 600 52 1184 10"
                  stroke="url(#focusCord)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <defs>
                  <linearGradient id="focusCord" x1="16" y1="10" x2="1184" y2="10" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#38BDF8" stopOpacity="0.3" />
                    <stop offset="0.5" stopColor="#F5C451" stopOpacity="0.95" />
                    <stop offset="1" stopColor="#38BDF8" stopOpacity="0.3" />
                  </linearGradient>
                </defs>
              </svg>
            )}

            <div className={`grid grid-cols-1 gap-7 sm:grid-cols-2 ${gridColsClass}`}>
              {sorted.map((area, idx) => (
                <ScrollReveal
                  key={area.id}
                  delayMs={Math.min(idx * 75, 300)}
                  className={`h-full pt-5 ${idx % 2 === 1 ? 'lg:translate-y-2.5' : ''}`}
                >
                  <div className="relative h-full">
                    {/* Glossy 3D Cobalt-Blue Gallery Pushpin suspending each card */}
                    <GlossyBluePin className="pointer-events-none absolute -top-7 left-1/2 z-20 h-11 w-9 -translate-x-1/2" />

                    <InteractiveTiltCard maxTiltDeg={5.5} className="h-full rounded-2xl">
                      <article className="aura-card aura-card-interactive group flex h-full flex-col rounded-2xl p-4 pt-5">
                        <div className="mb-3 flex items-center justify-between px-0.5">
                          <span className="font-display text-xs font-bold tracking-[0.2em] text-[#F5C451]">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <PlanetOrbitIcon className="h-4 w-6 text-sky-300/60 transition-colors duration-300 group-hover:text-[#F5C451]" />
                        </div>

                        <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-sky-200/20 bg-[#040817]">
                          {area.imageUrl ? (
                            <img
                              src={area.imageUrl}
                              alt={area.title}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-[#08163A] text-sky-300/40">
                              <Layers className="h-10 w-10 opacity-45" aria-hidden="true" />
                            </div>
                          )}
                        </div>

                        <div className="mt-4 flex flex-1 flex-col px-0.5 pb-1">
                          <h3 className="font-display text-lg font-bold leading-snug text-white transition-colors group-hover:text-[#F5C451]">
                            {area.title}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-sky-100/75">
                            {area.description}
                          </p>
                        </div>
                      </article>
                    </InteractiveTiltCard>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
