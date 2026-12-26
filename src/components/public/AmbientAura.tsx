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
      currentX += (targetX - currentX) * 0.085;
      currentY += (targetY - currentY) * 0.085;
      node.style.transform = `translate3d(${currentX - 280}px, ${currentY - 280}px, 0)`;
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
      {/* Electric Cobalt / Sapphire Studio Stage Bloom */}
      <div className="aura-orb-a absolute -left-36 -top-32 h-[600px] w-[600px] rounded-full bg-[#1D63FF]/[0.26] blur-[140px]" />

      {/* Deep Royal Blue + Violet Prism Orb */}
      <div className="aura-orb-b absolute -bottom-44 -right-36 h-[620px] w-[620px] rounded-full bg-[#2563EB]/[0.22] blur-[150px]" />

      {/* Warm Champagne Gold & Magenta Chromatic Accent Bloom */}
      <div className="aura-orb-b absolute right-[12%] top-[22%] h-[360px] w-[360px] rounded-full bg-[#A855F7]/[0.14] blur-[130px]" />
      <div className="aura-orb-a absolute bottom-[18%] left-[14%] h-[320px] w-[320px] rounded-full bg-[#F5C451]/[0.09] blur-[130px]" />

      {/* Iridescent Chromatic Prism Light Streaks (Portfolio 2026 Sapphire Cover DNA) */}
      <div
        className="prism-twinkle absolute right-10 top-20 hidden h-24 w-44 rotate-[-18deg] opacity-70 blur-xl sm:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(56,189,248,0) 0%, rgba(56,189,248,0.42) 28%, rgba(255,255,255,0.65) 50%, rgba(245,196,81,0.45) 72%, rgba(236,72,153,0) 100%)',
        }}
      />
      <div
        className="prism-twinkle absolute bottom-20 left-8 hidden h-20 w-40 rotate-[22deg] opacity-60 blur-xl sm:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(168,85,247,0) 0%, rgba(56,189,248,0.45) 32%, rgba(255,255,255,0.6) 52%, rgba(245,196,81,0.42) 74%, rgba(236,72,153,0) 100%)',
        }}
      />

      {/* Smooth cursor-reactive prismatic spotlight (desktop fine-pointer only) */}
      <div
        ref={glowRef}
        className="hidden h-[560px] w-[560px] rounded-full opacity-85 blur-[95px] md:block"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.16) 0%, rgba(37,99,235,0.14) 36%, rgba(245,196,81,0.08) 58%, transparent 74%)',
        }}
      />

      {/* Film grain overlay */}
      <div className="film-grain absolute inset-0" />
    </div>
  );
}
