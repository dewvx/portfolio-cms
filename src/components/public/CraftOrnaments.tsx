import React, { type SVGProps } from 'react';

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
      {/* Wire handles */}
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
        d="M21 26L17 10C16.2 6.8 18.7 3.8 22 3.8"
        stroke="#FFFFFF"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.8"
      />
      {/* Clip body */}
      <path
        d="M11 26C11 23.8 12.8 22 15 22H41C43.2 22 45 23.8 45 26V44C45 45.7 43.7 47 42 47H14C12.3 47 11 45.7 11 44V26Z"
        fill={palette.body}
        stroke="#071A42"
        strokeWidth="2"
      />
      <rect x="13" y="25" width="30" height="5" rx="2.5" fill={palette.shine} opacity="0.7" />
      <rect x="10" y="42" width="36" height="6" rx="3" fill={palette.shade} stroke="#071A42" strokeWidth="1.8" />
      <circle cx="19" cy="34" r="2.2" fill="#071A42" opacity="0.22" />
      <circle cx="37" cy="34" r="2.2" fill="#071A42" opacity="0.22" />
    </svg>
  );
}

export function PushPin({ className = '' }: { className?: string }) {
  return (
    <svg
      width="44"
      height="46"
      viewBox="0 0 44 46"
      fill="none"
      aria-hidden="true"
      className={`drop-shadow-[2px_7px_5px_rgba(7,26,66,0.34)] ${className}`}
    >
      {/* Needle shadow */}
      <ellipse cx="24" cy="40" rx="8" ry="2.6" fill="#071A42" opacity="0.24" />
      {/* Pin needle */}
      <path d="M21 29L22.5 40L24 29H21Z" fill="#94A3B8" />
      {/* Wide collar base */}
      <ellipse cx="22.5" cy="26" rx="11.5" ry="5.5" fill="#0D348C" />
      <ellipse cx="22.5" cy="24.5" rx="11.5" ry="5.2" fill="#1557D6" />
      {/* Stem */}
      <path d="M16.5 14L15 24.5H30L28.5 14H16.5Z" fill="#0F52E8" />
      <path d="M18 14L16.8 24H21.2L21.6 14H18Z" fill="#60A5FA" opacity="0.55" />
      {/* Glossy head */}
      <ellipse cx="22.5" cy="11.5" rx="9.5" ry="6" fill="#1557D6" stroke="#071A42" strokeWidth="1.2" />
      <ellipse cx="22.5" cy="10.2" rx="7.6" ry="3.8" fill="#3B82F6" />
      <ellipse cx="19.5" cy="9" rx="3.2" ry="1.5" fill="#E0F2FE" opacity="0.88" />
    </svg>
  );
}

export function SelectionHandles() {
  const dots = [
    '-top-1.5 -left-1.5',
    '-top-1.5 left-1/2 -translate-x-1/2',
    '-top-1.5 -right-1.5',
    'top-1/2 -left-1.5 -translate-y-1/2',
    'top-1/2 -right-1.5 -translate-y-1/2',
    '-bottom-1.5 -left-1.5',
    '-bottom-1.5 left-1/2 -translate-x-1/2',
    '-bottom-1.5 -right-1.5',
  ];

  return (
    <>
      {dots.map((pos) => (
        <span
          key={pos}
          aria-hidden="true"
          className={`pointer-events-none absolute h-3 w-3 border-2 border-[#1557D6] bg-[#FFFDF9] ${pos}`}
        />
      ))}
    </>
  );
}

