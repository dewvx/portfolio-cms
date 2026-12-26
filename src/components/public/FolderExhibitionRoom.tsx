'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { Category } from '@prisma/client';
import {
  ArrowUpRight,
  Briefcase,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Disc3,
  DoorOpen,
  FolderOpen,
  Images,
  Pause,
  Play,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import type { ProjectDTO } from '@/server/services/project.service';
import { BackstageGalleryRing, type BackstageRingItem } from './BackstageGalleryRing';
import {
  CompassDialRing,
  CrosshairMark,
  GlossyBluePin,
  HudBarcode,
  PlanetOrbitIcon,
} from './CraftOrnaments';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';
import { InteractiveTiltCard } from './InteractiveTiltCard';
import { safeUrlTransform } from './MarkdownContent';
import { useGlidingHighlight } from './MotionPrimitives';
import { trapFocusOnTab } from './ProjectGalleryLightbox';

export type ProjectRoomFrame = {
  id: string;
  url: string;
  caption: string;
};

export function wrapRoomIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return ((index % total) + total) % total;
}

export function collectProjectFrames(project: ProjectDTO): ProjectRoomFrame[] {
  const frames: ProjectRoomFrame[] = [];
  const seen = new Set<string>();

  if (project.coverImageUrl) {
    seen.add(project.coverImageUrl);
    frames.push({
      id: `${project.id}-cover`,
      url: project.coverImageUrl,
      caption: project.title,
    });
  }

  const sortedGallery = [...project.images].sort((a, b) => a.sortOrder - b.sortOrder);
  for (const img of sortedGallery) {
    if (!img.imageUrl || seen.has(img.imageUrl)) continue;
    seen.add(img.imageUrl);
    frames.push({
      id: img.id,
      url: img.imageUrl,
      caption: img.caption || project.title,
    });
  }

  return frames;
}

export type FolderExhibitionRoomProps = {
  isOpen: boolean;
  categories: Category[];
  activeSlug: string;
  roomProjects: ProjectDTO[];
  allProjectsCount: number;
  countsByCategoryId: Record<string, number>;
  initialIndex?: number;
  locale?: Locale;
  onSelectRoom: (slug: string) => void;
  onClose: () => void;
};

