'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';

export const LAMP_STORAGE_KEY = 'portfolio_lamp_lit';

export function resolveInitialLampState(storedValue: string | null): boolean {
  return storedValue === 'on';
}

export type HangingLampToggleProps = {
  locale?: Locale;
};

export function HangingLampToggle({ locale = DEFAULT_LOCALE }: HangingLampToggleProps) {
  const t = getPublicUiCopy(locale);
  const [isLit, setIsLit] = useState<boolean>(false);
  const [isPulling, setIsPulling] = useState<boolean>(false);
  const pullTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LAMP_STORAGE_KEY);
      if (resolveInitialLampState(saved)) {
        setIsLit(true);
      }
    } catch {
      // Ignore storage access errors (private browsing / restricted iframes)
    }
  }, []);

  useEffect(() => {
    return () => {
      if (pullTimerRef.current !== null) {
        window.clearTimeout(pullTimerRef.current);
      }
    };
  }, []);

  const handleToggle = () => {
    const next = !isLit;
    setIsLit(next);
    try {
      window.localStorage.setItem(LAMP_STORAGE_KEY, next ? 'on' : 'off');
    } catch {
      // Ignore storage access errors
    }

    setIsPulling(true);
    if (pullTimerRef.current !== null) {
      window.clearTimeout(pullTimerRef.current);
    }
    pullTimerRef.current = window.setTimeout(() => {
      setIsPulling(false);
      pullTimerRef.current = null;
    }, 340);
  };

  return (
    <>
      {/* Layer 1: Full-screen monochrome veil using backdrop-filter so sticky/fixed UI never breaks */}
      <div
        aria-hidden="true"
        data-lamp-veil={isLit ? 'off' : 'on'}
        style={{
          backdropFilter: 'grayscale(1) brightness(0.82) contrast(1.05)',
          WebkitBackdropFilter: 'grayscale(1) brightness(0.82) contrast(1.05)',
        }}
        className={`pointer-events-none fixed inset-0 z-[55] transition-opacity duration-700 ease-out ${
          isLit ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* Layer 2: Warm Edison incandescent light bloom radiating from the hanging bulb */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[56] overflow-hidden transition-opacity duration-700 ease-out ${
          isLit ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="absolute -right-24 -top-24 h-[620px] w-[620px] sm:h-[780px] sm:w-[780px]"
          style={{
            background:
              'radial-gradient(circle at 72% 24%, rgba(255, 224, 130, 0.24) 0%, rgba(245, 196, 81, 0.12) 28%, rgba(245, 158, 11, 0.04) 52%, transparent 74%)',
          }}
        />
      </div>

      {/* Layer 3: Hanging Vintage Edison Lightbulb fixture (stays vivid above the grayscale veil) */}
      <div className="pointer-events-none fixed right-3 top-0 z-[60] flex flex-col items-center sm:right-8 lg:right-12">
        {/* Ceiling canopy mount */}
        <div
          aria-hidden="true"
          className="h-2.5 w-9 rounded-b-lg border-x border-b border-white/15 bg-gradient-to-b from-[#1A1B20] to-[#0B0C10] shadow-md"
        />

        {/* Pendulum sway container */}
        <div className="lamp-sway flex flex-col items-center">
          {/* Braided pendant cord + spring pull translation */}
          <div
            className={`flex flex-col items-center transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
              isPulling ? 'translate-y-2.5' : 'translate-y-0'
            }`}
          >
            {/* Cord extends cleanly below the 64px sticky TopNav */}
            <div
              aria-hidden="true"
              className="h-16 w-[2.5px] bg-gradient-to-b from-[#18181B] via-[#3F3F46] to-[#27272A] shadow-[0_0_6px_rgba(0,0,0,0.65)] sm:h-[74px]"
            />

            <button
              type="button"
              onClick={handleToggle}
              aria-pressed={isLit}
              aria-label={isLit ? t.lamp.turnOffLabel : t.lamp.turnOnLabel}
              title={isLit ? t.lamp.turnOffLabel : t.lamp.turnOnLabel}
              className="group pointer-events-auto relative -mt-0.5 flex cursor-pointer flex-col items-center rounded-b-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451] focus-visible:ring-offset-2 focus-visible:ring-offset-[#040817]"
            >
              {/* Soft halo directly behind bulb glass when lit */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-5 h-24 w-24 rounded-full blur-2xl transition-opacity duration-700 ${
                  isLit ? 'bg-[#F5C451]/60 opacity-100' : 'bg-[#F5C451]/20 opacity-0 group-hover:opacity-70'
                }`}
              />

              {/* Vintage ST64 Edison Lightbulb SVG */}
              <svg
                viewBox="0 0 64 96"
                fill="none"
                aria-hidden="true"
                className={`relative h-[78px] w-[52px] transition-all duration-500 sm:h-[88px] sm:w-[58px] ${
                  isLit
                    ? 'drop-shadow-[0_0_18px_rgba(245,196,81,0.85)]'
                    : 'drop-shadow-[0_8px_18px_rgba(0,0,0,0.85)] group-hover:drop-shadow-[0_0_14px_rgba(245,196,81,0.45)]'
                }`}
              >
                <defs>
                  <linearGradient id="brassSocket" x1="18" y1="0" x2="46" y2="0" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#5E4621" />
                    <stop offset="35%" stopColor="#D4A94E" />
                    <stop offset="65%" stopColor="#F5D98B" />
                    <stop offset="100%" stopColor="#4E3818" />
                  </linearGradient>
                  <radialGradient id="edisonGlassOn" cx="50%" cy="56%" r="55%">
                    <stop offset="0%" stopColor="#FFFDF0" />
                    <stop offset="38%" stopColor="#FDE68A" stopOpacity="0.92" />
                    <stop offset="72%" stopColor="#F59E0B" stopOpacity="0.58" />
                    <stop offset="100%" stopColor="#B45309" stopOpacity="0.28" />
                  </radialGradient>
                  <radialGradient id="edisonGlassOff" cx="42%" cy="42%" r="60%">
                    <stop offset="0%" stopColor="#3F3F46" stopOpacity="0.58" />
                    <stop offset="55%" stopColor="#18181B" stopOpacity="0.72" />
                    <stop offset="100%" stopColor="#09090B" stopOpacity="0.88" />
                  </radialGradient>
                </defs>

                {/* Top cord grip & vintage brass socket */}
                <rect x="27" y="0" width="10" height="6" rx="2" fill="#18181B" stroke="#3F3F46" strokeWidth="1" />
                <path
                  d="M21 6H43L45 14H19L21 6Z"
                  fill="url(#brassSocket)"
                  stroke="#3B2B11"
                  strokeWidth="1"
                />
                <rect x="19" y="14" width="26" height="10" rx="2" fill="url(#brassSocket)" stroke="#3B2B11" strokeWidth="1" />
                <line x1="20" y1="17.5" x2="44" y2="17.5" stroke="#5E4621" strokeWidth="1.2" opacity="0.65" />
                <line x1="20" y1="21" x2="44" y2="21" stroke="#5E4621" strokeWidth="1.2" opacity="0.65" />
                <rect x="21" y="24" width="22" height="5" rx="1.5" fill="url(#brassSocket)" stroke="#3B2B11" strokeWidth="1" />

                {/* ST64 teardrop glass envelope */}
                <path
                  d="M22 29C22 36 10 47 10 61C10 74.5 19.5 85 32 85C44.5 85 54 74.5 54 61C54 47 42 36 42 29H22Z"
                  fill={isLit ? 'url(#edisonGlassOn)' : 'url(#edisonGlassOff)'}
                  stroke={isLit ? 'rgba(255,248,214,0.9)' : 'rgba(255,255,255,0.28)'}
                  strokeWidth="1.4"
                />

                {/* Glass bottom tip */}
                <path
                  d="M30 85L32 89L34 85"
                  fill={isLit ? '#FDE68A' : '#27272A'}
                  stroke={isLit ? 'rgba(255,248,214,0.85)' : 'rgba(255,255,255,0.22)'}
                  strokeWidth="1"
                  strokeLinejoin="round"
                />

                {/* Twin-post support wires */}
                <path
                  d="M27 29V49L24 64M37 29V49L40 64"
                  stroke={isLit ? '#92400E' : '#52525B'}
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />

                {/* Spiral tungsten filament */}
                <path
                  d="M24 64C25.5 54 27 54 28 63C29 53 31 53 32 63C33 53 35 53 36 63C37 54 38.5 54 40 64"
                  stroke={isLit ? '#FFFBEB' : '#71717A'}
                  strokeWidth={isLit ? '2.2' : '1.4'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Inner glowing core when ON */}
                {isLit && (
                  <ellipse cx="32" cy="59" rx="9" ry="7" fill="#FFFBEB" opacity="0.55" />
                )}

                {/* Glass specular highlight arc */}
                <path
                  d="M17.5 54C16.5 60 17.5 66.5 21 71.5"
                  stroke="white"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  opacity={isLit ? '0.68' : '0.28'}
                />
                <circle cx="19" cy="49" r="1.4" fill="white" opacity={isLit ? '0.72' : '0.32'} />
              </svg>

              {/* Floating prompt pill: pulsing when OFF, subtle hover tooltip when ON */}
              <span
                className={`mt-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-display text-[10px] font-bold tracking-wide shadow-lg backdrop-blur-md transition-all duration-300 ${
                  isLit
                    ? 'border-white/20 bg-black/65 text-zinc-200 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                    : 'lamp-hint-pulse border-[#F5C451]/60 bg-[#0B0C10]/90 text-[#F5C451] opacity-100 group-hover:border-[#F5C451] group-hover:bg-[#F5C451] group-hover:text-[#0B0C10]'
                }`}
              >
                {isLit ? t.lamp.hintOn : t.lamp.hintOff}
              </span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