export function SparkleStar({ className = '', ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M16 1C17.2 9.4 22.6 14.8 31 16C22.6 17.2 17.2 22.6 16 31C14.8 22.6 9.4 17.2 1 16C9.4 14.8 14.8 9.4 16 1Z"
        fill="currentColor"
        stroke="#071A42"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MiniFolderOrnament({ className = '' }: { className?: string }) {
  return (
    <svg
      width="92"
      height="78"
      viewBox="0 0 92 78"
      fill="none"
      aria-hidden="true"
      className={`drop-shadow-[0_14px_18px_rgba(7,26,66,0.34)] ${className}`}
    >
      {/* Back flap */}
      <path
        d="M8 18C8 14.7 10.7 12 14 12H35C37.2 12 39.2 13.2 40.3 15.1L44 21H78C81.3 21 84 23.7 84 27V62C84 65.3 81.3 68 78 68H14C10.7 68 8 65.3 8 62V18Z"
        fill="#EAB308"
        stroke="#071A42"
        strokeWidth="2"
      />
      {/* Paper sheets peeking */}
      <rect
        x="16"
        y="7"
        width="54"
        height="40"
        rx="4"
        transform="rotate(-4 16 7)"
        fill="#FFFDF9"
        stroke="#071A42"
        strokeWidth="1.6"
      />
      <rect
        x="24"
        y="12"
        width="52"
        height="36"
        rx="4"
        transform="rotate(3 24 12)"
        fill="#DBEAFE"
        stroke="#071A42"
        strokeWidth="1.6"
      />
      {/* Front pocket */}
      <path
        d="M4 33C4 29.7 6.7 27 10 27H82C85.3 27 88 29.7 88 33L84 63C83.6 66.4 80.7 69 77.3 69H14.7C11.3 69 8.4 66.4 8 63L4 33Z"
        fill="#FFD23F"
        stroke="#071A42"
        strokeWidth="2"
      />
      <path d="M9 32H83" stroke="#FFFBEB" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

export function PencilOrnament({ className = '' }: { className?: string }) {
  return (
    <svg
      width="116"
      height="32"
      viewBox="0 0 116 32"
      fill="none"
      aria-hidden="true"
      className={`drop-shadow-[0_10px_14px_rgba(7,26,66,0.34)] ${className}`}
    >
      {/* Eraser */}
      <rect x="4" y="7" width="16" height="18" rx="4" fill="#FF4FA3" stroke="#071A42" strokeWidth="2" />
      {/* Ferrule */}
      <rect x="16" y="7" width="10" height="18" fill="#CBD5E1" stroke="#071A42" strokeWidth="2" />
      {/* Body */}
      <rect x="26" y="7" width="66" height="18" fill="#FFD23F" stroke="#071A42" strokeWidth="2" />
      <line x1="26" y1="13" x2="92" y2="13" stroke="#F59E0B" strokeWidth="1.5" />
      <line x1="26" y1="19" x2="92" y2="19" stroke="#FEF08A" strokeWidth="2" />
      {/* Wood tip */}
      <path d="M92 7L111 16L92 25V7Z" fill="#E8C99B" stroke="#071A42" strokeWidth="2" strokeLinejoin="round" />
      {/* Graphite */}
      <path d="M104 12.6L111 16L104 19.4V12.6Z" fill="#071A42" />
    </svg>
  );
}

export function SetSquareOrnament({ className = '' }: { className?: string }) {
  return (
    <svg
      width="118"
      height="118"
      viewBox="0 0 118 118"
      fill="none"
      aria-hidden="true"
      className={`drop-shadow-[0_12px_18px_rgba(7,26,66,0.3)] ${className}`}
    >
      <path
        d="M12 10L108 106H12V10Z"
        fill="#FFD23F"
        stroke="#071A42"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M28 48L70 90H28V48Z" fill="#1557D6" stroke="#071A42" strokeWidth="2" strokeLinejoin="round" />
      {[28, 40, 52, 64, 76, 88].map((pos) => (
        <line key={pos} x1="12" y1={pos} x2="21" y2={pos} stroke="#071A42" strokeWidth="2" />
      ))}
      {[30, 42, 54, 66, 78, 90].map((pos) => (
        <line key={pos} x1={pos} y1="106" x2={pos} y2="97" stroke="#071A42" strokeWidth="2" />
      ))}
    </svg>
  );
}

export function MiniClipboardOrnament({ className = '' }: { className?: string }) {
  return (
    <svg
      width="74"
      height="92"
      viewBox="0 0 74 92"
      fill="none"
      aria-hidden="true"
      className={`drop-shadow-[0_12px_18px_rgba(7,26,66,0.32)] ${className}`}
    >
      <rect x="6" y="14" width="62" height="72" rx="10" fill="#D8B486" stroke="#071A42" strokeWidth="2" />
      <rect x="13" y="21" width="48" height="58" rx="4" fill="#FFFDF9" stroke="#071A42" strokeWidth="1.6" />
      <rect x="24" y="8" width="26" height="14" rx="4" fill="#FF4FA3" stroke="#071A42" strokeWidth="2" />
      <circle cx="37" cy="14" r="2.2" fill="#FFFDF9" />
      <line x1="20" y1="36" x2="54" y2="36" stroke="#1557D6" strokeWidth="2.5" strokeLinecap="round" opacity="0.35" />
      <line x1="20" y1="47" x2="54" y2="47" stroke="#1557D6" strokeWidth="2.5" strokeLinecap="round" opacity="0.25" />
      <line x1="20" y1="58" x2="44" y2="58" stroke="#1557D6" strokeWidth="2.5" strokeLinecap="round" opacity="0.25" />
      <rect x="20" y="67" width="18" height="5" rx="2.5" fill="#FFD23F" />
    </svg>
  );
}

export function CursorArrowOrnament({ className = '' }: { className?: string }) {
  return (
    <svg
      width="44"
      height="46"
      viewBox="0 0 44 46"
      fill="none"
      aria-hidden="true"
      className={`drop-shadow-[0_10px_14px_rgba(7,26,66,0.36)] ${className}`}
    >
      <path
        d="M8 6L36 22L22.5 26L18 40L8 6Z"
        fill="#FFD23F"
        stroke="#071A42"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CurvedDoodleArrow({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 48" fill="none" aria-hidden="true" className={className}>
      <path
        d="M6 40C16 32 32 32 36 20C39 11 28 8 25 16C22 24 38 30 56 10"
        stroke="#1557D6"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M46 9L57 9.5L54 20"
        stroke="#1557D6"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