export function FolderExhibitionRoom({
  isOpen,
  categories,
  activeSlug,
  roomProjects,
  allProjectsCount,
  countsByCategoryId,
  initialIndex = 0,
  locale = DEFAULT_LOCALE,
  onSelectRoom,
  onClose,
}: FolderExhibitionRoomProps) {
  const t = getPublicUiCopy(locale);
  const [roomViewMode, setRoomViewMode] = useState<'ring' | 'spotlight'>('ring');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [activeShotIndex, setActiveShotIndex] = useState<number>(0);
  const [isPlayingShowreel, setIsPlayingShowreel] = useState<boolean>(false);
  const [hoveredRoomTab, setHoveredRoomTab] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const swipeStartXRef = useRef<number | null>(null);
  const { containerRef: roomTabsRef, box: roomTabHighlight } = useGlidingHighlight(
    hoveredRoomTab ?? activeSlug,
  );

  useEffect(() => {
    if (!isOpen) {
      setIsPlayingShowreel(false);
      return;
    }
    setActiveIndex(wrapRoomIndex(initialIndex, roomProjects.length));
    setActiveShotIndex(0);
    setIsPlayingShowreel(false);
  }, [isOpen, activeSlug, initialIndex, roomProjects.length]);

  useEffect(() => {
    setActiveShotIndex(0);
  }, [activeIndex]);

  useEffect(() => {
    if (!isOpen || !isPlayingShowreel || roomProjects.length <= 1) {
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIsPlayingShowreel(false);
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => wrapRoomIndex(prev + 1, roomProjects.length));
    }, 3800);

    return () => window.clearInterval(timer);
  }, [isOpen, isPlayingShowreel, roomProjects.length]);

  const goPrev = () => {
    if (roomProjects.length <= 1) return;
    setIsPlayingShowreel(false);
    setActiveIndex((prev) => wrapRoomIndex(prev - 1, roomProjects.length));
  };

  const goNext = () => {
    if (roomProjects.length <= 1) return;
    setIsPlayingShowreel(false);
    setActiveIndex((prev) => wrapRoomIndex(prev + 1, roomProjects.length));
  };

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (roomProjects.length > 1) {
          setIsPlayingShowreel(false);
          setActiveIndex((prev) => wrapRoomIndex(prev - 1, roomProjects.length));
        }
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (roomProjects.length > 1) {
          setIsPlayingShowreel(false);
          setActiveIndex((prev) => wrapRoomIndex(prev + 1, roomProjects.length));
        }
      } else if (event.key === 'Tab' && dialogRef.current) {
        const dialog = dialogRef.current;
        const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        trapFocusOnTab(
          {
            contains: (node) => dialog.contains(node),
            focus: () => dialog.focus(),
            querySelectorAll: (selector) => dialog.querySelectorAll<HTMLElement>(selector),
          },
          event,
          active,
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, roomProjects.length]);

  if (!isOpen) {
    return null;
  }

  const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const currentCategory =
    activeSlug === 'all'
      ? null
      : sortedCategories.find((category) => category.slug === activeSlug) ?? null;
  const roomTitle = currentCategory ? currentCategory.name : t.works.allFolderLabel;
  const roomNumberCode = currentCategory
    ? `ROOM ${String(sortedCategories.findIndex((c) => c.id === currentCategory.id) + 1).padStart(2, '0')}`
    : 'MAIN HALL';

  const safeIndex = wrapRoomIndex(activeIndex, roomProjects.length);
  const activeProject = roomProjects[safeIndex] ?? null;
  const prevProject =
    roomProjects.length > 1
      ? roomProjects[wrapRoomIndex(safeIndex - 1, roomProjects.length)]
      : null;
  const nextProject =
    roomProjects.length > 2
      ? roomProjects[wrapRoomIndex(safeIndex + 1, roomProjects.length)]
      : roomProjects.length === 2
        ? roomProjects[wrapRoomIndex(safeIndex + 1, roomProjects.length)]
        : null;

  const activeFrames = activeProject ? collectProjectFrames(activeProject) : [];
  const currentFrame = activeFrames[activeShotIndex] ?? activeFrames[0] ?? null;
  const safeExternalLinks = activeProject
    ? activeProject.links
        .map((link) => ({ ...link, safeUrl: safeUrlTransform(link.url) }))
        .filter((link) => Boolean(link.safeUrl))
        .slice(0, 2)
    : [];

  const ringItems: BackstageRingItem[] = roomProjects.map((project) => ({
    id: project.id,
    title: project.title,
    subtitle: project.category?.name || project.year || '',
    imageUrl: project.coverImageUrl || project.images[0]?.imageUrl || null,
    badge: project.isFeatured ? 'STAR' : undefined,
  }));

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`${t.works.roomLabel}: ${roomTitle}`}
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#030716]/96 text-[#F5F3EE] backdrop-blur-2xl"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      {/* Studio Room Spotlight Cone, Rotating Compass Dial & Perspective Floor Grid */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* Ceiling Studio Spotlight Beam */}
        <div
          className="absolute inset-x-0 top-0 h-[72vh]"
          style={{
            background:
              'radial-gradient(ellipse 56% 52% at 50% -4%, rgba(56,189,248,0.34) 0%, rgba(29,99,255,0.22) 38%, rgba(168,85,247,0.09) 64%, transparent 82%)',
          }}
        />
        {/* Rotating Sapphire Compass Dial behind exhibition wall */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <CompassDialRing className="dial-spin h-[620px] w-[620px] text-sky-300/35 sm:h-[760px] sm:w-[760px]" />
        </div>
        {/* 3D Perspective Cutting-Mat Exhibition Floor */}
        <div
          className="absolute inset-x-[-20%] bottom-[-14%] h-[38vh] opacity-40"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(56,189,248,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.28) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            transform: 'perspective(460px) rotateX(66deg)',
            maskImage: 'linear-gradient(to top, rgba(0,0,0,1) 10%, transparent 92%)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,1) 10%, transparent 92%)',
          }}
        />
      </div>

      {/* Room Portal Container */}
      <div className="room-portal-enter relative z-10 mx-auto flex min-h-full w-full max-w-7xl flex-col justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5">
        {/* Top Cyber-Editorial Room HUD & Room Switcher */}
        <header className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-300/25 bg-[#071334]/85 px-4 py-3 shadow-[0_18px_40px_-18px_rgba(2,6,23,0.9)] backdrop-blur-xl">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#F5C451]/50 bg-[#F5C451]/15 text-[#F5C451] shadow-[0_0_18px_-4px_rgba(245,196,81,0.5)]">
                <DoorOpen className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-sky-300">
                  <span>{roomNumberCode}</span>
                  <span aria-hidden="true">••</span>
                  <span className="text-[#F5C451]">{t.works.roomLabel}</span>
                </div>
                <h2 className="font-display truncate text-base font-bold text-[#F5F3EE] sm:text-xl">
                  {roomTitle}
                </h2>
              </div>
              <PlanetOrbitIcon className="ml-1 hidden h-6 w-8 shrink-0 text-[#F5C451]/80 md:block" />
              <HudBarcode className="hidden h-4 w-16 shrink-0 text-sky-200/45 lg:block" />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {roomProjects.length > 0 && (
                <div
                  role="group"
                  aria-label={t.works.roomLabel}
                  className="inline-flex items-center rounded-xl border border-sky-300/25 bg-[#040A1E]/85 p-0.5 text-xs font-bold"
                >
                  <button
                    type="button"
                    aria-pressed={roomViewMode === 'ring'}
                    onClick={() => setRoomViewMode('ring')}
                    className={`tap-spring inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-display transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451] ${
                      roomViewMode === 'ring'
                        ? 'bg-[#F5C451] text-[#040817]'
                        : 'text-sky-100/75 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Disc3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.works.viewRing}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={roomViewMode === 'spotlight'}
                    onClick={() => setRoomViewMode('spotlight')}
                    className={`tap-spring inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-display transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451] ${
                      roomViewMode === 'spotlight'
                        ? 'bg-[#F5C451] text-[#040817]'
                        : 'text-sky-100/75 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.works.viewSpotlight}</span>
                  </button>
                </div>
              )}

              {roomProjects.length > 1 && (
                <button
                  type="button"
                  aria-pressed={isPlayingShowreel}
                  onClick={() => setIsPlayingShowreel((prev) => !prev)}
                  className={`tap-spring inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-display text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451] ${
                    isPlayingShowreel
                      ? 'border-[#F5C451] bg-[#F5C451]/20 text-[#F5C451] shadow-[0_0_20px_-4px_rgba(245,196,81,0.5)]'
                      : 'border-sky-300/30 bg-[#040A1E]/80 text-sky-100 hover:border-[#F5C451]/60 hover:text-[#F5C451]'
                  }`}
                >
                  {isPlayingShowreel ? (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  )}
                  <span>{isPlayingShowreel ? t.works.showreelPause : t.works.showreelPlay}</span>
                </button>
              )}

              {roomProjects.length > 0 && (
                <span className="font-display rounded-xl border border-sky-300/25 bg-[#040A1E]/80 px-3 py-1.5 text-xs font-bold tracking-wider text-sky-100">
                  <span className="text-[#F5C451]">{String(safeIndex + 1).padStart(2, '0')}</span>
                  <span className="mx-1 text-slate-500">/</span>
                  <span>{String(roomProjects.length).padStart(2, '0')}</span>
                </span>
              )}

              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label={t.works.roomCloseAria}
                className="btn-shimmer tap-spring inline-flex items-center gap-1.5 rounded-xl bg-[#F5C451] px-3.5 py-2 text-xs font-bold text-[#040817] shadow-[0_0_24px_-4px_rgba(245,196,81,0.65)] transition-transform hover:scale-[1.03] hover:bg-[#FAD474] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white sm:px-4 sm:text-sm"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>{t.works.roomExitButton}</span>
              </button>
            </div>
          </div>

          {/* Room Teleport Tabs with Animate UI Gliding Highlight Capsule */}
          <div
            ref={roomTabsRef}
            role="group"
            aria-label={t.works.roomSwitchAria}
            onPointerLeave={() => setHoveredRoomTab(null)}
            className="relative flex items-center gap-2 overflow-x-auto pb-1"
          >
            <span
              aria-hidden="true"
              style={{
                transform: `translate3d(${roomTabHighlight.left}px, ${roomTabHighlight.top}px, 0)`,
                width: `${roomTabHighlight.width}px`,
                height: `${roomTabHighlight.height}px`,
              }}
              className={`gliding-pill pointer-events-none absolute left-0 top-0 rounded-full border border-sky-200/45 bg-sky-400/20 ${
                roomTabHighlight.visible ? 'opacity-100' : 'opacity-0'
              }`}
            />

            <button
              type="button"
              data-highlight-id="all"
              onPointerEnter={() => setHoveredRoomTab('all')}
              aria-pressed={activeSlug === 'all'}
              onClick={() => {
                setIsPlayingShowreel(false);
                onSelectRoom('all');
              }}
              className={`tap-spring relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451] ${
                activeSlug === 'all'
                  ? 'glossy-pill border-sky-200 text-white'
                  : 'border-sky-300/20 bg-[#071334]/70 text-slate-300 hover:border-sky-300/50 hover:text-white'
              }`}
            >
              <span>{t.works.allFolderLabel}</span>
              <span className="rounded-full bg-black/30 px-1.5 py-0.5 font-display text-[10px]">
                {allProjectsCount}
              </span>
            </button>

            {sortedCategories.map((cat) => {
              const isCurrent = activeSlug === cat.slug;
              const count = countsByCategoryId[cat.id] ?? 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  data-highlight-id={cat.slug}
                  onPointerEnter={() => setHoveredRoomTab(cat.slug)}
                  aria-pressed={isCurrent}
                  onClick={() => {
                    setIsPlayingShowreel(false);
                    onSelectRoom(cat.slug);
                  }}
                  className={`tap-spring relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451] ${
                    isCurrent
                      ? 'glossy-pill border-sky-200 text-white'
                      : 'border-sky-300/20 bg-[#071334]/70 text-slate-300 hover:border-sky-300/50 hover:text-white'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className="rounded-full bg-black/30 px-1.5 py-0.5 font-display text-[10px]">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Main 3D Hanging Gallery Wall */}
        {!activeProject ? (
          <div className="mx-auto my-auto max-w-md rounded-2xl border border-dashed border-sky-300/30 bg-[#071334]/75 px-6 py-14 text-center backdrop-blur-xl">
            <FolderOpen className="mx-auto mb-3 h-12 w-12 text-[#F5C451]" aria-hidden="true" />
            <p className="font-display text-lg font-bold text-white">{t.works.roomEmptyTitle}</p>
            {activeSlug !== 'all' && allProjectsCount > 0 && (
              <button
                type="button"
                onClick={() => onSelectRoom('all')}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F5C451] px-5 py-2.5 text-sm font-bold text-[#040817] hover:bg-[#FAD474]"
              >
                <span>{t.works.roomSwitchAll}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="relative my-auto flex flex-col gap-5">
            {roomViewMode === 'ring' ? (
              <div className="relative">
                {isPlayingShowreel && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 top-0 z-30 h-1 overflow-hidden rounded-full bg-white/10"
                  >
                    <div
                      key={`${activeProject.id}-${safeIndex}-ring-showreel`}
                      className="showreel-progress-bar h-full bg-gradient-to-r from-[#38BDF8] via-[#F5C451] to-[#A855F7]"
                    />
                  </div>
                )}
                <BackstageGalleryRing
                  compact
                  heading={roomTitle}
                  items={ringItems}
                  activeIndex={safeIndex}
                  onSelectIndex={(idx) => {
                    setIsPlayingShowreel(false);
                    setActiveIndex(idx);
                  }}
                  onExpandItem={(idx) => {
                    setIsPlayingShowreel(false);
                    setActiveIndex(idx);
                    setRoomViewMode('spotlight');
                  }}
                  hintText={t.works.ringDragHint}
                  expandLabel={t.works.ringExpandAction}
                />
              </div>
            ) : (
              <div
                className="relative flex flex-col gap-5"
                onPointerDown={(event) => {
                  swipeStartXRef.current = event.clientX;
                }}
                onPointerUp={(event) => {
                  if (swipeStartXRef.current === null) return;
                  const deltaX = event.clientX - swipeStartXRef.current;
                  swipeStartXRef.current = null;
                  if (Math.abs(deltaX) > 48) {
                    if (deltaX < 0) goNext();
                    else goPrev();
                  }
                }}
              >
                {/* Curved Overhead Exhibition Hanging Wire (Social Media DESIGNS 2026 DNA) */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 1200 44"
                  fill="none"
                  className="pointer-events-none mx-auto -mb-7 hidden h-10 w-full max-w-5xl opacity-75 md:block"
                >
                  <path
                    d="M20 6 Q 600 44 1180 6"
                    stroke="url(#galleryRope)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="galleryRope" x1="20" y1="6" x2="1180" y2="6" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#38BDF8" stopOpacity="0.15" />
                      <stop offset="0.5" stopColor="#F5C451" stopOpacity="0.85" />
                      <stop offset="1" stopColor="#38BDF8" stopOpacity="0.15" />
                    </linearGradient>
                  </defs>
                </svg>

                {/* 3D Coverflow Stage: Left Wing + Centerpiece + Right Wing */}
                <div className="relative flex items-center justify-center gap-3 lg:gap-6">
                  {/* Prev Arrow Button */}
                  {roomProjects.length > 1 && (
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label={t.works.roomPrevAria}
                      className="z-30 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-sky-300/35 bg-[#0A1944]/90 text-white shadow-xl transition-all hover:scale-105 hover:border-[#F5C451] hover:bg-[#F5C451] hover:text-[#040817] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451] sm:h-13 sm:w-13"
                    >
                      <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                    </button>
                  )}

                  {/* Left Wing Angled Preview Card (Desktop) */}
                  {prevProject && roomProjects.length > 1 && (
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label={`${t.works.roomPrevAria}: ${prevProject.title}`}
                      style={{
                        transform: 'perspective(1000px) rotateY(26deg) scale(0.86)',
                      }}
                      className="group hidden w-56 shrink-0 flex-col overflow-hidden rounded-2xl border border-sky-300/25 bg-[#071334]/80 p-2.5 text-left opacity-60 shadow-2xl transition-all duration-300 hover:border-[#F5C451]/60 hover:opacity-95 xl:flex"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/10 bg-[#040817]">
                        {prevProject.coverImageUrl || prevProject.images[0]?.imageUrl ? (
                          <img
                            src={prevProject.coverImageUrl || prevProject.images[0]?.imageUrl}
                            alt=""
                            aria-hidden="true"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-500">
                            <FolderOpen className="h-7 w-7" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <p className="font-display mt-2 truncate text-xs font-bold text-sky-100">
                        ← {prevProject.title}
                      </p>
                    </button>
                  )}

                  {/* Centerpiece Hanging Exhibition Frame */}
                  <div className="relative w-full max-w-3xl pt-5">
                    {/* Glossy 3D Blue Pushpin suspending the centerpiece */}
                    <GlossyBluePin className="pointer-events-none absolute -top-2 left-1/2 z-30 h-11 w-9 -translate-x-1/2" />

                    <InteractiveTiltCard maxTiltDeg={4.5}>
                      <div className="aura-card relative overflow-hidden rounded-2xl border-sky-300/35 p-3 shadow-[0_32px_80px_-20px_rgba(2,6,23,0.96),0_0_50px_-12px_rgba(29,99,255,0.5)] sm:p-4">
                        {/* Jitter Showreel Auto-Play Live Progress Bar */}
                        {isPlayingShowreel && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 z-30 h-1 bg-white/10"
                          >
                            <div
                              key={`${activeProject.id}-${safeIndex}-showreel`}
                              className="showreel-progress-bar h-full bg-gradient-to-r from-[#38BDF8] via-[#F5C451] to-[#A855F7]"
                            />
                          </div>
                        )}

                        {/* Poster HUD Corner Header */}
                        <div className="mb-2.5 flex items-center justify-between gap-2 px-1 text-[10px] font-bold uppercase tracking-[0.2em] text-sky-200/75">
                          <span className="inline-flex items-center gap-2">
                            <CrosshairMark double />
                            <span>EXHIBIT #{String(safeIndex + 1).padStart(2, '0')}</span>
                          </span>

                          <div className="flex items-center gap-2">
                            {activeProject.category && (
                              <span className="rounded-full border border-sky-300/35 bg-sky-400/15 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-sky-200">
                                {activeProject.category.name}
                              </span>
                            )}
                            {activeProject.isFeatured && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#F5C451] px-2.5 py-0.5 text-[10px] font-bold tracking-normal text-[#040817]">
                                <Star className="h-2.5 w-2.5 fill-[#040817]" aria-hidden="true" />
                                <span>STAR PICK</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Main Artwork Canvas with Jitter Stacked-Deck Spring Pop */}
                        <div
                          key={`${activeProject.id}-${activeShotIndex}`}
                          className="jitter-deck-swap relative flex aspect-[16/10] max-h-[46vh] w-full items-center justify-center overflow-hidden rounded-xl border border-sky-200/15 bg-[#030714]"
                        >
                          {currentFrame ? (
                            <img
                              src={currentFrame.url}
                              alt={currentFrame.caption}
                              className="h-full w-full object-contain transition-all duration-300"
                            />
                          ) : (
                            <div className="flex flex-col items-center justify-center gap-2 text-slate-500">
                              <Sparkles className="h-10 w-10 text-sky-400/40" aria-hidden="true" />
                              <span className="font-display text-xs font-bold uppercase tracking-widest">
                                {t.works.noPreview}
                              </span>
                            </div>
                          )}

                          {/* Sub-gallery shot switcher pills inside the frame if project has multiple images */}
                          {activeFrames.length > 1 && (
                            <div className="absolute bottom-2.5 left-1/2 z-20 flex max-w-[92%] -translate-x-1/2 items-center gap-1.5 overflow-x-auto rounded-full border border-white/20 bg-[#040817]/85 px-3 py-1.5 backdrop-blur-md">
                              <Images className="h-3.5 w-3.5 shrink-0 text-[#F5C451]" aria-hidden="true" />
                              <span className="font-display mr-1 shrink-0 text-[10px] font-bold text-slate-300">
                                {t.works.roomShotsLabel}:
                              </span>
                              {activeFrames.map((frame, shotIdx) => (
                                <button
                                  key={frame.id}
                                  type="button"
                                  onClick={() => {
                                    setIsPlayingShowreel(false);
                                    setActiveShotIndex(shotIdx);
                                  }}
                                  aria-pressed={activeShotIndex === shotIdx}
                                  className={`font-display h-6 min-w-6 rounded-full px-1.5 text-[11px] font-bold transition-colors ${
                                    activeShotIndex === shotIdx
                                      ? 'bg-[#F5C451] text-[#040817]'
                                      : 'bg-white/10 text-slate-200 hover:bg-white/25'
                                  }`}
                                >
                                  {shotIdx + 1}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </InteractiveTiltCard>
                  </div>

                  {/* Right Wing Angled Preview Card (Desktop) */}
                  {nextProject && roomProjects.length > 1 && (
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label={`${t.works.roomNextAria}: ${nextProject.title}`}
                      style={{
                        transform: 'perspective(1000px) rotateY(-26deg) scale(0.86)',
                      }}
                      className="group hidden w-56 shrink-0 flex-col overflow-hidden rounded-2xl border border-sky-300/25 bg-[#071334]/80 p-2.5 text-right opacity-60 shadow-2xl transition-all duration-300 hover:border-[#F5C451]/60 hover:opacity-95 xl:flex"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/10 bg-[#040817]">
                        {nextProject.coverImageUrl || nextProject.images[0]?.imageUrl ? (
                          <img
                            src={nextProject.coverImageUrl || nextProject.images[0]?.imageUrl}
                            alt=""
                            aria-hidden="true"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-500">
                            <FolderOpen className="h-7 w-7" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <p className="font-display mt-2 truncate text-xs font-bold text-sky-100">
                        {nextProject.title} →
                      </p>
                    </button>
                  )}

                  {/* Next Arrow Button */}
                  {roomProjects.length > 1 && (
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label={t.works.roomNextAria}
                      className="z-30 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-sky-300/35 bg-[#0A1944]/90 text-white shadow-xl transition-all hover:scale-105 hover:border-[#F5C451] hover:bg-[#F5C451] hover:text-[#040817] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451] sm:h-13 sm:w-13"
                    >
                      <ChevronRight className="h-6 w-6" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Active Artwork Cyber-HUD Dossier Panel */}
            <div className="mx-auto grid w-full max-w-4xl grid-cols-1 items-center gap-4 rounded-2xl border border-sky-300/25 bg-[#071334]/88 p-4 shadow-2xl backdrop-blur-xl md:grid-cols-12 sm:p-5">
              <div className="min-w-0 space-y-2 md:col-span-8">
                <div className="flex flex-wrap items-center gap-2 text-xs text-sky-200/80">
                  {activeProject.year && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-sky-300/20 bg-[#040A1E]/70 px-2 py-0.5 font-display font-semibold">
                      <Calendar className="h-3 w-3 text-[#F5C451]" aria-hidden="true" />
                      <span>{activeProject.year}</span>
                    </span>
                  )}
                  {activeProject.role && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-sky-300/20 bg-[#040A1E]/70 px-2 py-0.5 font-medium">
                      <Briefcase className="h-3 w-3 text-sky-300" aria-hidden="true" />
                      <span>{activeProject.role}</span>
                    </span>
                  )}
                  {activeProject.client && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-sky-300/20 bg-[#040A1E]/70 px-2 py-0.5 font-medium">
                      <Building2 className="h-3 w-3 text-purple-300" aria-hidden="true" />
                      <span>{activeProject.client}</span>
                    </span>
                  )}
                </div>

                <h3 className="font-display text-lg font-bold leading-snug text-white sm:text-2xl">
                  {activeProject.title}
                </h3>
                <p className="line-clamp-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {activeProject.summary}
                </p>

                {activeProject.tags.length > 0 && (
                  <ul className="flex flex-wrap gap-1.5 pt-1">
                    {activeProject.tags.slice(0, 6).map((tag) => (
                      <li
                        key={tag}
                        className="rounded-md border border-sky-300/20 bg-sky-400/10 px-2 py-0.5 text-[11px] font-medium text-sky-100"
                      >
                        #{tag}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 md:col-span-4 md:flex-col md:items-stretch">
                <Link
                  href={`/works/${activeProject.slug}`}
                  onClick={onClose}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5C451] px-4 py-3 text-sm font-bold text-[#040817] shadow-[0_0_26px_-4px_rgba(245,196,81,0.65)] transition-all hover:-translate-y-0.5 hover:bg-[#FAD474] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/45"
                >
                  <span>{t.works.roomOpenCaseStudy}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                {safeExternalLinks.map((ext, idx) => (
                  <a
                    key={`${ext.label}-${idx}`}
                    href={ext.safeUrl}
                    target={ext.safeUrl.startsWith('http') ? '_blank' : undefined}
                    rel={ext.safeUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-300/30 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-sky-100 transition-colors hover:border-[#F5C451] hover:text-[#F5C451]"
                  >
                    <span className="truncate">{ext.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Bottom Room Filmstrip Dock (Spotlight mode only; Ring mode uses arc + index grid) + Studio Swatch Bar */}
        <footer className="space-y-2.5">
          {roomViewMode === 'spotlight' && roomProjects.length > 1 && (
            <div className="mx-auto flex max-w-4xl items-center gap-2.5 overflow-x-auto rounded-2xl border border-sky-300/20 bg-[#050E29]/85 p-2.5 backdrop-blur-xl">
              {roomProjects.map((item, idx) => {
                const thumb = item.coverImageUrl || item.images[0]?.imageUrl || null;
                const selected = idx === safeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setIsPlayingShowreel(false);
                      setActiveIndex(idx);
                    }}
                    aria-pressed={selected}
                    title={item.title}
                    className={`group relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451] sm:h-16 sm:w-24 ${
                      selected
                        ? 'scale-105 border-2 border-[#F5C451] shadow-[0_0_20px_-4px_rgba(245,196,81,0.75)]'
                        : 'border-white/15 opacity-55 hover:opacity-95'
                    }`}
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#091538] text-xs font-bold text-slate-400">
                        {String(idx + 1).padStart(2, '0')}
                      </div>
                    )}
                    <span className="font-display absolute bottom-1 left-1 rounded bg-[#040817]/80 px-1 text-[9px] font-bold text-[#F5C451]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-[11px] text-slate-400">
            <p>{t.works.roomKeyboardHint}</p>
            {/* 4-Color Studio Swatch Pill from Flyer Designs ref */}
            <div
              aria-hidden="true"
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-[#071334]/80 px-3 py-1"
            >
              <span className="h-2.5 w-2.5 rounded-sm bg-[#F5C451]" />
              <span className="h-2.5 w-2.5 rounded-sm bg-[#38BDF8]" />
              <span className="h-2.5 w-2.5 rounded-sm bg-[#F8FAFC]" />
              <span className="h-2.5 w-2.5 rounded-sm bg-[#A855F7]" />
              <span className="font-display ml-1 text-[9px] font-bold uppercase tracking-widest text-sky-200/70">
                DXVV ROOM
              </span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
