import React, { type SVGProps } from 'react';

export function SparkleStar({ className = '', ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M16 1C17.2 9.4 22.6 14.8 31 16C22.6 17.2 17.2 22.6 16 31C14.8 22.6 9.4 17.2 1 16C9.4 14.8 14.8 9.4 16 1Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Radial Compass / Clock Tick Dial Ring from "Portfolio Graphic Design 2026" Sapphire cover
 */
export function CompassDialRing({ className = '' }: { className?: string }) {
  const ticks = Array.from({ length: 48 }, (_, index) => {
    const angle = (index * 360) / 48;
    const isMajor = index % 4 === 0;
    return { angle, isMajor };
  });

  return (
    <svg
      viewBox="0 0 400 400"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="200"
        cy="200"
        r="186"
        stroke="currentColor"
        strokeOpacity="0.12"
        strokeWidth="1"
        strokeDasharray="3 6"
      />
      <circle
        cx="200"
        cy="200"
        r="142"
        stroke="currentColor"
        strokeOpacity="0.08"
        strokeWidth="1"
      />
      {ticks.map(({ angle, isMajor }) => (
        <line
          key={angle}
          x1="200"
          y1={isMajor ? '18' : '24'}
          x2="200"
          y2={isMajor ? '40' : '35'}
          stroke="currentColor"
          strokeOpacity={isMajor ? '0.48' : '0.24'}
          strokeWidth={isMajor ? '1.8' : '1.1'}
          strokeLinecap="round"
          transform={`rotate(${angle} 200 200)`}
        />
      ))}
      <path
        d="M200 62C202.2 79 211 87.8 228 90C211 92.2 202.2 101 200 118C197.8 101 189 92.2 172 90C189 87.8 197.8 79 200 62Z"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="1.1"
      />
    </svg>
  );
}

/**
 * Giant Retro Y2K / Cutting-Mat Pixelated Mouse Cursor Arrow (from Arctic Monkeys & MAPEH refs)
 */
export function PixelCursorArrow({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 32"
      fill="none"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={`drop-shadow-[4px_6px_0px_rgba(4,8,23,0.85)] ${className}`}
    >
      {/* Black pixel outline */}
      <path
        d="M2 2H6V4H8V6H10V8H12V10H14V12H16V14H18V16H20V18H22V20H14V22H16V26H18V30H14V28H12V24H10V22H6V24H4V26H2V2Z"
        fill="#040817"
      />
      {/* Crisp white pixel interior */}
      <path
        d="M4 4H6V6H8V8H10V10H12V12H14V14H16V16H18V18H12V22H14V26H16V28H14V24H12V20H8V22H6V24H4V4Z"
        fill="#F8FAFC"
      />
    </svg>
  );
}

/**
 * @dxvvgraphics_ Cyber-Editorial Planet Ring + 4-Point Star Orbit Emblem (from WARRIOR / SERAPH)
 */
export function PlanetOrbitIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 32" fill="none" aria-hidden="true" className={className}>
      <ellipse
        cx="22"
        cy="16"
        rx="19"
        ry="6.5"
        transform="rotate(-20 22 16)"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M22 4C23 11 27 15 34 16C27 17 23 21 22 28C21 21 17 17 10 16C17 15 21 11 22 4Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * @dxvvgraphics_ Cyber-Editorial HUD Barcode Strip (from WARRIOR / SERAPH spec table)
 */
export function HudBarcode({ className = '' }: { className?: string }) {
  const bars = [
    { x: 0, w: 2 },
    { x: 4, w: 1 },
    { x: 7, w: 3 },
    { x: 12, w: 1 },
    { x: 15, w: 2 },
    { x: 19, w: 4 },
    { x: 25, w: 1 },
    { x: 28, w: 2 },
    { x: 32, w: 1 },
    { x: 35, w: 3 },
    { x: 40, w: 2 },
    { x: 44, w: 1 },
    { x: 47, w: 3 },
    { x: 52, w: 1 },
    { x: 55, w: 2 },
    { x: 59, w: 2 },
  ];

  return (
    <svg viewBox="0 0 62 16" fill="none" aria-hidden="true" className={className}>
      {bars.map((bar) => (
        <rect
          key={bar.x}
          x={bar.x}
          y="1"
          width={bar.w}
          height="14"
          fill="currentColor"
        />
      ))}
    </svg>
  );
}

/**
 * Poster Registration Crosshair (+ / ++) from WARRIOR / SERAPH corners
 */
export function CrosshairMark({
  double = false,
  className = '',
}: {
  double?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none inline-flex items-center gap-1.5 text-sky-200/45 ${className}`}
    >
      <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none">
        <path d="M6 1V11M1 6H11" stroke="currentColor" strokeWidth="1.2" />
      </svg>
      {double && (
        <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none">
          <path d="M6 1V11M1 6H11" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      )}
    </span>
  );
}

/**
 * 3D Pixel Sticker Badge (inspired by Prodi Bkpi floating 3D pixel quotes/arrows)
 */
export function PixelQuoteSticker({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 28"
      fill="none"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={`drop-shadow-[0_8px_14px_rgba(4,8,23,0.6)] ${className}`}
    >
      {/* 3D Gold Extrusion */}
      <path d="M4 6H16V18H10V24H4V6ZM20 6H32V18H26V24H20V6Z" fill="#B45309" />
      {/* Front Pixel Face */}
      <path d="M2 3H14V15H8V21H2V3ZM18 3H30V15H24V21H18V3Z" fill="#F5C451" />
      {/* Highlight */}
      <path d="M4 5H12V7H4V5ZM20 5H28V7H20V5Z" fill="#FEF9C3" />
    </svg>
  );
}

/**
 * Glossy 3D Cobalt-Blue Gallery Pushpin + String Loop (from Social Media DESIGNS 2026)
 */
export function GlossyBluePin({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 52"
      fill="none"
      aria-hidden="true"
      className={`drop-shadow-[0_8px_12px_rgba(2,6,23,0.75)] ${className}`}
    >
      {/* Hanging twin cord strings */}
      <path d="M17 17L16 42" stroke="#F5C451" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M23 17L24 42" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
      {/* Hole grommet on card */}
      <circle cx="20" cy="43" r="5" fill="#040817" stroke="#60A5FA" strokeWidth="2" />
      {/* Glossy 3D blue pin sphere */}
      <circle cx="20" cy="13" r="11" fill="url(#pinGrad)" stroke="#93C5FD" strokeWidth="1.2" />
      <ellipse cx="16.5" cy="9" rx="4.2" ry="2.4" transform="rotate(-22 16.5 9)" fill="#E0F2FE" opacity="0.85" />
      <defs>
        <radialGradient id="pinGrad" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(16 8) rotate(55) scale(18)">
          <stop stopColor="#60A5FA" />
          <stop offset="0.52" stopColor="#1D63FF" />
          <stop offset="1" stopColor="#0A277A" />
        </radialGradient>
      </defs>
    </svg>
  );
}

/**
 * Tactile ID Badge Lanyard Clasp & Slot (from Amru Muiz ID Badge Clipboard ref)
 */
export function LanyardClasp({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex flex-col items-center select-none ${className}`}
    >
      {/* Woven sapphire-gold lanyard strap */}
      <div className="h-7 w-5 rounded-t-sm border-x border-sky-300/35 bg-gradient-to-b from-[#1D63FF] to-[#0D329E] shadow-md" />
      {/* Metallic swivel clasp */}
      <div className="h-3.5 w-7 rounded-sm border border-white/40 bg-gradient-to-b from-slate-200 via-slate-400 to-slate-600 shadow" />
      <div className="-mt-0.5 h-3 w-2.5 rounded-b-full border border-white/40 bg-slate-300" />
    </div>
  );
}

/**
 * Metallic Bulldog Paper Clip (from Amru Muiz Experience Clipboard sheet)
 */
export function MetallicBulldogClip({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 56 44"
      fill="none"
      aria-hidden="true"
      className={`drop-shadow-[0_8px_12px_rgba(2,6,23,0.72)] ${className}`}
    >
      <circle cx="28" cy="11" r="8" stroke="#CBD5E1" strokeWidth="3.5" fill="#0A1738" />
      <circle cx="28" cy="11" r="3.2" fill="#040817" />
      <rect
        x="10"
        y="18"
        width="36"
        height="18"
        rx="4"
        fill="url(#bulldogGrad)"
        stroke="#E2E8F0"
        strokeOpacity="0.55"
        strokeWidth="1.2"
      />
      <rect x="13" y="21" width="30" height="3" rx="1.5" fill="#F8FAFC" opacity="0.55" />
      <defs>
        <linearGradient id="bulldogGrad" x1="28" y1="18" x2="28" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#94A3B8" />
          <stop offset="0.5" stopColor="#475569" />
          <stop offset="1" stopColor="#1E293B" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * Cutting-Mat Centimeter Ruler Strip (from MAPEH Cutting Mat Presentation ref)
 */
export function CuttingMatRuler({ className = '' }: { className?: string }) {
  const marks = Array.from({ length: 21 }, (_, idx) => idx);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex items-end justify-between overflow-hidden border-b border-sky-300/20 px-2 pb-1 pt-1 font-display text-[9px] font-semibold tracking-widest text-sky-300/45 select-none ${className}`}
    >
      {marks.map((num) => (
        <div key={num} className="flex flex-col items-center gap-0.5">
          <span className={num % 5 === 0 ? 'text-sky-200/70' : 'hidden sm:inline'}>
            {String(num).padStart(2, '0')}
          </span>
          <span
            className={`w-px bg-sky-300/35 ${num % 5 === 0 ? 'h-2.5 bg-[#F5C451]/60' : 'h-1.5'}`}
          />
        </div>
      ))}
    </div>
  );
}

/* Legacy ornaments preserved for full backward compatibility */
export function BinderClip({
  color = 'pink',
  className = '',
}: {
  color?: 'pink' | 'yellow' | 'blue';
  className?: string;
}) {
  const palette = {
    pink: { body: '#FF4FA3', shade: '#DB2777', shine: '#FF99C8' },
    yellow: { body: '#FFD23F', shade: '#D99A00', shine: '#FFF0A6' },
    blue: { body: '#0F52E8', shade: '#0D348C', shine: '#60A5FA' },
  }[color];

  return (
    <svg
      width="56"
      height="54"
      viewBox="0 0 56 54"
      fill="none"
      aria-hidden="true"
      className={`drop-shadow-[0_6px_8px_rgba(7,26,66,0.34)] ${className}`}
    >
      <path
        d="M21 26L17 10C16.2 6.8 18.7 3.8 22 3.8C25.2 3.8 27 6.5 27.6 9.5L28 24"
        stroke="#E2E8F0"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M35 26L39 10C39.8 6.8 37.3 3.8 34 3.8C30.8 3.8 29 6.5 28.4 9.5L28 24"
        stroke="#CBD5E1"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M11 26C11 23.8 12.8 22 15 22H41C43.2 22 45 23.8 45 26V44C45 45.7 43.7 47 42 47H14C12.3 47 11 45.7 11 44V26Z"
        fill={palette.body}
        stroke="#071A42"
        strokeWidth="2"
      />
      <rect x="13" y="25" width="30" height="5" rx="2.5" fill={palette.shine} opacity="0.7" />
      <rect x="10" y="42" width="36" height="6" rx="3" fill={palette.shade} stroke="#071A42" strokeWidth="1.8" />
    </svg>
  );
}

export function PushPin({ className = '' }: { className?: string }) {
  return <GlossyBluePin className={className} />;
}
