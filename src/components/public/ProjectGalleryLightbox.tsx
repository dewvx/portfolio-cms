'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { ProjectImage } from '@prisma/client';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export type FocusableLike = {
  focus: () => void;
  getClientRects: () => { length: number };
};

export function trapFocusOnTab<T extends FocusableLike>(
  dialog: {
    contains: (node: T | null) => boolean;
    focus: () => void;
    querySelectorAll: (selector: string) => Iterable<T>;
  },
  event: { key: string; shiftKey: boolean; preventDefault: () => void },
  activeElement: T | null,
): void {
  if (event.key !== 'Tab') {
    return;
  }

  const focusables = Array.from(dialog.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (el) => el.getClientRects().length > 0,
  );

  if (focusables.length === 0) {
    event.preventDefault();
    dialog.focus();
    return;
  }

  if (focusables.length === 1) {
    event.preventDefault();
    focusables[0].focus();
    return;
  }

  const first = focusables[0];
  const last = focusables[focusables.length - 1];

  if (!activeElement || !dialog.contains(activeElement)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return;
  }

  if (event.shiftKey && activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

export type ProjectGalleryLightboxProps = {
  images: ProjectImage[];
  projectTitle: string;
  locale?: Locale;
};

export function ProjectGalleryLightbox({
  images,
  projectTitle,
  locale = DEFAULT_LOCALE,
}: ProjectGalleryLightboxProps) {
  const t = getPublicUiCopy(locale);
  const sortedImages = [...images].sort((a, b) => a.sortOrder - b.sortOrder);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const triggerRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lastIndexRef = useRef<number | null>(null);

  const isOpen = activeIndex !== null;
  const activeImage = activeIndex !== null ? sortedImages[activeIndex] ?? null : null;

  const closeLightbox = () => {
    const restoreIdx = lastIndexRef.current;
    setActiveIndex(null);
    if (restoreIdx !== null) {
      window.requestAnimationFrame(() => {
        triggerRefs.current[restoreIdx]?.focus();
      });
    }
  };

  const showPrev = () => {
    setActiveIndex((prev) => {
      if (prev === null || sortedImages.length === 0) return prev;
      return (prev - 1 + sortedImages.length) % sortedImages.length;
    });
  };

  const showNext = () => {
    setActiveIndex((prev) => {
      if (prev === null || sortedImages.length === 0) return prev;
      return (prev + 1) % sortedImages.length;
    });
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        showNext();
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
  }, [isOpen, sortedImages.length]);

  if (sortedImages.length === 0) {
    return null;
  }

  return (
    <section aria-label={t.projectDetail.galleryAria} className="mt-12">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 className="font-display flex items-center gap-2.5 text-2xl font-bold text-[#071A42]">
          <span className="inline-block h-3 w-3 rounded-sm bg-[#FFD23F] border border-[#071A42]" aria-hidden="true" />
          <span>Gallery</span>
        </h2>
        <span className="font-display rounded-full border border-[#071A42]/20 bg-[#DBEAFE] px-3 py-1 text-xs font-bold text-[#0D348C]">
          {sortedImages.length} {t.projectDetail.galleryCountUnit}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {sortedImages.map((image, idx) => (
          <figure
            key={image.id}
            className="group overflow-hidden rounded-xl border-2 border-[#071A42] bg-[#FFFDF9] p-3 shadow-[0_14px_26px_-14px_rgba(7,26,66,0.35)]"
          >
            <button
              ref={(el) => {
                triggerRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => {
                lastIndexRef.current = idx;
                setActiveIndex(idx);
              }}
              aria-label={`${t.projectDetail.openLightboxPrefix}: ${image.caption || `${projectTitle} #${idx + 1}`}`}
              className="relative block aspect-[4/3] w-full overflow-hidden rounded-lg border border-[#071A42]/20 bg-[#F6F8FC] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1557D6]"
            >
              <img
                src={image.imageUrl}
                alt={image.caption || `${projectTitle} image ${idx + 1}`}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <span className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#071A42] bg-[#FFD23F] text-[#071A42] opacity-90 shadow-md transition-transform group-hover:scale-105">
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>

            {image.caption && (
              <figcaption className="mt-2.5 px-1 text-sm leading-relaxed text-[#475569]">
                {image.caption}
              </figcaption>
            )}
          </figure>
        ))}
      </div>

      {isOpen && activeImage && (
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={`ภาพขยาย ${activeIndex + 1} จาก ${sortedImages.length}`}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#071A42]/92 p-4 backdrop-blur-md sm:p-6"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeLightbox();
            }
          }}
        >
          {/* Top Bar */}
          <div className="mb-4 flex w-full max-w-5xl items-center justify-between gap-4 text-[#FFFDF9]">
            <span className="font-display rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-xs font-bold tracking-wider sm:text-sm">
              {activeIndex + 1} / {sortedImages.length}
            </span>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeLightbox}
              aria-label={t.projectDetail.closeLightboxAria}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#071A42] bg-[#FFD23F] text-[#071A42] sticker-shadow-sm transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Main Image & Controls */}
          <div className="relative flex w-full max-w-5xl flex-1 items-center justify-center gap-3">
            {sortedImages.length > 1 && (
              <button
                type="button"
                onClick={showPrev}
                aria-label={t.projectDetail.prevImageAria}
                className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/30 bg-white/10 text-[#FFFDF9] transition-colors hover:bg-[#FFD23F] hover:text-[#071A42] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFD23F] sm:inline-flex"
              >
                <ChevronLeft className="h-6 w-6" aria-hidden="true" />
              </button>
            )}

            <figure className="flex max-h-[78vh] flex-1 flex-col items-center justify-center">
              <img
                src={activeImage.imageUrl}
                alt={activeImage.caption || `${projectTitle} image ${activeIndex + 1}`}
                className="max-h-[68vh] w-auto max-w-full rounded-xl border-2 border-white/25 bg-[#0A2564] object-contain shadow-2xl"
              />
              {activeImage.caption && (
                <figcaption className="mt-4 max-w-2xl text-center text-sm leading-relaxed text-blue-100 sm:text-base">
                  {activeImage.caption}
                </figcaption>
              )}
            </figure>

            {sortedImages.length > 1 && (
              <button
                type="button"
                onClick={showNext}
                aria-label={t.projectDetail.nextImageAria}
                className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/30 bg-white/10 text-[#FFFDF9] transition-colors hover:bg-[#FFD23F] hover:text-[#071A42] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFD23F] sm:inline-flex"
              >
                <ChevronRight className="h-6 w-6" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Mobile Prev/Next Controls */}
          {sortedImages.length > 1 && (
            <div className="mt-4 flex items-center gap-4 sm:hidden">
              <button
                type="button"
                onClick={showPrev}
                aria-label={t.projectDetail.prevImageAria}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/30 bg-white/10 text-[#FFFDF9] active:bg-[#FFD23F] active:text-[#071A42]"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={showNext}
                aria-label={t.projectDetail.nextImageAria}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/30 bg-white/10 text-[#FFFDF9] active:bg-[#FFD23F] active:text-[#071A42]"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
