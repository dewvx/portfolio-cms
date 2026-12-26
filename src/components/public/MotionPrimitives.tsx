'use client';

import React, {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Sparkles } from 'lucide-react';

export type SpringStepResult = {
  position: number;
  velocity: number;
  settled: boolean;
};

/**
 * Pure 1D damped spring step (Animate UI-style swift spring physics).
 * Auto-settles within epsilon so rAF loops terminate cleanly at zero idle CPU.
 */
export function stepSpring1D(
  position: number,
  velocity: number,
  target: number,
  stiffness = 0.17,
  damping = 0.76,
): SpringStepResult {
  const force = (target - position) * stiffness;
  const nextVelocity = (velocity + force) * damping;
  const nextPosition = position + nextVelocity;

  if (Math.abs(target - nextPosition) < 0.05 && Math.abs(nextVelocity) < 0.05) {
    return { position: target, velocity: 0, settled: true };
  }

  return { position: nextPosition, velocity: nextVelocity, settled: false };
}

export type KineticHeadlineProps = {
  text: string;
  className?: string;
  staggerMs?: number;
};

/**
 * SSR-intact Kinetic Blur-Split Headline (inspired by animate-ui.com Splitting/Blur text).
 * Renders unbroken text on SSR for SEO & renderToStaticMarkup tests, then animates word-by-word on client.
 */
export function KineticHeadline({
  text,
  className = '',
  staggerMs = 55,
}: KineticHeadlineProps) {
  const trimmed = text.trim();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!trimmed) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    setReady(true);
  }, [trimmed]);

  if (!trimmed) {
    return null;
  }

  if (!ready) {
    return <span className={className}>{trimmed}</span>;
  }

  const words = trimmed.split(/\s+/);

  return (
    <span aria-label={trimmed} className="inline">
      {words.map((word, idx) => (
        <React.Fragment key={`${word}-${idx}`}>
          <span
            aria-hidden="true"
            style={{ animationDelay: `${Math.min(idx * staggerMs, 440)}ms` }}
            className={`kinetic-word-in inline-block ${className}`}
          >
            {word}
          </span>
          {idx < words.length - 1 ? ' ' : ''}
        </React.Fragment>
      ))}
    </span>
  );
}

export type AnimatedCountProps = {
  value: number;
  padTo?: number;
  durationMs?: number;
  className?: string;
};

/**
 * Smooth easeOutExpo number counter (inspired by animate-ui.com CountingNumber).
 * Deterministic on SSR and smoothly interpolates whenever `value` changes on client.
 */
export function AnimatedCount({
  value,
  padTo = 0,
  durationMs = 540,
  className = '',
}: AnimatedCountProps) {
  const safeTarget = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  const [displayValue, setDisplayValue] = useState<number>(safeTarget);
  const currentRef = useRef<number>(safeTarget);
  const hasMountedRef = useRef<boolean>(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      currentRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }

    const from = hasMountedRef.current ? currentRef.current : 0;
    hasMountedRef.current = true;

    if (from === safeTarget) {
      setDisplayValue(safeTarget);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / Math.max(120, durationMs));
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const next = Math.round(from + (safeTarget - from) * eased);
      currentRef.current = next;
      setDisplayValue(next);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [safeTarget, durationMs]);

  const formatted =
    padTo > 0 ? String(displayValue).padStart(padTo, '0') : String(displayValue);

  return <span className={className}>{formatted}</span>;
}

export type CursorFollowZoneProps = {
  label: string;
  children: ReactNode;
  className?: string;
};

/**
 * Spring-lagged floating cursor label capsule (inspired by animate-ui.com CursorFollow).
 * Child elements can override the displayed pill text dynamically via `data-cursor-label="..."`.
 */
