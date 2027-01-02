'use client';

import React, {
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ShowcaseSlide } from '@prisma/client';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import type { ProjectDTO } from '@/server/services/project.service';
import {
  resolveOrbisItems,
  SHOWCASE_LAYOUTS,
  type OrbisSlideItem,
  type ShowcaseLayout,
} from '@/server/lib/showcase-layout';
import { PlanetOrbitIcon } from './CraftOrnaments';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';
import { safeUrlTransform } from './MarkdownContent';
import { trapFocusOnTab } from './ProjectGalleryLightbox';

export { resolveOrbisItems, type OrbisSlideItem };

export type OrbisCardPose = {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotateXDeg: number;
  rotateYDeg: number;
  opacity: number;
  brightness: number;
  zIndex: number;
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function rotatePoint(
  x: number,
  y: number,
  z: number,
  rotXRad: number,
  rotYRad: number,
): { x: number; y: number; z: number } {
  const cosY = Math.cos(rotYRad);
  const sinY = Math.sin(rotYRad);
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;

  const cosX = Math.cos(rotXRad);
  const sinX = Math.sin(rotXRad);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

/**
 * Pure 3D spatial layout math matching Orbis Pro's interactive modes:
 * - `sphere`: Fibonacci lattice globe rotated in 3D space
 * - `dome`: Curved panoramic amphitheater wall
 * - `helix`: Cylindrical spiral ribbon wrapping vertically
 * - `tunnel`: Concentric rings receding along the Z axis
 */
export function computeOrbisCardPose(
  index: number,
  total: number,
  mode: ShowcaseLayout,
  rotXRad: number,
  rotYRad: number,
  stageWidth: number,
  stageHeight: number,
): OrbisCardPose {
  if (total <= 0) {
    return {
      x: 0,
      y: 0,
      z: 0,
      scale: 1,
      rotateXDeg: 0,
      rotateYDeg: 0,
      opacity: 0,
      brightness: 1,
      zIndex: 1,
    };
  }

  const baseRadius = Math.min(stageWidth * 0.34, stageHeight * 0.44, 300);
  const fov = Math.max(760, baseRadius * 3.4);

  if (mode === 'sphere') {
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const t = total === 1 ? 0 : 1 - (index / (total - 1)) * 2;
    const yNorm = clamp(t * 0.88, -0.92, 0.92);
    const ringRadius = Math.sqrt(Math.max(0.01, 1 - yNorm * yNorm));
    const theta = goldenAngle * index;

    const rawX = Math.cos(theta) * ringRadius * baseRadius;
    const rawY = yNorm * baseRadius * 0.84;
    const rawZ = Math.sin(theta) * ringRadius * baseRadius;

    const p = rotatePoint(rawX, rawY, rawZ, rotXRad, rotYRad);
    const persp = fov / Math.max(180, fov - p.z);
    const depthNorm = clamp((p.z + baseRadius) / (2 * baseRadius), 0, 1);

    const rotateYDeg = clamp((Math.atan2(p.x, Math.max(120, baseRadius)) * 180) / Math.PI * 0.55, -36, 36);
    const rotateXDeg = clamp((-Math.atan2(p.y, Math.max(120, baseRadius)) * 180) / Math.PI * 0.45, -24, 24);

    return {
      x: p.x * persp,
      y: p.y * persp,
      z: p.z,
      scale: clamp(0.46 + depthNorm * 0.64, 0.36, 1.15),
      rotateXDeg,
      rotateYDeg,
      opacity: clamp(0.24 + depthNorm * 0.78, 0.18, 1),
      brightness: clamp(0.48 + depthNorm * 0.62, 0.42, 1.08),
      zIndex: Math.round(10 + depthNorm * 90),
    };
  }

  if (mode === 'dome') {
    const cols = Math.max(3, Math.ceil(Math.sqrt(total * 2.1)));
    const rows = Math.max(1, Math.ceil(total / cols));
    const col = index % cols;
    const row = Math.floor(index / cols);

    const colSpread = cols === 1 ? 0 : col / (cols - 1) - 0.5;
    const rowSpread = rows === 1 ? 0 : row / (rows - 1) - 0.5;

    const yaw = colSpread * Math.PI * 0.92 + rotYRad * 0.45;
    const pitch = rowSpread * Math.PI * 0.36 + rotXRad * 0.35;

    const domeRadius = baseRadius * 1.48;
    const rawX = Math.sin(yaw) * Math.cos(pitch) * domeRadius * 0.96;
    const rawY = Math.sin(pitch) * domeRadius * 0.88;
    const rawZ = Math.cos(yaw) * Math.cos(pitch) * domeRadius - domeRadius * 0.58;

    const persp = fov / Math.max(220, fov - rawZ);
    const depthNorm = clamp((rawZ + domeRadius * 0.9) / (domeRadius * 1.5), 0, 1);

    return {
      x: rawX * persp,
      y: rawY * persp,
      z: rawZ,
      scale: clamp(0.56 + depthNorm * 0.5, 0.45, 1.08),
      rotateXDeg: clamp((pitch * 180) / Math.PI * -0.55, -28, 28),
      rotateYDeg: clamp((yaw * 180) / Math.PI * -0.55, -42, 42),
      opacity: clamp(0.28 + depthNorm * 0.74, 0.2, 1),
      brightness: clamp(0.52 + depthNorm * 0.58, 0.45, 1.08),
      zIndex: Math.round(10 + depthNorm * 90),
    };
  }

  if (mode === 'helix') {
    const turns = Math.max(1.2, total / 7);
    const fraction = total === 1 ? 0.5 : index / Math.max(1, total - 1);
    const angle = fraction * Math.PI * 2 * turns + rotYRad;
    const helixRadius = baseRadius * 1.15;
    const verticalSpan = Math.min(stageHeight * 0.62, 340);
    const rawY = (fraction - 0.5) * verticalSpan + Math.sin(rotXRad) * 90;

    const rawX = Math.sin(angle) * helixRadius;
    const rawZ = Math.cos(angle) * helixRadius;
    const persp = fov / Math.max(200, fov - rawZ);
    const depthNorm = clamp((rawZ + helixRadius) / (2 * helixRadius), 0, 1);

    return {
      x: rawX * persp,
      y: rawY * persp,
      z: rawZ,
      scale: clamp(0.48 + depthNorm * 0.62, 0.4, 1.12),
      rotateXDeg: clamp(rotXRad * -18, -16, 16),
      rotateYDeg: clamp(Math.sin(angle) * -28, -32, 32),
      opacity: clamp(0.22 + depthNorm * 0.8, 0.16, 1),
      brightness: clamp(0.45 + depthNorm * 0.65, 0.4, 1.08),
      zIndex: Math.round(10 + depthNorm * 90),
    };
  }

  // tunnel mode: concentric rings flowing continuously along Z-axis
  const ringCount = Math.min(total, 6);
  const ringIndex = index % ringCount;
  const ringAngle =
    (ringIndex / ringCount) * Math.PI * 2 +
    Math.floor(index / ringCount) * 0.65 +
    rotYRad * 0.35;
  const depthFlow = (((index / Math.max(1, total)) + rotYRad * 0.18 + rotXRad * 0.1) % 1 + 1) % 1;

  const minZ = -baseRadius * 2.2;
  const maxZ = baseRadius * 0.72;
  const rawZ = minZ + depthFlow * (maxZ - minZ);
  const tunnelRadius = baseRadius * (0.48 + depthFlow * 0.78);
  const rawX = Math.cos(ringAngle) * tunnelRadius * 1.18;
  const rawY = Math.sin(ringAngle) * tunnelRadius * 0.82;
  const persp = fov / Math.max(180, fov - rawZ);

  const edgeFade = depthFlow < 0.1 ? depthFlow / 0.1 : depthFlow > 0.92 ? (1 - depthFlow) / 0.08 : 1;

  return {
    x: rawX * persp,
    y: rawY * persp,
    z: rawZ,
    scale: clamp(0.32 + depthFlow * 0.86, 0.28, 1.18),
    rotateXDeg: clamp(-Math.sin(ringAngle) * 14, -18, 18),
    rotateYDeg: clamp(Math.cos(ringAngle) * 14, -18, 18),
    opacity: clamp(depthFlow * 0.98 * edgeFade, 0.08, 1),
    brightness: clamp(0.38 + depthFlow * 0.72, 0.35, 1.1),
    zIndex: Math.round(10 + depthFlow * 90),
  };
}

export type OrbisShowcaseSectionProps = {
  slides: ShowcaseSlide[];
  projects: ProjectDTO[];
  defaultLayout?: ShowcaseLayout;
  useProjectsFallback?: boolean;
  locale?: Locale;
};

export function OrbisShowcaseSection({
  slides,
  projects,
  defaultLayout = 'sphere',
  useProjectsFallback = true,
  locale = DEFAULT_LOCALE,
}: OrbisShowcaseSectionProps) {
  const t = getPublicUiCopy(locale);
  const items = useMemo(
    () => resolveOrbisItems(slides, projects, useProjectsFallback),
    [slides, projects, useProjectsFallback],
  );

  const [layout, setLayout] = useState<ShowcaseLayout>(defaultLayout);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(true);
  const [isHoverPaused, setIsHoverPaused] = useState<boolean>(false);
  const [rotation, setRotation] = useState<{ rx: number; ry: number }>({
    rx: -0.14,
    ry: 0.25,
  });
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 1120,
    height: 540,
  });
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const motionRef = useRef({
    rx: -0.14,
    ry: 0.25,
    vx: 0,
    vy: 0,
    dragging: false,
    pointerId: null as number | null,
    lastX: 0,
    lastY: 0,
    moved: false,
    suppressClick: false,
  });

  useEffect(() => {
    setLayout(defaultLayout);
  }, [defaultLayout]);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setIsAutoPlaying(false);
    }
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        setStageSize({ width: el.clientWidth, height: el.clientHeight });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (items.length === 0) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const m = motionRef.current;
      let changed = false;

      if (!m.dragging) {
        if (Math.abs(m.vx) > 0.0005 || Math.abs(m.vy) > 0.0005) {
          m.ry += m.vy;
          m.rx = clamp(m.rx + m.vx, -0.78, 0.78);
          m.vx *= 0.92;
          m.vy *= 0.92;
          changed = true;
        } else if (isAutoPlaying && !isHoverPaused && selectedIndex === null) {
          m.ry += dt * (layout === 'tunnel' ? 0.34 : 0.22);
          changed = true;
        }
      }

      if (changed) {
        setRotation({ rx: m.rx, ry: m.ry });
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isAutoPlaying, isHoverPaused, layout, selectedIndex, items.length]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setSelectedIndex(null);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setSelectedIndex((prev) => (prev === null ? null : (prev + 1) % items.length));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setSelectedIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length,
        );
      } else if (event.key === 'Tab' && modalRef.current) {
        const dialog = modalRef.current;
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

    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [selectedIndex, items.length]);

  if (items.length === 0) {
    return null;
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    motionRef.current.dragging = true;
    motionRef.current.pointerId = event.pointerId;
    motionRef.current.lastX = event.clientX;
    motionRef.current.lastY = event.clientY;
    motionRef.current.vx = 0;
    motionRef.current.vy = 0;
    motionRef.current.moved = false;
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const m = motionRef.current;
    if (!m.dragging || m.pointerId !== event.pointerId) return;
    const dx = event.clientX - m.lastX;
    const dy = event.clientY - m.lastY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      m.moved = true;
    }
    m.lastX = event.clientX;
    m.lastY = event.clientY;

    const dRy = dx * 0.0052;
    const dRx = dy * -0.0038;
    m.ry += dRy;
    m.rx = clamp(m.rx + dRx, -0.78, 0.78);
    m.vy = dRy * 0.65;
    m.vx = dRx * 0.65;
    setRotation({ rx: m.rx, ry: m.ry });
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const m = motionRef.current;
    if (!m.dragging || m.pointerId !== event.pointerId) return;
    m.dragging = false;
    m.pointerId = null;
    if (m.moved) {
      m.suppressClick = true;
      window.setTimeout(() => {
        motionRef.current.suppressClick = false;
      }, 60);
    }
  };

  const handleStageKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      motionRef.current.ry -= 0.28;
      setRotation({ rx: motionRef.current.rx, ry: motionRef.current.ry });
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      motionRef.current.ry += 0.28;
      setRotation({ rx: motionRef.current.rx, ry: motionRef.current.ry });
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      motionRef.current.rx = clamp(motionRef.current.rx + 0.14, -0.78, 0.78);
      setRotation({ rx: motionRef.current.rx, ry: motionRef.current.ry });
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      motionRef.current.rx = clamp(motionRef.current.rx - 0.14, -0.78, 0.78);
      setRotation({ rx: motionRef.current.rx, ry: motionRef.current.ry });
    }
  };

  const handleResetView = () => {
    motionRef.current.rx = -0.14;
    motionRef.current.ry = 0.25;
    motionRef.current.vx = 0;
    motionRef.current.vy = 0;
    setRotation({ rx: -0.14, ry: 0.25 });
  };

  const activeSlide = selectedIndex !== null ? items[selectedIndex] ?? null : null;
  const safeActiveLink = activeSlide?.linkUrl ? safeUrlTransform(activeSlide.linkUrl) : '';
  const isExternalLink = safeActiveLink.startsWith('http://') || safeActiveLink.startsWith('https://');
  const isNarrow = stageSize.width < 640;

  return (
    <section
      id="showcase"
      className="relative overflow-x-clip border-t border-white/[0.08] bg-[#06070B] px-4 py-16 text-[#F5F3EE] sm:px-6 sm:py-24"
    >
      {/* Subtle Studio Volumetric Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 62% 52% at 50% 48%, rgba(59,130,246,0.16) 0%, rgba(168,85,247,0.08) 42%, transparent 74%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Header & Spatial Mode Switcher */}
        <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-display mb-2.5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-200">
              <PlanetOrbitIcon className="h-4 w-5 text-[#F5C451]" />
              <span>{t.showcase.badge}</span>
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
              <span className="font-display">{t.showcase.headingPrefix} </span>
              <span className="font-editorial text-gold-gradient pr-1.5 text-4xl font-normal italic sm:text-6xl">
                {t.showcase.headingAccent}
              </span>
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
              {t.showcase.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Orbis 3D layout mode"
              className="inline-flex items-center rounded-full border border-white/12 bg-[#0F1117]/90 p-1 backdrop-blur-md"
            >
              {SHOWCASE_LAYOUTS.map((mode) => {
                const isActive = layout === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setLayout(mode)}
                    className={`tap-spring rounded-full px-3.5 py-1.5 font-display text-xs font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      isActive
                        ? 'bg-white text-[#0A0B0F] shadow-sm'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {t.showcase.modes[mode]}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-pressed={isAutoPlaying}
              onClick={() => setIsAutoPlaying((prev) => !prev)}
              className="tap-spring inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0F1117]/90 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:border-white/35 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isAutoPlaying ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              )}
              <span>{isAutoPlaying ? t.showcase.pauseLabel : t.showcase.playLabel}</span>
            </button>

            <button
              type="button"
              onClick={handleResetView}
              aria-label={t.showcase.resetView}
              title={t.showcase.resetView}
              className="tap-spring inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#0F1117]/90 text-zinc-300 transition-colors hover:border-white/35 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Full-width 3D Interactive Canvas Stage */}
        <div
          ref={stageRef}
          tabIndex={0}
          role="region"
          aria-label="Orbis 3D Showcase Stage"
          onKeyDown={handleStageKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerEnter={() => setIsHoverPaused(true)}
          onPointerLeave={() => setIsHoverPaused(false)}
          style={{ perspective: '1200px' }}
          className="relative h-[420px] w-full cursor-grab touch-none select-none overflow-hidden rounded-[28px] border border-white/10 bg-[#0A0B10]/90 shadow-[0_32px_90px_-28px_rgba(0,0,0,0.95)] outline-none focus-visible:ring-2 focus-visible:ring-white/60 active:cursor-grabbing sm:h-[520px] lg:h-[560px]"
        >
          {/* Subtle Center Halo */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.06) 0%, transparent 56%)',
            }}
          />

          <div
            style={{ transformStyle: 'preserve-3d' }}
            className="absolute inset-0 flex items-center justify-center"
          >
            {items.map((item, idx) => {
              const pose = computeOrbisCardPose(
                idx,
                items.length,
                layout,
                rotation.rx,
                rotation.ry,
                stageSize.width,
                stageSize.height,
              );

              const widthClass = isNarrow ? 'h-24 w-32' : 'h-32 w-44 sm:h-36 sm:w-52';

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.title}
                  onClick={() => {
                    if (motionRef.current.suppressClick) return;
                    setSelectedIndex(idx);
                  }}
                  style={{
                    transform: `translate3d(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px, 0) scale(${pose.scale.toFixed(3)}) rotateX(${pose.rotateXDeg.toFixed(1)}deg) rotateY(${pose.rotateYDeg.toFixed(1)}deg)`,
                    opacity: pose.opacity,
                    filter: `brightness(${pose.brightness.toFixed(2)})`,
                    zIndex: pose.zIndex,
                  }}
                  className={`group absolute overflow-hidden rounded-2xl border border-white/20 bg-[#11131A] shadow-[0_22px_50px_-14px_rgba(0,0,0,0.92)] transition-[border-color,box-shadow] duration-200 hover:border-white/80 hover:shadow-[0_24px_60px_-10px_rgba(56,189,248,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451] ${widthClass}`}
                >
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    draggable={false}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-2.5 text-left opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                    <p className="truncate font-display text-xs font-bold text-white">
                      {item.title}
                    </p>
                    {item.subtitle && (
                      <p className="truncate text-[10px] text-zinc-300">{item.subtitle}</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom HUD Strip */}
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-[120] flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/55 px-3 py-1 backdrop-blur-md">
              <Orbit className="h-3.5 w-3.5 text-[#F5C451]" aria-hidden="true" />
              <span>{t.showcase.dragHint}</span>
            </span>
            <span className="rounded-full border border-white/10 bg-black/55 px-3 py-1 font-display font-semibold text-zinc-200 backdrop-blur-md">
              {items.length} {t.showcase.itemsUnit}
            </span>
          </div>
        </div>
      </div>

      {/* Focus-trapped Fullscreen Lightbox Modal */}
      {activeSlide && selectedIndex !== null && (
        <div
          ref={modalRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={activeSlide.title}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedIndex(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-xl sm:p-6"
        >
          <div className="relative flex w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0C0E14] shadow-2xl">
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => setSelectedIndex(null)}
              aria-label={t.showcase.closeModal}
              className="absolute right-4 top-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md transition hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="relative flex aspect-[16/10] max-h-[64vh] w-full items-center justify-center bg-[#06070B]">
              <img
                src={activeSlide.imageUrl}
                alt={activeSlide.title}
                className="h-full w-full object-contain"
              />

              {items.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label={t.showcase.prevSlide}
                    onClick={() =>
                      setSelectedIndex((selectedIndex - 1 + items.length) % items.length)
                    }
                    className="absolute left-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md transition hover:bg-white hover:text-black"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={t.showcase.nextSlide}
                    onClick={() => setSelectedIndex((selectedIndex + 1) % items.length)}
                    className="absolute right-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md transition hover:bg-white hover:text-black"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <p className="font-display text-xs font-semibold uppercase tracking-widest text-zinc-400">
                  {String(selectedIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
                </p>
                <h3 className="font-display truncate text-lg font-bold text-white sm:text-xl">
                  {activeSlide.title}
                </h3>
                {activeSlide.subtitle && (
                  <p className="mt-0.5 text-sm text-zinc-400">{activeSlide.subtitle}</p>
                )}
              </div>

              {safeActiveLink && (
                <a
                  href={safeActiveLink}
                  target={isExternalLink ? '_blank' : undefined}
                  rel={isExternalLink ? 'noopener noreferrer' : undefined}
                  className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#0A0B0F] transition hover:bg-[#F5C451]"
                >
                  <span>{t.showcase.openLink}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
