'use client';

import React, {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type WheelEvent as ReactWheelEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { FolderOpen, Maximize2 } from 'lucide-react';
import { stepSpring1D } from './MotionPrimitives';

export type BackstageRingItem = {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl: string | null;
  badge?: string;
};

export type RingCardTransform = {
  x: number;
  y: number;
  rotateDeg: number;
  scale: number;
  opacity: number;
  brightness: number;
  zIndex: number;
};

/**
 * Computes the signed distance from `activeFloat` to `index`.
 * Uses an open linear fan when `total < 5`, and shortest circular path when `total >= 5`.
 */
export function computeCircularDelta(
  index: number,
  activeFloat: number,
  total: number,
): number {
  if (total <= 1) return 0;
  if (total < 5) return index - activeFloat;
  let delta = (((index - activeFloat) % total) + total) % total;
  if (delta > total / 2) {
    delta -= total;
  }
  return delta;
}

/**
 * Maps a signed ring offset `delta` onto an upward-concave U-arc matching Motion+ "Gallery: Backstage":
 * center card sits lowest & upright (`0deg`); outer cards sweep upward and tilt tangentially.
 */
export function computeRingCardTransform(
  delta: number,
  radiusPx: number,
  stepDeg: number,
): RingCardTransform {
  const angleDeg = delta * stepDeg;
  const angleRad = (angleDeg * Math.PI) / 180;
  const x = radiusPx * Math.sin(angleRad);
  const y = -radiusPx * (1 - Math.cos(angleRad));
  const rotateDeg = -angleDeg;
  const absDelta = Math.abs(delta);
  const brightness = Math.max(0.32, 1.05 - absDelta * 0.24);
  const opacity =
    absDelta > 3.6 ? 0 : Math.max(0.28, 1 - Math.max(0, absDelta - 1.2) * 0.28);
  const scale = Math.max(0.84, 1 - absDelta * 0.045);
  const zIndex = Math.max(1, 30 - Math.round(absDelta * 6));

  return { x, y, rotateDeg, scale, opacity, brightness, zIndex };
}

function wrapIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return ((index % total) + total) % total;
}

