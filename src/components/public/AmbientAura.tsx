'use client';

import React, { useEffect, useRef } from 'react';

export function AmbientAura() {
  const glowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = glowRef.current;
    if (!node) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (prefersReduced || !finePointer) {
      return;
    }

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.3;
    let currentX = targetX;
    let currentY = targetY;
    let rafId = 0;

    const handleMove = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      node.style.transform = `translate3d(${currentX - 260}px, ${currentY - 260}px, 0)`;
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Slow-drifting cinematic Gold aura orb */}
      <div className="aura-orb-a absolute -left-40 -top-36 h-[520px] w-[520px] rounded-full bg-[#F5C451]/[0.11] blur-[130px]" />

      {/* Slow-drifting cinematic Violet aura orb */}
      <div className="aura-orb-b absolute -bottom-44 -right-40 h-[580px] w-[580px] rounded-full bg-[#A855F7]/[0.14] blur-[140px]" />

      {/* Smooth cursor-reactive radial spotlight (desktop fine-pointer only) */}
      <div
        ref={glowRef}
        className="hidden h-[520px] w-[520px] rounded-full opacity-80 blur-[90px] md:block"
        style={{
          background:
            'radial-gradient(circle, rgba(245,196,81,0.12) 0%, rgba(168,85,247,0.09) 42%, transparent 72%)',
        }}
      />

      {/* Film grain overlay */}
      <div className="film-grain absolute inset-0" />
    </div>
  );
}
