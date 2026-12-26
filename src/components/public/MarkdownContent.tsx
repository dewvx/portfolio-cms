import React from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

const ALLOWED_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);
const ALLOWED_IMAGE_PROTOCOLS = new Set(['http:', 'https:']);
const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;

export function safeUrlTransform(url: string, key?: string): string {
  if (typeof url !== 'string') {
    return '';
  }

  const trimmed = url.trim();
  if (!trimmed || CONTROL_CHAR_REGEX.test(trimmed)) {
    return '';
  }

  const isImageSrc = key === 'src';

  if (trimmed.startsWith('#')) {
    return isImageSrc ? '' : trimmed;
  }

  if (trimmed.startsWith('/')) {
    // Reject protocol-relative URLs (//host) and backslash bypasses (/\host).
    if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
      return '';
    }
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const allowed = isImageSrc ? ALLOWED_IMAGE_PROTOCOLS : ALLOWED_LINK_PROTOCOLS;
    if (allowed.has(parsed.protocol)) {
      return trimmed;
    }
  } catch {
    return '';
  }

  return '';
}

const lightMarkdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="font-display mb-4 mt-8 text-2xl font-bold tracking-tight text-[#071A42] first:mt-0 sm:text-3xl">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="font-display mb-3 mt-8 flex items-center gap-2.5 border-b-2 border-[#DBEAFE] pb-2 text-xl font-bold text-[#071A42] first:mt-0 sm:text-2xl">
      <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#1557D6]" aria-hidden="true" />
      <span>{children}</span>
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="font-display mb-2 mt-6 text-lg font-bold text-[#0D348C] sm:text-xl">
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="font-display mb-2 mt-5 text-base font-bold text-[#071A42]">
      {children}
    </h4>
  ),
  p: ({ children }) => (
    <p className="mb-4 text-[15px] leading-[1.85] text-[#1E293B] last:mb-0 sm:text-base">
      {children}
    </p>
  ),
  ul: ({ children }) => (
    <ul className="mb-5 list-disc space-y-2 pl-6 text-[15px] leading-[1.8] text-[#1E293B] marker:text-[#1557D6] sm:text-base">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-5 list-decimal space-y-2 pl-6 text-[15px] leading-[1.8] text-[#1E293B] marker:font-bold marker:text-[#1557D6] sm:text-base">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-5 rounded-r-xl border-l-4 border-[#1557D6] bg-[#F6F8FC] px-5 py-3.5 text-[#334155] [&>p]:mb-0">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-8 border-t-2 border-dashed border-[#CBD5E1]" />,
  strong: ({ children }) => <strong className="font-bold text-[#071A42]">{children}</strong>,
  em: ({ children }) => <em className="italic text-[#0D348C]">{children}</em>,
  code: ({ className, children }) => {
    const isBlock = Boolean(className?.includes('language-'));
    if (isBlock) {
      return <code className="font-mono text-xs leading-relaxed text-[#E2E8F0] sm:text-sm">{children}</code>;
    }
    return (
      <code className="rounded-md border border-[#DBEAFE] bg-[#F0F5FF] px-1.5 py-0.5 font-mono text-[0.9em] font-medium text-[#0D348C]">
        {children}
      </code>
    );
  },
  pre: ({ children }) => (
    <pre className="my-5 overflow-x-auto rounded-xl border-2 border-[#071A42] bg-[#071A42] p-4 text-sm text-[#E2E8F0]">
      {children}
    </pre>
  ),
  a: ({ href, children }) => {
    if (!href) {
      return <span className="text-[#475569] underline decoration-dotted">{children}</span>;
    }
    const isExternal = href.startsWith('http://') || href.startsWith('https://');
    return (
      <a
        href={href}
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
        className="font-semibold text-[#1557D6] underline decoration-[#93C5FD] decoration-2 underline-offset-4 transition-colors hover:text-[#0D348C] hover:decoration-[#1557D6]"
      >
        {children}
      </a>
    );
  },
  img: ({ src, alt }) => {
    if (!src || typeof src !== 'string') {
      return null;
    }
    return (
      <img
        src={src}
        alt={alt ?? ''}
        loading="lazy"
        className="my-6 max-h-[520px] w-full rounded-xl border-2 border-[#071A42] bg-[#F6F8FC] object-cover"
      />
    );
  },
  table: ({ children }) => (
    <div className="my-6 overflow-x-auto rounded-xl border-2 border-[#071A42]">
      <table className="w-full min-w-[420px] border-collapse text-left text-sm">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-[#071A42] text-[#FFFDF9]">{children}</thead>,
  tbody: ({ children }) => <tbody className="divide-y divide-[#E2E8F0] bg-[#FFFDF9]">{children}</tbody>,
  tr: ({ children }) => <tr className="even:bg-[#F6F8FC]">{children}</tr>,
  th: ({ children }) => <th className="px-4 py-3 font-bold tracking-wide">{children}</th>,
  td: ({ children }) => <td className="px-4 py-3 text-[#1E293B]">{children}</td>,
};

const darkMarkdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="font-display mb-4 mt-8 text-2xl font-bold tracking-tight text-[#F5F3EE] first:mt-0 sm:text-3xl">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="font-display mb-3 mt-8 flex items-center gap-2.5 border-b border-white/10 pb-2.5 text-xl font-bold text-[#F5F3EE] first:mt-0 sm:text-2xl">
      <span
        className="inline-block h-2 w-2 rounded-full bg-[#F5C451] shadow-[0_0_8px_#F5C451]"
        aria-hidden="true"
      />
      <span>{children}</span>
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="font-display mb-2 mt-6 text-lg font-bold text-[#F5C451] sm:text-xl">
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="font-display mb-2 mt-5 text-base font-bold text-[#F5F3EE]">
      {children}
    </h4>
  ),
  p: ({ children }) => (
    <p className="mb-4 text-[15px] leading-[1.9] text-zinc-300 last:mb-0 sm:text-base">
      {children}
    </p>
  ),
  ul: ({ children }) => (
    <ul className="mb-5 list-disc space-y-2 pl-6 text-[15px] leading-[1.85] text-zinc-300 marker:text-[#F5C451] sm:text-base">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-5 list-decimal space-y-2 pl-6 text-[15px] leading-[1.85] text-zinc-300 marker:font-bold marker:text-[#F5C451] sm:text-base">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-5 rounded-r-xl border-l-2 border-[#F5C451] bg-white/[0.04] px-5 py-3.5 text-zinc-300 [&>p]:mb-0">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-8 border-t border-white/10" />,
  strong: ({ children }) => <strong className="font-bold text-[#F5F3EE]">{children}</strong>,
  em: ({ children }) => <em className="italic text-[#F5C451]">{children}</em>,
  code: ({ className, children }) => {
    const isBlock = Boolean(className?.includes('language-'));
    if (isBlock) {
      return <code className="font-mono text-xs leading-relaxed text-zinc-200 sm:text-sm">{children}</code>;
    }
    return (
      <code className="rounded-md border border-white/15 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[0.9em] font-medium text-[#F5C451]">
        {children}
      </code>
    );
  },
  pre: ({ children }) => (
    <pre className="my-5 overflow-x-auto rounded-xl border border-white/12 bg-[#09090B] p-4 text-sm text-zinc-200">
      {children}
    </pre>
  ),
  a: ({ href, children }) => {
    if (!href) {
      return <span className="text-zinc-400 underline decoration-dotted">{children}</span>;
    }
    const isExternal = href.startsWith('http://') || href.startsWith('https://');
    return (
      <a
        href={href}
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
        className="font-semibold text-[#F5C451] underline decoration-[#F5C451]/45 underline-offset-4 transition-colors hover:text-[#FAD474] hover:decoration-[#FAD474]"
      >
        {children}
      </a>
    );
  },
  img: ({ src, alt }) => {
    if (!src || typeof src !== 'string') {
      return null;
    }
    return (
      <img
        src={src}
        alt={alt ?? ''}
        loading="lazy"
        className="my-6 max-h-[520px] w-full rounded-xl border border-white/12 bg-[#09090B] object-cover"
      />
    );
  },
  table: ({ children }) => (
    <div className="my-6 overflow-x-auto rounded-xl border border-white/12">
      <table className="w-full min-w-[420px] border-collapse text-left text-sm">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-white/[0.06] text-[#F5F3EE]">{children}</thead>,
  tbody: ({ children }) => <tbody className="divide-y divide-white/[0.08] bg-[#0D0D13]">{children}</tbody>,
  tr: ({ children }) => <tr className="even:bg-white/[0.02]">{children}</tr>,
  th: ({ children }) => <th className="px-4 py-3 font-semibold tracking-wide text-[#F5C451]">{children}</th>,
  td: ({ children }) => <td className="px-4 py-3 text-zinc-300">{children}</td>,
};

export type MarkdownContentProps = {
  content: string;
  className?: string;
  tone?: 'light' | 'dark';
};

export function MarkdownContent({
  content,
  className = '',
  tone = 'light',
}: MarkdownContentProps) {
  return (
    <div className={`min-w-0 break-words ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={(url, key) => safeUrlTransform(url, key)}
        components={tone === 'dark' ? darkMarkdownComponents : lightMarkdownComponents}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