export function CursorFollowZone({
  label,
  children,
  className = '',
}: CursorFollowZoneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [activeLabel, setActiveLabel] = useState(label);

  const physicsRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    tx: 0,
    ty: 0,
    rafId: 0,
    initialized: false,
  });

  useEffect(() => {
    setActiveLabel(label);
  }, [label]);

  useEffect(() => {
    return () => {
      if (physicsRef.current.rafId) {
        window.cancelAnimationFrame(physicsRef.current.rafId);
      }
    };
  }, []);

  const startLoop = useCallback(() => {
    const state = physicsRef.current;
    if (state.rafId) return;

    const tick = () => {
      const stepX = stepSpring1D(state.x, state.vx, state.tx, 0.2, 0.75);
      const stepY = stepSpring1D(state.y, state.vy, state.ty, 0.2, 0.75);
      state.x = stepX.position;
      state.vx = stepX.velocity;
      state.y = stepY.position;
      state.vy = stepY.velocity;

      if (pillRef.current) {
        pillRef.current.style.transform = `translate3d(${state.x.toFixed(1)}px, ${state.y.toFixed(1)}px, 0)`;
      }

      if (!stepX.settled || !stepY.settled) {
        state.rafId = window.requestAnimationFrame(tick);
      } else {
        state.rafId = 0;
      }
    };

    state.rafId = window.requestAnimationFrame(tick);
  }, []);

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return;
    const container = containerRef.current;
    if (!container) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const rect = container.getBoundingClientRect();
    const nextTx = event.clientX - rect.left + 16;
    const nextTy = event.clientY - rect.top + 18;

    const state = physicsRef.current;
    state.tx = nextTx;
    state.ty = nextTy;

    if (!state.initialized) {
      state.x = nextTx;
      state.y = nextTy;
      state.initialized = true;
      if (pillRef.current) {
        pillRef.current.style.transform = `translate3d(${nextTx.toFixed(1)}px, ${nextTy.toFixed(1)}px, 0)`;
      }
    }

    const targetEl = event.target instanceof HTMLElement ? event.target : null;
    const custom = targetEl
      ?.closest('[data-cursor-label]')
      ?.getAttribute('data-cursor-label');
    const resolvedLabel = custom?.trim() || label;
    if (resolvedLabel !== activeLabel) {
      setActiveLabel(resolvedLabel);
    }

    if (!visible) {
      setVisible(true);
    }
    startLoop();
  };

  const handlePointerLeave = () => {
    setVisible(false);
    physicsRef.current.initialized = false;
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative ${className}`}
    >
      {children}

      <div
        ref={pillRef}
        aria-hidden="true"
        className={`pointer-events-none absolute left-0 top-0 z-40 hidden items-center gap-1.5 rounded-full border border-[#F5C451]/75 bg-[#040A1F]/92 px-3 py-1 font-display text-[11px] font-bold tracking-wide text-[#F5C451] shadow-[0_12px_28px_-6px_rgba(2,6,23,0.9),0_0_20px_-4px_rgba(245,196,81,0.5)] backdrop-blur-md transition-opacity duration-200 md:inline-flex ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <Sparkles className="h-3 w-3 shrink-0 text-sky-300" />
        <span>{activeLabel}</span>
      </div>
    </div>
  );
}

export type GlidingHighlightBox = {
  left: number;
  top: number;
  width: number;
  height: number;
  visible: boolean;
};

/**
 * Measures active/hovered child `[data-highlight-id="<id>"]` inside a relative container
 * to drive an Animate UI–style gliding pill indicator.
 */
export function useGlidingHighlight(targetId: string | null) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<GlidingHighlightBox>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    visible: false,
  });

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container || !targetId) {
      setBox((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    const escaped =
      typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(targetId)
        : targetId.replace(/"/g, '\\"');
    const target = container.querySelector<HTMLElement>(
      `[data-highlight-id="${escaped}"]`,
    );

    if (!target) {
      setBox((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    setBox({
      left: target.offsetLeft,
      top: target.offsetTop,
      width: target.offsetWidth,
      height: target.offsetHeight,
      visible: true,
    });
  }, [targetId]);

  useEffect(() => {
    measure();
    if (typeof ResizeObserver === 'undefined' || !containerRef.current) {
      return;
    }
    const ro = new ResizeObserver(() => measure());
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [measure]);

  return { containerRef, box };
}