export type BackstageGalleryRingProps = {
  heading: string;
  items: BackstageRingItem[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  onExpandItem: (index: number) => void;
  hintText?: string;
  expandLabel?: string;
  compact?: boolean;
  headerActions?: ReactNode;
};

export function BackstageGalleryRing({
  heading,
  items,
  activeIndex,
  onSelectIndex,
  onExpandItem,
  hintText,
  expandLabel = 'Click to expand',
  compact = false,
  headerActions,
}: BackstageGalleryRingProps) {
  const total = items.length;
  const clampedActive = wrapIndex(activeIndex, total);

  const [displayFloat, setDisplayFloat] = useState<number>(clampedActive);
  const [stageWidth, setStageWidth] = useState<number>(1024);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const physicsRef = useRef({
    pos: clampedActive,
    vel: 0,
    target: clampedActive,
    rafId: 0,
  });
  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startFloat: number;
    moved: boolean;
    suppressClick: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startFloat: clampedActive,
    moved: false,
    suppressClick: false,
  });
  const wheelLockRef = useRef<number>(0);

  // Track stage width so arc radius adapts gracefully across mobile, tablet, and desktop
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setStageWidth(el.clientWidth);
      }
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Animate continuous ring position toward `clampedActive` along the shortest circular path
  useEffect(() => {
    const state = physicsRef.current;
    if (dragRef.current.active) return;

    if (total <= 1) {
      state.pos = 0;
      state.vel = 0;
      state.target = 0;
      setDisplayFloat(0);
      return;
    }

    const shortest = computeCircularDelta(clampedActive, state.pos, total);
    const nextTarget = state.pos + shortest;
    state.target = nextTarget;

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      if (state.rafId) {
        window.cancelAnimationFrame(state.rafId);
        state.rafId = 0;
      }
      state.pos = clampedActive;
      state.vel = 0;
      state.target = clampedActive;
      setDisplayFloat(clampedActive);
      return;
    }

    if (state.rafId) return;

    const tick = () => {
      const next = stepSpring1D(state.pos, state.vel, state.target, 0.14, 0.78);
      state.pos = next.position;
      state.vel = next.velocity;

      if (next.settled) {
        const normalized = wrapIndex(Math.round(state.target), total);
        state.pos = normalized;
        state.target = normalized;
        state.vel = 0;
        state.rafId = 0;
        setDisplayFloat(normalized);
      } else {
        setDisplayFloat(state.pos);
        state.rafId = window.requestAnimationFrame(tick);
      }
    };

    state.rafId = window.requestAnimationFrame(tick);
  }, [clampedActive, total]);

  // Cancel any in-flight rAF on unmount
  useEffect(() => {
    return () => {
      if (physicsRef.current.rafId) {
        window.cancelAnimationFrame(physicsRef.current.rafId);
        physicsRef.current.rafId = 0;
      }
    };
  }, []);

  if (total === 0) {
    return null;
  }

  // Arc geometry tuned to viewport width and compact/full mode
  const isNarrow = stageWidth < 640;
  const radiusPx = compact
    ? isNarrow
      ? 560
      : 820
    : isNarrow
      ? 620
      : 920;
  const stepDeg = compact
    ? isNarrow
      ? 17.5
      : 14.5
    : isNarrow
      ? 18
      : 14.8;
  const dragStepPx = isNarrow ? 150 : 210;

  const handleStagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (total <= 1 || event.button !== 0) return;
    if (physicsRef.current.rafId) {
      window.cancelAnimationFrame(physicsRef.current.rafId);
      physicsRef.current.rafId = 0;
    }
    dragRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startFloat: physicsRef.current.pos,
      moved: false,
      suppressClick: false,
    };
  };

  const handleStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    if (Math.abs(dx) > 8) {
      drag.moved = true;
    }

    let nextFloat = drag.startFloat - dx / dragStepPx;
    if (total < 5) {
      nextFloat = Math.max(-0.45, Math.min(total - 0.55, nextFloat));
    }

    physicsRef.current.pos = nextFloat;
    physicsRef.current.vel = 0;
    setDisplayFloat(nextFloat);
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;

    drag.active = false;
    drag.pointerId = null;

    if (drag.moved) {
      drag.suppressClick = true;
      window.setTimeout(() => {
        dragRef.current.suppressClick = false;
      }, 60);

      const snapped =
        total < 5
          ? Math.max(0, Math.min(total - 1, Math.round(physicsRef.current.pos)))
          : wrapIndex(Math.round(physicsRef.current.pos), total);
      onSelectIndex(snapped);
    }
  };

  const handleStageWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || Math.abs(event.deltaX) < 12) {
      return;
    }
    const now = Date.now();
    if (now - wheelLockRef.current < 260) return;
    wheelLockRef.current = now;

    const dir = event.deltaX > 0 ? 1 : -1;
    const nextIdx =
      total < 5
        ? Math.max(0, Math.min(total - 1, clampedActive + dir))
        : wrapIndex(clampedActive + dir, total);
    onSelectIndex(nextIdx);
  };

  const handleCardClick = (idx: number) => {
    if (dragRef.current.suppressClick) return;
    if (idx === clampedActive) {
      onExpandItem(idx);
    } else {
      onSelectIndex(idx);
    }
  };

  const handleIndexClick = (idx: number) => {
    if (idx === clampedActive) {
      onExpandItem(idx);
    } else {
      onSelectIndex(idx);
    }
  };

  const cardSizeClass = compact
    ? '-ml-[78px] h-[206px] w-[156px] sm:-ml-[96px] sm:h-[252px] sm:w-[192px]'
    : '-ml-[88px] h-[230px] w-[176px] sm:-ml-[106px] sm:h-[280px] sm:w-[212px]';

  return (
    <div className="relative overflow-hidden rounded-2xl border border-sky-300/20 bg-[#030612] shadow-[0_32px_90px_-24px_rgba(2,6,23,0.95)]">
      {/* Subtle studio bottom-center spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 58% 55% at 50% 88%, rgba(29,99,255,0.22) 0%, rgba(245,196,81,0.08) 42%, transparent 74%)',
        }}
      />

      {/* Top Editorial Header (~35%): Display Title Left + 3-Column Index Grid Right */}
      <div
        className={`relative z-20 flex flex-col justify-between gap-4 border-b border-white/[0.06] px-5 pt-5 lg:flex-row lg:items-start lg:gap-8 sm:px-7 ${
          compact ? 'pb-4' : 'pb-6 sm:pt-7'
        }`}
      >
        <div className="min-w-0 shrink-0 lg:max-w-[40%]">
          <div className="flex flex-wrap items-center gap-3">
            <h3
              className={`font-display font-bold uppercase leading-[0.98] tracking-tight text-white ${
                compact
                  ? 'text-2xl sm:text-3xl lg:text-4xl'
                  : 'text-3xl sm:text-4xl lg:text-5xl'
              }`}
            >
              {heading}
            </h3>
            {headerActions}
          </div>

          {hintText && (
            <p className="mt-2 max-w-sm text-[11px] leading-relaxed text-slate-400 sm:text-xs">
              {hintText}
            </p>
          )}
        </div>

        {/* 3-Column Motion+ Backstage Clickable Index Grid */}
        <div
          role="listbox"
          aria-label={heading}
          className={`grid w-full flex-1 grid-cols-1 gap-x-5 gap-y-0.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3 ${
            compact ? 'max-h-32' : 'max-h-48'
          }`}
        >
          {items.map((item, idx) => {
            const isActive = idx === clampedActive;
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={isActive}
                onPointerEnter={(event) => {
                  if (event.pointerType !== 'touch') {
                    onSelectIndex(idx);
                  }
                }}
                onClick={() => handleIndexClick(idx)}
                className="group flex min-w-0 items-baseline justify-between gap-2 border-t border-white/10 py-1.5 text-left text-[11px] uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F5C451]"
              >
                <span className="flex min-w-0 items-baseline gap-2">
                  <span
                    className={`font-display shrink-0 font-bold tabular-nums transition-colors ${
                      isActive
                        ? 'text-[#F5C451]'
                        : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                  >
                    {String(idx).padStart(2, '0')}
                  </span>
                  <span
                    className={`truncate transition-colors ${
                      isActive
                        ? 'font-semibold text-white'
                        : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  >
                    {item.title}
                  </span>
                </span>

                {item.subtitle && (
                  <span
                    className={`hidden max-w-[40%] shrink-0 truncate text-[10px] transition-colors sm:inline ${
                      isActive
                        ? 'text-sky-200/80'
                        : 'text-slate-500 group-hover:text-slate-400'
                    }`}
                  >
                    {item.subtitle}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Curved Concave Ring Stage (~65%) */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onWheel={handleStageWheel}
        className={`relative w-full cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing ${
          compact
            ? 'h-[260px] sm:h-[310px]'
            : 'h-[310px] sm:h-[360px]'
        }`}
      >
        {/* Left & right dark studio vignettes so edge cards fade cleanly */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-30 w-16 bg-gradient-to-r from-[#030612] via-[#030612]/40 to-transparent sm:w-28"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-30 w-16 bg-gradient-to-l from-[#030612] via-[#030612]/40 to-transparent sm:w-28"
        />

        {items.map((item, idx) => {
          const delta = computeCircularDelta(idx, displayFloat, total);
          const tx = computeRingCardTransform(delta, radiusPx, stepDeg);
          const isActive = idx === clampedActive;
          const isHidden = tx.opacity <= 0.01;

          return (
            <button
              key={item.id}
              type="button"
              aria-label={isActive ? `${expandLabel}: ${item.title}` : item.title}
              aria-pressed={isActive}
              tabIndex={isHidden ? -1 : 0}
              onClick={() => handleCardClick(idx)}
              style={{
                transform: `translate3d(${tx.x.toFixed(1)}px, ${tx.y.toFixed(1)}px, 0) rotate(${tx.rotateDeg.toFixed(2)}deg) scale(${tx.scale.toFixed(3)})`,
                opacity: tx.opacity,
                filter: `brightness(${tx.brightness.toFixed(2)})`,
                zIndex: tx.zIndex,
                pointerEvents: isHidden ? 'none' : 'auto',
              }}
              className={`group absolute bottom-5 left-1/2 overflow-hidden rounded-lg border bg-[#060B1D] transition-[border-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451] sm:bottom-6 ${cardSizeClass} ${
                isActive
                  ? 'border-[#F5C451]/75 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.95),0_0_32px_-8px_rgba(245,196,81,0.45)]'
                  : 'border-white/15 shadow-[0_20px_48px_-14px_rgba(0,0,0,0.9)] hover:border-sky-300/45'
              }`}
            >
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  draggable={false}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0E1E4A] to-[#040817] p-3 text-center text-sky-200/60">
                  <FolderOpen className="h-8 w-8 opacity-50" aria-hidden="true" />
                  <span className="font-display line-clamp-2 text-[11px] font-bold uppercase tracking-wider">
                    {item.title}
                  </span>
                </div>
              )}

              {/* Active card badge + bottom expand prompt */}
              {isActive && (
                <>
                  {item.badge && (
                    <span className="font-display absolute left-2 top-2 rounded-full bg-[#F5C451] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#040817] shadow-md">
                      {item.badge}
                    </span>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center bg-gradient-to-t from-[#030612]/95 via-[#030612]/60 to-transparent px-2 pb-2.5 pt-10">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C451]/55 bg-[#030612]/80 px-2.5 py-1 font-display text-[10px] font-bold text-[#F5C451] backdrop-blur-md">
                      <Maximize2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{expandLabel}</span>
                    </span>
                  </div>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
