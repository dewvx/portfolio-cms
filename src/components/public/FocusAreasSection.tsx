import React, { type CSSProperties } from 'react';
import type { FocusArea } from '@prisma/client';
import { Layers } from 'lucide-react';
import { PushPin, SparkleStar } from './CraftOrnaments';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';

export type FocusAreasSectionProps = {
  focusAreas: FocusArea[];
  locale?: Locale;
};

const STAGGER_CLASSES = ['lg:mt-0', 'lg:mt-10', 'lg:mt-2', 'lg:mt-8'];

function chunkRows<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

export function FocusAreasSection({
  focusAreas,
  locale = DEFAULT_LOCALE,
}: FocusAreasSectionProps) {
  const t = getPublicUiCopy(locale);
  const sorted = [...focusAreas].sort((a, b) => a.sortOrder - b.sortOrder);

  // Choose balanced row size so pushpin threads always connect cleanly with zero dangling endpoints.
  const desktopCols =
    sorted.length <= 1 ? 1 : sorted.length === 2 ? 2 : sorted.length === 4 ? 4 : 3;
  const rows = chunkRows(sorted, desktopCols);

  const gridColsClass =
    desktopCols === 1
      ? 'lg:grid-cols-1 max-w-sm mx-auto'
      : desktopCols === 2
        ? 'lg:grid-cols-2 max-w-3xl mx-auto'
        : desktopCols === 4
          ? 'lg:grid-cols-4'
          : 'lg:grid-cols-3';

  return (
    <section
      id="focus-areas"
      className="paper-grid relative overflow-x-clip px-4 py-20 sm:px-6 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-6xl">
        {/* Mixed Editorial Heading inspired by reference */}
        <div className="relative mx-auto mb-14 max-w-2xl text-center sm:mb-16">
          <SparkleStar className="pointer-events-none absolute -top-4 left-4 hidden h-6 w-6 text-[#FFD23F] sm:block" />
          <SparkleStar className="pointer-events-none absolute right-2 top-6 hidden h-5 w-5 text-[#FF4FA3] sm:block" />

          <p className="font-display mb-3 inline-flex items-center gap-2 rounded-full border border-[#1557D6]/30 bg-[#DBEAFE]/70 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[#0D348C]">
            02 / Focus Areas
          </p>
          <h2 className="text-4xl font-bold leading-[1.08] tracking-tight text-[#071A42] sm:text-5xl lg:text-[54px]">
            <span className="font-display">What </span>
            <span className="font-editorial pr-2.5 text-5xl font-normal italic text-[#1557D6] sm:text-6xl lg:text-[66px]">
              I Can
            </span>
            <span className="font-display block sm:inline"> Help With</span>
          </h2>
          <p className="mt-4 text-sm text-[#475569] sm:text-base">
            {t.focusAreas.subtitle}
          </p>
        </div>

        {sorted.length === 0 ? (
          <div className="mx-auto max-w-md rounded-2xl border-2 border-dashed border-[#1557D6]/35 bg-[#F6F8FC] px-6 py-10 text-center">
            <Layers className="mx-auto mb-3 h-8 w-8 text-[#1557D6]/60" aria-hidden="true" />
            <p className="text-sm font-medium text-[#475569]">{t.focusAreas.empty}</p>
          </div>
        ) : (
          <div className="space-y-14 lg:space-y-20">
            {rows.map((row, rowIndex) => (
              <div key={rowIndex} className="relative">
                {/* Decorative curved thread connecting pushpins across this row on desktop */}
                {row.length > 1 && (
                  <svg
                    viewBox="0 0 1000 96"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 right-0 top-0 z-0 hidden h-24 w-full lg:block"
                  >
                    {row.slice(0, -1).map((_, idx) => {
                      const pinY = (globalIndex: number) => [22, 62, 30, 54][globalIndex % 4];
                      const x1 = Number((((idx + 0.5) / desktopCols) * 1000).toFixed(2));
                      const x2 = Number((((idx + 1.5) / desktopCols) * 1000).toFixed(2));
                      const globalIdx1 = rowIndex * desktopCols + idx;
                      const globalIdx2 = rowIndex * desktopCols + idx + 1;
                      const y1 = pinY(globalIdx1);
                      const y2 = pinY(globalIdx2);
                      const cx = Number(((x1 + x2) / 2).toFixed(2));
                      const cy = Math.max(4, Math.min(y1, y2) - 22);
                      return (
                        <path
                          key={idx}
                          d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
                          fill="none"
                          stroke="#071A42"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          vectorEffect="non-scaling-stroke"
                        />
                      );
                    })}
                  </svg>
                )}

                <div className={`relative z-10 grid grid-cols-1 gap-10 sm:grid-cols-2 ${gridColsClass}`}>
                  {row.map((area, idx) => {
                    const globalIdx = rowIndex * desktopCols + idx;
                    const staggerClass =
                      row.length > 1 ? STAGGER_CLASSES[globalIdx % STAGGER_CLASSES.length] : '';
                    const tiltDeg = globalIdx % 2 === 0 ? '-1.6deg' : '1.4deg';

                    return (
                      <article
                        key={area.id}
                        style={{ '--focus-tilt': tiltDeg } as CSSProperties}
                        className={`focus-card-tilt relative flex flex-col pt-6 ${staggerClass}`}
                      >
                        {/* 3D Royal Blue Pushpin */}
                        <div className="pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2">
                          <PushPin className="h-11 w-11" />
                        </div>

                        {/* Tilted Royal Blue Framed Card */}
                        <div className="flex h-full flex-col rounded-2xl border-2 border-[#071A42] bg-[#0F52E8] p-3.5 text-[#FFFDF9] shadow-[0_20px_34px_-14px_rgba(7,26,66,0.42)]">
                          <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border-2 border-[#071A42] bg-[#FFFDF9]">
                            {area.imageUrl ? (
                              <img
                                src={area.imageUrl}
                                alt={area.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="paper-grid flex h-full w-full items-center justify-center text-[#1557D6]">
                                <Layers className="h-12 w-12 opacity-40" aria-hidden="true" />
                              </div>
                            )}
                          </div>

                          <div className="mt-4 flex flex-1 flex-col px-1 pb-1">
                            <span className="font-display mb-1 text-[11px] font-bold tracking-widest text-[#FFD23F]">
                              {String(globalIdx + 1).padStart(2, '0')}
                            </span>
                            <h3 className="font-display text-lg font-bold leading-snug text-[#FFFDF9]">
                              {area.title}
                            </h3>
                            <p className="mt-1.5 text-sm leading-relaxed text-blue-100">
                              {area.description}
                            </p>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
