'use client';

import React, { useEffect, useRef } from 'react';

export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const update = () => {
      const node = barRef.current;
      if (!node) return;
      const scrollTop = window.scrollY;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
      node.style.transform = `scaleX(${ratio})`;
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-[2px] bg-white/5"
    >
      <div
        ref={barRef}
        className="h-full origin-left bg-gradient-to-r from-[#F5C451] via-[#E89B4C] to-[#A855F7] shadow-[0_0_12px_rgba(245,196,81,0.65)]"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}
