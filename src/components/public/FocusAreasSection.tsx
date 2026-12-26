import React from 'react';
import type { FocusArea } from '@prisma/client';
import { Layers } from 'lucide-react';
import { SparkleStar } from './CraftOrnaments';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';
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
      className="obsidian-stage relative overflow-x-clip border-t border-white/10 px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="mx-auto max-w-6xl">
        <ScrollReveal>
          <div className="relative mx-auto mb-14 max-w-2xl text-center sm:mb-16">
            <SparkleStar className="pointer-events-none absolute -top-4 left-4 hidden h-5 w-5 text-[#F5C451] sm:block" />
            <SparkleStar className="pointer-events-none absolute right-4 top-6 hidden h-4 w-4 text-[#A855F7] sm:block" />

            <p className="font-display mb-3 inline-flex items-center gap-2 rounded-full border border-[#F5C451]/30 bg-[#F5C451]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5C451]">
              02 / Focus Areas
            </p>
            <h2 className="text-4xl font-bold leading-[1.08] tracking-tight text-[#F5F3EE] sm:text-5xl lg:text-[54px]">
              <span className="font-display">What </span>
              <span className="font-editorial text-gold-gradient pr-2 text-5xl font-normal italic sm:text-6xl lg:text-[64px]">
                I Can
              </span>
              <span className="font-display block sm:inline"> Help With</span>
            </h2>
            <p className="mt-4 text-sm text-zinc-400 sm:text-base">{t.focusAreas.subtitle}</p>
          </div>
        </ScrollReveal>

        {sorted.length === 0 ? (
          <div className="mx-auto max-w-md rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-10 text-center">
            <Layers className="mx-auto mb-3 h-8 w-8 text-zinc-500" aria-hidden="true" />
            <p className="text-sm font-medium text-zinc-400">{t.focusAreas.empty}</p>
          </div>
        ) : (
          <div className={`grid grid-cols-1 gap-6 sm:grid-cols-2 ${gridColsClass}`}>
            {sorted.map((area, idx) => (
              <ScrollReveal key={area.id} delayMs={Math.min(idx * 75, 300)} className="h-full">
                <article className="aura-card aura-card-interactive group flex h-full flex-col rounded-2xl p-4">
                  <div className="mb-3 flex items-center justify-between px-0.5">
                    <span className="font-display text-xs font-bold tracking-[0.2em] text-[#F5C451]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <SparkleStar className="h-3.5 w-3.5 text-zinc-600 transition-colors duration-300 group-hover:text-[#A855F7]" />
                  </div>

                  <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/10 bg-[#09090B]">
                    {area.imageUrl ? (
                      <img
                        src={area.imageUrl}
                        alt={area.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#12121A] text-zinc-600">
                        <Layers className="h-10 w-10 opacity-40" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-1 flex-col px-0.5 pb-1">
                    <h3 className="font-display text-lg font-bold leading-snug text-[#F5F3EE] transition-colors group-hover:text-[#F5C451]">
                      {area.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                      {area.description}
                    </p>
                  </div>
                </article>
              </ScrollReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
