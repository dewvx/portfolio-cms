'use client';

import React, { type CSSProperties, useEffect, useState } from 'react';
import Link from 'next/link';
import type { Category } from '@prisma/client';
import { ArrowUpRight, FolderOpen, Search, Star, Tag, X } from 'lucide-react';
import type { FolderPreviewItem, ProjectDTO } from '@/server/services/project.service';
import { BinderClip } from './CraftOrnaments';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';
import { collectUniqueTags, filterWorksProjects } from './works-filter';

export type WorksSectionProps = {
  categories: Category[];
  projects: ProjectDTO[];
  folderPreviews: Record<string, FolderPreviewItem[]>;
  locale?: Locale;
};

const CARD_TILTS = ['-1.4deg', '1deg', '-0.9deg', '1.3deg'];
const CLIP_COLORS: Array<'pink' | 'yellow' | 'blue'> = ['pink', 'yellow', 'blue'];

type GlassFolderCardProps = {
  label: string;
  count: number;
  previews: FolderPreviewItem[];
  isActive: boolean;
  onSelect: () => void;
};

function GlassFolderCard({ label, count, previews, isActive, onSelect }: GlassFolderCardProps) {
  const miniCards = previews.slice(0, 3);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isActive}
      className={`glass-folder group relative flex w-full max-w-[230px] flex-col items-center rounded-2xl px-2 pb-2 pt-10 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFD23F] ${
        isActive ? 'glass-folder-active' : ''
      }`}
    >
      <div className="glass-folder-stage relative h-36 w-full sm:h-40">
        {/* Count badge pinned top-right */}
        <span
          className={`font-display absolute -right-1.5 -top-3 z-30 flex h-8 min-w-8 items-center justify-center rounded-full border-2 px-1.5 text-xs font-bold shadow-md ${
            isActive
              ? 'border-[#071A42] bg-[#FFD23F] text-[#071A42]'
              : 'border-sky-200/80 bg-[#FFFDF9] text-[#071A42]'
          }`}
        >
          {String(count).padStart(2, '0')}
        </span>

        {/* Back folder plate with tab */}
        <div className="glass-folder-back absolute inset-x-1 bottom-0 top-3 rounded-xl">
          <div className="absolute -top-3 left-3 h-4 w-16 rounded-t-lg border-x border-t border-sky-200/40 bg-[#1D4ED8]/70" />
        </div>

        {/* Up to 3 peeking thumbnail sheets */}
        <div className="glass-folder-peeks pointer-events-none absolute inset-x-3 bottom-6 top-0 z-10 flex items-end justify-center">
          {miniCards.length > 0 ? (
            miniCards.map((item, idx) => {
              const offsetClasses =
                miniCards.length === 1
                  ? 'translate-y-0 rotate-0 z-20'
                  : miniCards.length === 2
                    ? idx === 0
                      ? '-translate-x-4 translate-y-1 -rotate-6 z-10'
                      : 'translate-x-4 translate-y-0 rotate-5 z-20'
                    : idx === 0
                      ? '-translate-x-7 translate-y-2 -rotate-9 z-10'
                      : idx === 1
                        ? 'translate-x-0 -translate-y-2 rotate-0 z-30'
                        : 'translate-x-7 translate-y-2 rotate-9 z-20';

              return (
                <div
                  key={`${item.id}-${idx}`}
                  className={`absolute bottom-0 h-24 w-24 overflow-hidden rounded-lg border border-white/80 bg-[#FFFDF9] shadow-lg sm:h-28 sm:w-28 ${offsetClasses}`}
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
            <div className="absolute bottom-2 flex h-20 w-24 items-center justify-center rounded-lg border border-dashed border-sky-200/40 bg-white/10 text-sky-100/70">
              <FolderOpen className="h-7 w-7" aria-hidden="true" />
            </div>
          )}
        </div>

        {/* Translucent glowing front pocket */}
        <div className="glass-folder-flap absolute inset-x-0 bottom-0 z-20 flex h-24 flex-col justify-end rounded-xl p-4 sm:h-26">
          <div className="mb-1 flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`inline-block h-2 w-2 rounded-full ${
                isActive ? 'bg-[#FFD23F]' : 'bg-sky-300'
              }`}
            />
            <span className="font-display text-[10px] font-bold uppercase tracking-widest text-sky-100">
              Folder
            </span>
          </div>
          <span className="font-display line-clamp-2 text-sm font-bold leading-snug text-[#FFFDF9] drop-shadow-sm sm:text-base">
            {label}
          </span>
        </div>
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
  const orderedProjects = [...projects].sort((a, b) => a.sortOrder - b.sortOrder);
  const availableTags = collectUniqueTags(orderedProjects);
  const visibleProjects = filterWorksProjects(orderedProjects, {
    categoryId: selectedCategory?.id ?? null,
    tag: selectedTag,
    query: searchQuery,
  });
  const hasAnyFilter = Boolean(selectedCategory || selectedTag || searchQuery.trim());

  return (
    <section
      id="works"
      className="navy-grid relative overflow-x-clip px-4 py-20 text-[#FFFDF9] sm:px-6 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-6xl">
        {/* Dark Contrast Header */}
        <div className="mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-display mb-2 inline-flex items-center gap-2 rounded-full border border-sky-300/40 bg-sky-400/15 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-sky-200">
              03 / Selected Archive
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#FFFDF9] sm:text-5xl">
              SELECTED{' '}
              <span className="font-editorial text-4xl font-normal italic text-[#FFD23F] sm:text-6xl">
                Works
              </span>
            </h2>
            <p className="mt-2 max-w-xl text-sm text-blue-100/90 sm:text-base">
              {t.works.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-sky-200 sm:text-sm">
            <span className="font-display rounded-lg border border-sky-300/35 bg-[#0D348C]/60 px-3 py-1.5 font-semibold">
              {selectedCategory ? selectedCategory.name : t.works.allShort} · {visibleProjects.length} {t.works.countUnit}
            </span>
          </div>
        </div>

        {/* Interactive 3D Translucent Glass Category Folders */}
        <div
          role="group"
          aria-label={t.works.categoriesAria}
          className="mb-16 grid grid-cols-2 justify-items-center gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4"
        >
          <GlassFolderCard
            label={t.works.allFolderLabel}
            count={projects.length}
            previews={folderPreviews.all ?? []}
            isActive={selectedSlug === 'all'}
            onSelect={() => handleSelectCategory('all')}
          />

          {sortedCategories.map((category) => {
            const count = projects.filter((project) => project.categoryId === category.id).length;
            return (
              <GlassFolderCard
                key={category.id}
                label={category.name}
                count={count}
                previews={folderPreviews[category.slug] ?? []}
                isActive={selectedSlug === category.slug}
                onSelect={() => handleSelectCategory(category.slug)}
              />
            );
          })}
        </div>

        {/* Search & Tech Stack / Tag Filter Bar */}
        <div className="mb-10 space-y-4 rounded-2xl border border-sky-300/30 bg-[#0D348C]/45 p-4 backdrop-blur-sm sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-200"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label={t.works.searchAria}
                value={searchQuery}
                onChange={(event) => handleSearchChange(event.target.value)}
                placeholder={t.works.searchPlaceholder}
                className="w-full rounded-xl border border-sky-300/40 bg-[#071A42]/65 py-2.5 pl-10 pr-9 text-sm text-[#FFFDF9] placeholder:text-sky-200/65 focus:border-[#FFD23F] focus:outline-none focus:ring-2 focus:ring-[#FFD23F]/40"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label={t.works.clearSearchAria}
                  onClick={() => handleSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-sky-200 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {hasAnyFilter && (
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#FFD23F]/60 bg-[#FFD23F]/15 px-4 py-2.5 text-xs font-bold text-[#FFD23F] transition-colors hover:bg-[#FFD23F] hover:text-[#071A42] sm:text-sm"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.works.clearAllFilters}</span>
              </button>
            )}
          </div>

          {availableTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-semibold text-sky-200">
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
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD23F] ${
                      isActive
                        ? 'border-[#071A42] bg-[#FFD23F] text-[#071A42]'
                        : 'border-sky-300/35 bg-[#071A42]/45 text-blue-100 hover:border-[#FFD23F]/70 hover:text-[#FFD23F]'
                    }`}
                  >
                    <span>#{item.tag}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-display text-[10px] font-bold leading-none ${
                        isActive ? 'bg-[#071A42]/15 text-[#071A42]' : 'bg-white/10 text-sky-200'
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
          <div className="mb-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-300/30 bg-[#0D348C]/45 px-5 py-3 text-sm text-blue-100">
            <p>{selectedCategory.description}</p>
            <button
              type="button"
              onClick={() => handleSelectCategory('all')}
              className="font-semibold text-[#FFD23F] underline underline-offset-4 hover:text-white"
            >
              {t.works.showAllWorks}
            </button>
          </div>
        )}

        {/* Binder-Clipped Torn-Paper Project Cards Grid */}
        {visibleProjects.length === 0 ? (
          <div className="mx-auto max-w-lg rounded-2xl border-2 border-dashed border-sky-300/45 bg-[#0D348C]/35 px-6 py-14 text-center backdrop-blur-sm">
            <FolderOpen className="mx-auto mb-4 h-12 w-12 text-[#FFD23F]" aria-hidden="true" />
            <h3 className="text-lg font-bold text-[#FFFDF9] sm:text-xl">
              {hasAnyFilter ? t.works.emptyFilteredTitle : t.works.emptyAllTitle}
            </h3>
            <p className="mt-2 text-sm text-blue-100/85">
              {hasAnyFilter ? t.works.emptyFilteredBody : t.works.emptyAllBody}
            </p>
            {hasAnyFilter && (
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="mt-6 inline-flex items-center gap-2 rounded-xl border-2 border-[#071A42] bg-[#FFD23F] px-5 py-2.5 text-sm font-bold text-[#071A42] sticker-shadow-sm transition-transform hover:-translate-y-0.5"
              >
                {t.works.showAllWorks}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-7 gap-y-12 pt-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProjects.map((project, index) => {
              const coverSrc = project.coverImageUrl || project.images[0]?.imageUrl || null;
              const clipColor = CLIP_COLORS[index % CLIP_COLORS.length];
              const tilt = CARD_TILTS[index % CARD_TILTS.length];
              const visibleTags = project.tags.slice(0, 3);
              const extraTagCount = project.tags.length - visibleTags.length;

              return (
                <Link
                  key={project.id}
                  href={`/works/${project.slug}`}
                  style={{ '--card-tilt': tilt } as CSSProperties}
                  className="project-card-tilt group relative block rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFD23F]"
                >
                  {/* Top Binder Clip */}
                  <div className="pointer-events-none absolute -top-7 left-1/2 z-20 -translate-x-1/2">
                    <BinderClip color={clipColor} className="h-12 w-14" />
                  </div>

                  {/* Yellow Featured Sticker Badge */}
                  {project.isFeatured && (
                    <span className="font-display absolute -right-2 -top-2 z-20 inline-flex rotate-6 items-center gap-1 rounded-full border-2 border-[#071A42] bg-[#FFD23F] px-3 py-1 text-xs font-bold text-[#071A42] sticker-shadow-sm">
                      <Star className="h-3.5 w-3.5 fill-[#071A42]" aria-hidden="true" />
                      <span>Featured</span>
                    </span>
                  )}

                  {/* Torn-edge Paper Card */}
                  <article className="torn-paper flex h-full flex-col rounded-xl border-2 border-[#071A42] bg-[#FFFDF9] px-4 pb-7 pt-9 text-[#071A42] shadow-[0_20px_36px_-14px_rgba(2,10,30,0.58)]">
                    <div className="pointer-events-none absolute left-4 right-4 top-2.5 h-3.5 punch-holes-navy opacity-65" />

                    {/* Cover Image Frame */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border-2 border-[#071A42] bg-[#F6F8FC]">
                      {coverSrc ? (
                        <img
                          src={coverSrc}
                          alt={project.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="paper-grid flex h-full w-full flex-col items-center justify-center gap-2 text-[#1557D6]">
                          <FolderOpen className="h-10 w-10 opacity-45" aria-hidden="true" />
                          <span className="font-display text-xs font-bold uppercase tracking-wider opacity-60">
                            {t.works.noPreview}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Card Meta Row */}
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <span className="font-display text-2xl font-bold leading-none text-[#1557D6]">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {project.category && (
                        <span className="truncate rounded-full border border-[#1557D6]/30 bg-[#DBEAFE] px-2.5 py-0.5 text-[11px] font-bold text-[#0D348C]">
                          {project.category.name}
                        </span>
                      )}
                    </div>

                    {/* Title & Summary */}
                    <h3 className="font-display mt-2 flex items-start justify-between gap-2 text-lg font-bold leading-snug text-[#071A42] group-hover:text-[#1557D6]">
                      <span>{project.title}</span>
                      <ArrowUpRight
                        className="mt-0.5 h-4 w-4 shrink-0 opacity-60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </h3>

                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#475569]">
                      {project.summary}
                    </p>

                    {/* Tags */}
                    {visibleTags.length > 0 && (
                      <ul className="mt-auto flex flex-wrap gap-1.5 pt-4">
                        {visibleTags.map((tag) => (
                          <li
                            key={tag}
                            className="rounded-md border border-[#071A42]/15 bg-[#F6F8FC] px-2 py-0.5 text-[11px] font-semibold text-[#334155]"
                          >
                            #{tag}
                          </li>
                        ))}
                        {extraTagCount > 0 && (
                          <li className="rounded-md bg-[#E2E8F0] px-2 py-0.5 font-display text-[11px] font-bold text-[#475569]">
                            +{extraTagCount}
                          </li>
                        )}
                      </ul>
                    )}
                  </article>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
