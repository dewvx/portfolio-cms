'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { Category } from '@prisma/client';
import { ArrowUpRight, DoorOpen, FolderOpen, Search, Star, Tag, X } from 'lucide-react';
import type { FolderPreviewItem, ProjectDTO } from '@/server/services/project.service';
import {
  CrosshairMark,
  CuttingMatRuler,
  HudBarcode,
  PixelCursorArrow,
  PlanetOrbitIcon,
} from './CraftOrnaments';
import { FolderExhibitionRoom } from './FolderExhibitionRoom';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';
import { InteractiveTiltCard } from './InteractiveTiltCard';
import { AnimatedCount, CursorFollowZone } from './MotionPrimitives';
import { ScrollReveal } from './ScrollReveal';
import { collectUniqueTags, filterWorksProjects } from './works-filter';

export type WorksSectionProps = {
  categories: Category[];
  projects: ProjectDTO[];
  folderPreviews: Record<string, FolderPreviewItem[]>;
  locale?: Locale;
};

type GlassFolderCardProps = {
  label: string;
  hint: string;
  count: number;
  previews: FolderPreviewItem[];
  isActive: boolean;
  showCursorOrnament?: boolean;
  onSelect: () => void;
};

function GlassFolderCard({
  label,
  hint,
  count,
  previews,
  isActive,
  showCursorOrnament = false,
  onSelect,
}: GlassFolderCardProps) {
  const miniCards = previews.slice(0, 4);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isActive}
      data-cursor-label={`${hint} ↗`}
      className={`glass-folder tap-spring group relative flex w-full max-w-[244px] flex-col items-center rounded-2xl px-2 pb-2 pt-11 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/45 ${
        isActive ? 'glass-folder-active' : ''
      }`}
    >
      <div className="glass-folder-stage relative h-38 w-full sm:h-42">
        {/* Count badge pinned top-right */}
        <span
          className={`font-display absolute -right-1.5 -top-3.5 z-30 flex h-8 min-w-8 items-center justify-center rounded-full border px-2 text-xs font-bold shadow-lg transition-transform duration-300 group-hover:scale-110 ${
            isActive
              ? 'border-[#F5C451] bg-[#F5C451] text-[#040817]'
              : 'border-sky-300/45 bg-[#091A4A] text-sky-100'
          }`}
        >
          <AnimatedCount value={count} padTo={2} />
        </span>

        {/* Back frosted royal-blue acrylic plate with folder tab (Social Media Flyer Designs DNA) */}
        <div className="glass-folder-back absolute inset-x-1 bottom-0 top-3 rounded-2xl">
          <div className="absolute -top-3.5 left-3.5 h-4.5 w-20 rounded-t-xl border-x border-t border-sky-300/45 bg-gradient-to-b from-[#2563EB] to-[#123AA6]" />
        </div>

        {/* Up to 4 fanning flyer cards arcing out with Jitter "Share Your Work" spring fan-out */}
        <div className="glass-folder-peeks pointer-events-none absolute inset-x-2 bottom-6 top-0 z-10 flex items-end justify-center">
          {miniCards.length > 0 ? (
            miniCards.map((item, idx) => {
              const offsetClasses =
                miniCards.length === 1
                  ? 'translate-y-0 rotate-0 z-20 group-hover:-translate-y-3 group-hover:scale-105'
                  : miniCards.length === 2
                    ? idx === 0
                      ? '-translate-x-5 translate-y-1 -rotate-7 z-10 group-hover:-translate-x-8 group-hover:-translate-y-2 group-hover:-rotate-12'
                      : 'translate-x-5 translate-y-0 rotate-6 z-20 group-hover:translate-x-8 group-hover:-translate-y-3 group-hover:rotate-12'
                    : miniCards.length === 3
                      ? idx === 0
                        ? '-translate-x-8 translate-y-2 -rotate-11 z-10 group-hover:-translate-x-11 group-hover:-translate-y-1 group-hover:-rotate-16'
                        : idx === 1
                          ? 'translate-x-0 -translate-y-2.5 rotate-0 z-30 group-hover:-translate-y-5 group-hover:scale-105'
                          : 'translate-x-8 translate-y-2 rotate-11 z-20 group-hover:translate-x-11 group-hover:-translate-y-1 group-hover:rotate-16'
                      : idx === 0
                        ? '-translate-x-10 translate-y-3 -rotate-14 z-10 group-hover:-translate-x-13 group-hover:translate-y-0 group-hover:-rotate-18'
                        : idx === 1
                          ? '-translate-x-3.5 -translate-y-1.5 -rotate-4 z-20 group-hover:-translate-x-5 group-hover:-translate-y-4 group-hover:-rotate-8'
                          : idx === 2
                            ? 'translate-x-3.5 -translate-y-2 rotate-4 z-30 group-hover:translate-x-5 group-hover:-translate-y-5 group-hover:rotate-8'
                            : 'translate-x-10 translate-y-3 rotate-14 z-10 group-hover:translate-x-13 group-hover:translate-y-0 group-hover:rotate-18';

              return (
                <div
                  key={`${item.id}-${idx}`}
                  style={{ transitionDelay: `${idx * 38}ms` }}
                  className={`jitter-fan-card absolute bottom-0 h-24 w-22 overflow-hidden rounded-xl border border-white/35 bg-[#040817] shadow-2xl sm:h-28 sm:w-25 ${offsetClasses}`}
                >
                  <img
                    src={item.imageUrl}
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full object-cover"
                  />
                </div>
              );
            })
          ) : (
            <div className="absolute bottom-2 flex h-20 w-24 items-center justify-center rounded-xl border border-dashed border-sky-200/35 bg-sky-400/10 text-sky-200/60">
              <FolderOpen className="h-7 w-7" aria-hidden="true" />
            </div>
          )}
        </div>

        {/* Translucent frosted sapphire-blue acrylic front pocket */}
        <div className="glass-folder-flap absolute inset-x-0 bottom-0 z-20 flex h-25 flex-col justify-between rounded-2xl p-3.5 sm:h-27 sm:p-4">
          <div className="flex items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  isActive ? 'bg-[#F5C451] shadow-[0_0_8px_#F5C451]' : 'bg-sky-300'
                }`}
              />
              <span className="font-display text-[9px] font-bold uppercase tracking-[0.18em] text-sky-100/85">
                {hint}
              </span>
            </span>
            <DoorOpen
              className="h-3.5 w-3.5 shrink-0 text-sky-100/80 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-[#F5C451]"
              aria-hidden="true"
            />
          </div>

          <span className="font-display line-clamp-2 text-sm font-bold leading-snug text-white drop-shadow-sm sm:text-base">
            {label}
          </span>
        </div>

        {showCursorOrnament && (
          <PixelCursorArrow className="pointer-events-none absolute -bottom-3 -right-2 z-30 hidden h-8 w-7 transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-110 sm:block" />
        )}
      </div>
    </button>
  );
}

export function WorksSection({
  categories,
  projects,
  folderPreviews,
  locale = DEFAULT_LOCALE,
}: WorksSectionProps) {
  const t = getPublicUiCopy(locale);
  const [selectedSlug, setSelectedSlug] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isRoomOpen, setIsRoomOpen] = useState<boolean>(false);

  const syncUrlParams = (nextSlug: string, nextTag: string | null, nextQuery: string) => {
    if (typeof window === 'undefined') {
      return;
    }
    const url = new URL(window.location.href);
    if (nextSlug === 'all') {
      url.searchParams.delete('category');
    } else {
      url.searchParams.set('category', nextSlug);
    }
    if (nextTag) {
      url.searchParams.set('tag', nextTag);
    } else {
      url.searchParams.delete('tag');
    }
    const trimmedQuery = nextQuery.trim();
    if (trimmedQuery) {
      url.searchParams.set('q', trimmedQuery);
    } else {
      url.searchParams.delete('q');
    }
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramSlug = params.get('category');
    if (paramSlug && categories.some((category) => category.slug === paramSlug)) {
      setSelectedSlug(paramSlug);
    }
    const paramTag = params.get('tag')?.trim();
    if (paramTag) {
      setSelectedTag(paramTag);
    }
    const paramQ = params.get('q');
    if (paramQ) {
      setSearchQuery(paramQ);
    }
  }, [categories]);

  const handleSelectCategory = (slug: string) => {
    setSelectedSlug(slug);
    syncUrlParams(slug, selectedTag, searchQuery);
  };

  const handleEnterFolderRoom = (slug: string) => {
    setSelectedSlug(slug);
    syncUrlParams(slug, selectedTag, searchQuery);
    setIsRoomOpen(true);
  };

  const handleSelectTag = (tag: string) => {
    const nextTag =
      selectedTag && selectedTag.toLowerCase() === tag.toLowerCase() ? null : tag;
    setSelectedTag(nextTag);
    syncUrlParams(selectedSlug, nextTag, searchQuery);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    syncUrlParams(selectedSlug, selectedTag, value);
  };

  const handleClearAllFilters = () => {
    setSelectedSlug('all');
    setSelectedTag(null);
    setSearchQuery('');
    syncUrlParams('all', null, '');
  };

  const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const selectedCategory =
    selectedSlug === 'all'
      ? null
      : sortedCategories.find((category) => category.slug === selectedSlug) ?? null;

  // Strictly obey sortOrder ascending regardless of input ordering.
  const orderedProjects = useMemo(
    () => [...projects].sort((a, b) => a.sortOrder - b.sortOrder),
    [projects],
  );

  const countsByCategoryId = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const project of orderedProjects) {
      if (project.categoryId) {
        counts[project.categoryId] = (counts[project.categoryId] ?? 0) + 1;
      }
    }
    return counts;
  }, [orderedProjects]);

  const availableTags = collectUniqueTags(orderedProjects);
  const visibleProjects = filterWorksProjects(orderedProjects, {
    categoryId: selectedCategory?.id ?? null,
    tag: selectedTag,
    query: searchQuery,
  });

  // Projects inside the active Exhibition Room follow the active folder (unfiltered by search box so room stays complete).
  const roomProjects = useMemo(
    () =>
      filterWorksProjects(orderedProjects, {
        categoryId: selectedCategory?.id ?? null,
      }),
    [orderedProjects, selectedCategory],
  );

  const hasAnyFilter = Boolean(selectedCategory || selectedTag || searchQuery.trim());

  return (
    <section
      id="works"
      className="obsidian-section-alt relative overflow-x-clip border-t border-sky-300/15 px-4 pb-20 pt-8 text-[#F5F3EE] sm:px-6 sm:pb-28 sm:pt-10"
    >
      <div className="mx-auto max-w-6xl">
        <CuttingMatRuler className="mb-12" />

        {/* Header */}
        <ScrollReveal>
          <div className="mb-12 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-display mb-2.5 inline-flex items-center gap-2 rounded-full border border-sky-300/35 bg-sky-400/12 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-sky-200">
                <PlanetOrbitIcon className="h-4 w-5 text-[#F5C451]" />
                <span>03 / Selected Archive</span>
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
                <span className="font-display">SELECTED </span>
                <span className="font-editorial text-gold-gradient pr-1.5 text-4xl font-normal italic sm:text-6xl">
                  Works
                </span>
              </h2>
              <p className="mt-2 max-w-xl text-sm text-sky-100/75 sm:text-base">
                {t.works.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
              <span className="font-display rounded-xl border border-sky-300/25 bg-[#071438]/80 px-3.5 py-2 font-semibold text-sky-100 backdrop-blur-sm">
                {selectedCategory ? selectedCategory.name : t.works.allShort} ·{' '}
                <AnimatedCount value={visibleProjects.length} /> {t.works.countUnit}
              </span>

              {orderedProjects.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIsRoomOpen(true)}
                  className="btn-shimmer tap-spring inline-flex items-center gap-2 rounded-xl bg-[#F5C451] px-4 py-2 font-display text-xs font-bold text-[#040817] shadow-[0_0_24px_-4px_rgba(245,196,81,0.65)] transition-all hover:-translate-y-0.5 hover:bg-[#FAD474] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/45 sm:text-sm"
                >
                  <DoorOpen className="h-4 w-4" aria-hidden="true" />
                  <span>{t.works.enterRoomButton}</span>
                </button>
              )}
            </div>
          </div>
        </ScrollReveal>

        <CursorFollowZone label={`${t.works.folderClickHint} ↗`}>
          {/* Interactive 3D Frosted Sapphire-Blue Category Folders — click any folder to step into its Exhibition Room */}
          <ScrollReveal delayMs={80}>
            <div
              role="group"
              aria-label={t.works.categoriesAria}
              className="mb-14 grid grid-cols-2 justify-items-center gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4"
            >
              <GlassFolderCard
                label={t.works.allFolderLabel}
                hint={t.works.folderClickHint}
                count={projects.length}
                previews={folderPreviews.all ?? []}
                isActive={selectedSlug === 'all'}
                showCursorOrnament
                onSelect={() => handleEnterFolderRoom('all')}
              />

              {sortedCategories.map((category) => {
                const count = countsByCategoryId[category.id] ?? 0;
                return (
                  <GlassFolderCard
                    key={category.id}
                    label={category.name}
                    hint={t.works.folderClickHint}
                    count={count}
                    previews={folderPreviews[category.slug] ?? []}
                    isActive={selectedSlug === category.slug}
                    onSelect={() => handleEnterFolderRoom(category.slug)}
                  />
                );
              })}
            </div>
          </ScrollReveal>

        {/* Search & Tech Stack / Tag Filter HUD Bar */}
        <div className="mb-10 space-y-4 rounded-2xl border border-sky-300/20 bg-[#071336]/75 p-4 shadow-xl backdrop-blur-md sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-300/70"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label={t.works.searchAria}
                value={searchQuery}
                onChange={(event) => handleSearchChange(event.target.value)}
                placeholder={t.works.searchPlaceholder}
                className="w-full rounded-xl border border-sky-300/25 bg-[#040817]/90 py-2.5 pl-10 pr-9 text-sm text-white placeholder:text-slate-400 focus:border-[#F5C451] focus:outline-none focus:ring-2 focus:ring-[#F5C451]/30"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label={t.works.clearSearchAria}
                  onClick={() => handleSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {hasAnyFilter && (
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#F5C451]/55 bg-[#F5C451]/15 px-4 py-2.5 text-xs font-bold text-[#F5C451] transition-colors hover:bg-[#F5C451] hover:text-[#040817] sm:text-sm"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.works.clearAllFilters}</span>
              </button>
            )}
          </div>

          {availableTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-semibold text-sky-200/75">
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tech / Tag:</span>
              </span>
              {availableTags.map((item) => {
                const isActive =
                  selectedTag !== null && selectedTag.toLowerCase() === item.tag.toLowerCase();
                return (
                  <button
                    key={item.tag.toLowerCase()}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleSelectTag(item.tag)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451] ${
                      isActive
                        ? 'border-[#F5C451] bg-[#F5C451] text-[#040817]'
                        : 'border-sky-300/20 bg-[#040A20]/70 text-sky-100 hover:border-[#F5C451]/60 hover:text-[#F5C451]'
                    }`}
                  >
                    <span>#{item.tag}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-display text-[10px] font-bold leading-none ${
                        isActive ? 'bg-[#040817]/15 text-[#040817]' : 'bg-sky-400/15 text-sky-300'
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Category Description Strip */}
        {selectedCategory?.description && (
          <div className="mb-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-300/20 bg-[#071438]/70 px-5 py-3 text-sm text-sky-100">
            <p>{selectedCategory.description}</p>
            <button
              type="button"
              onClick={() => handleSelectCategory('all')}
              className="font-semibold text-[#F5C451] underline underline-offset-4 hover:text-[#FAD474]"
            >
              {t.works.showAllWorks}
            </button>
          </div>
        )}

        {/* Editorial Poster & Collage Cards Grid */}
        {visibleProjects.length === 0 ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-dashed border-sky-300/25 bg-[#071336]/60 px-6 py-14 text-center backdrop-blur-sm">
            <FolderOpen className="mx-auto mb-4 h-12 w-12 text-[#F5C451]" aria-hidden="true" />
            <h3 className="text-lg font-bold text-white sm:text-xl">
              {hasAnyFilter ? t.works.emptyFilteredTitle : t.works.emptyAllTitle}
            </h3>
            <p className="mt-2 text-sm text-sky-100/70">
              {hasAnyFilter ? t.works.emptyFilteredBody : t.works.emptyAllBody}
            </p>
            {hasAnyFilter && (
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#F5C451] px-5 py-2.5 text-sm font-bold text-[#040817] shadow-[0_0_24px_-6px_rgba(245,196,81,0.5)] transition-transform hover:-translate-y-0.5 hover:bg-[#FAD474]"
              >
                {t.works.showAllWorks}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProjects.map((project, index) => {
              const coverSrc = project.coverImageUrl || project.images[0]?.imageUrl || null;
              const visibleTags = project.tags.slice(0, 3);
              const extraTagCount = project.tags.length - visibleTags.length;

              return (
                <ScrollReveal key={project.id} delayMs={Math.min(index * 70, 280)} className="h-full">
                  <InteractiveTiltCard maxTiltDeg={5} className="h-full rounded-2xl">
                    <Link
                      href={`/works/${project.slug}`}
                      data-cursor-label={t.works.cursorOpenCase}
                      className="aura-card aura-card-interactive tap-spring group relative flex h-full flex-col rounded-2xl p-4 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/45"
                    >
                      {/* Gold Featured Pill (keep exact 'Featured' text strictly on featured cards) */}
                      {project.isFeatured && (
                        <span className="font-display absolute right-6 top-6 z-20 inline-flex items-center gap-1 rounded-full bg-[#F5C451] px-2.5 py-1 text-[11px] font-bold text-[#040817] shadow-[0_0_18px_-2px_rgba(245,196,81,0.75)]">
                          <Star className="h-3 w-3 fill-[#040817]" aria-hidden="true" />
                          <span>Featured</span>
                        </span>
                      )}

                      {/* Cover Image Frame */}
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-sky-200/20 bg-[#040817]">
                        {coverSrc ? (
                          <img
                            src={coverSrc}
                            alt={project.title}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#081538] text-sky-300/50">
                            <FolderOpen className="h-10 w-10 opacity-45" aria-hidden="true" />
                            <span className="font-display text-xs font-bold uppercase tracking-wider opacity-70">
                              {t.works.noPreview}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Card HUD Meta Row */}
                      <div className="mt-4 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-xl font-bold leading-none text-[#F5C451]">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <CrosshairMark />
                        </div>
                        {project.category && (
                          <span className="truncate rounded-full border border-sky-300/35 bg-sky-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200">
                            {project.category.name}
                          </span>
                        )}
                      </div>

                      {/* Title & Summary */}
                      <h3 className="font-display mt-2.5 flex items-start justify-between gap-2 text-lg font-bold leading-snug text-white transition-colors group-hover:text-[#F5C451]">
                        <span>{project.title}</span>
                        <ArrowUpRight
                          className="mt-0.5 h-4 w-4 shrink-0 text-sky-300/60 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#F5C451]"
                          aria-hidden="true"
                        />
                      </h3>

                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-sky-100/75">
                        {project.summary}
                      </p>

                      {/* Tags + HUD Barcode Footer */}
                      <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                        {visibleTags.length > 0 ? (
                          <ul className="flex flex-wrap gap-1.5">
                            {visibleTags.map((tag) => (
                              <li
                                key={tag}
                                className="rounded-md border border-sky-300/20 bg-[#040B22]/75 px-2 py-0.5 text-[11px] font-medium text-sky-100"
                              >
                                #{tag}
                              </li>
                            ))}
                            {extraTagCount > 0 && (
                              <li className="rounded-md bg-sky-400/15 px-2 py-0.5 font-display text-[11px] font-bold text-sky-200">
                                +{extraTagCount}
                              </li>
                            )}
                          </ul>
                        ) : (
                          <span />
                        )}

                        <HudBarcode className="h-3 w-11 shrink-0 text-sky-300/35 transition-colors group-hover:text-[#F5C451]/70" />
                      </div>
                    </Link>
                  </InteractiveTiltCard>
                </ScrollReveal>
              );
            })}
          </div>
        )}
        </CursorFollowZone>

        {/* Bottom 4-Color Studio Swatch Dock (Social Media Flyer Designs DNA) */}
        <div
          aria-hidden="true"
          className="mt-14 flex items-center justify-center"
        >
          <div className="inline-flex items-center gap-2.5 rounded-full border border-sky-300/25 bg-[#071438]/80 px-4 py-2 shadow-lg backdrop-blur-md">
            <span className="h-3.5 w-3.5 rounded-sm bg-[#F5C451] shadow-[0_0_8px_rgba(245,196,81,0.6)]" />
            <span className="h-3.5 w-3.5 rounded-sm bg-[#1D63FF] shadow-[0_0_8px_rgba(29,99,255,0.7)]" />
            <span className="h-3.5 w-3.5 rounded-sm bg-[#F8FAFC]" />
            <span className="h-3.5 w-3.5 rounded-sm bg-[#A855F7] shadow-[0_0_8px_rgba(168,85,247,0.6)]" />
            <span className="font-display ml-1 text-[10px] font-bold uppercase tracking-[0.22em] text-sky-200/80">
              STUDIO PALETTE
            </span>
          </div>
        </div>
      </div>

      {/* Immersive 3D Folder Exhibition Room */}
      <FolderExhibitionRoom
        isOpen={isRoomOpen}
        categories={sortedCategories}
        activeSlug={selectedSlug}
        roomProjects={roomProjects}
        allProjectsCount={orderedProjects.length}
        countsByCategoryId={countsByCategoryId}
        locale={locale}
        onSelectRoom={(slug) => handleSelectCategory(slug)}
        onClose={() => setIsRoomOpen(false)}
      />
    </section>
  );
}
