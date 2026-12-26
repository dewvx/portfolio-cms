import React from 'react';
import { ArrowUpRight, Video } from 'lucide-react';
import { parseVideoEmbedUrl } from '@/server/lib/video-embed';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';

export type ProjectVideoEmbedProps = {
  videoUrl: string | null | undefined;
  projectTitle: string;
  locale?: Locale;
};

export function ProjectVideoEmbed({
  videoUrl,
  projectTitle,
  locale = DEFAULT_LOCALE,
}: ProjectVideoEmbedProps) {
  const t = getPublicUiCopy(locale);
  const embed = parseVideoEmbedUrl(videoUrl);
  if (!embed) {
    return null;
  }

  const isVertical = embed.aspect === '9:16';

  return (
    <section
      aria-label={t.projectDetail.videoHeading}
      className="mt-10 rounded-2xl border-2 border-[#071A42] bg-[#FFFDF9] p-5 sticker-shadow sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#071A42] bg-[#FFD23F] text-[#071A42]">
            <Video className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="font-display text-lg font-bold text-[#071A42] sm:text-xl">
            {t.projectDetail.videoHeading}
          </h2>
          <span className="rounded-full border border-[#071A42]/25 bg-[#DBEAFE] px-2.5 py-0.5 text-xs font-bold text-[#0D348C]">
            {embed.platformLabel}
          </span>
        </div>

        <a
          href={embed.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-[#071A42]/25 bg-[#F6F8FC] px-3 py-1.5 text-xs font-semibold text-[#0D348C] transition-colors hover:bg-[#DBEAFE]"
        >
          <span>{t.projectDetail.videoOpenOriginal}</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      <div
        className={
          isVertical
            ? 'mx-auto aspect-[9/16] w-full max-w-[360px] overflow-hidden rounded-xl border-2 border-[#071A42] bg-[#071A42]'
            : 'aspect-video w-full overflow-hidden rounded-xl border-2 border-[#071A42] bg-[#071A42]'
        }
      >
        <iframe
          src={embed.embedUrl}
          title={`${projectTitle} (${embed.platformLabel})`}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
          className="h-full w-full border-0"
        />
      </div>
    </section>
  );
}
