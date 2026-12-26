import React from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';
import type { SiteProfileDTO } from '@/server/services/profile.service';
import { ContactForm } from './ContactForm';
import { SparkleStar } from './CraftOrnaments';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';
import { safeUrlTransform } from './MarkdownContent';
import { ScrollReveal } from './ScrollReveal';

export type ContactSectionProps = {
  profile: SiteProfileDTO;
  locale?: Locale;
};

export function ContactSection({ profile, locale = DEFAULT_LOCALE }: ContactSectionProps) {
  const t = getPublicUiCopy(locale);
  const safeEmail = profile.contactEmail.trim();
  const safeLinks = profile.contactLinks
    .map((link) => ({
      ...link,
      safeUrl: safeUrlTransform(link.url),
    }))
    .filter((link) => Boolean(link.safeUrl));
  const year = new Date().getFullYear();

  return (
    <footer
      id="contact"
      className="obsidian-stage relative overflow-x-clip border-t border-white/10 px-4 pb-12 pt-20 text-[#F5F3EE] sm:px-6 sm:pt-28"
    >
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
          <ScrollReveal className="space-y-8 lg:col-span-6">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#F5C451]/35 bg-[#F5C451]/10 px-3.5 py-1 font-display text-xs font-semibold uppercase tracking-[0.18em] text-[#F5C451]">
                <SparkleStar className="h-3.5 w-3.5 text-[#F5C451]" />
                <span>04 / Contact</span>
              </div>

              <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-[#F5F3EE] sm:text-4xl lg:text-5xl">
                {t.contact.heading}
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                {t.contact.subtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {safeEmail && (
                  <a
                    href={`mailto:${safeEmail}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F5C451] px-5 py-3 text-sm font-bold text-[#09090B] shadow-[0_0_24px_-6px_rgba(245,196,81,0.5)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#FAD474] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/45 sm:text-base"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    <span className="break-all">{safeEmail}</span>
                  </a>
                )}

                {safeLinks.map((link, idx) => (
                  <a
                    key={`${link.label}-${idx}`}
                    href={link.safeUrl}
                    target={link.safeUrl.startsWith('http') ? '_blank' : undefined}
                    rel={link.safeUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-zinc-200 backdrop-blur-sm transition-colors hover:border-[#F5C451]/55 hover:bg-[#F5C451]/12 hover:text-[#F5C451] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/35"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>

            {/* Optional QR Code in Dark Metallic Frame (white inner canvas for easy scanning) */}
            {profile.contactQrImageUrl && (
              <div className="aura-card inline-flex flex-col items-center rounded-2xl p-3.5 text-center">
                <div className="h-36 w-36 overflow-hidden rounded-xl border border-white/20 bg-white p-1.5">
                  <img
                    src={profile.contactQrImageUrl}
                    alt={`${t.contact.qrAltPrefix} ${profile.siteName}`}
                    className="h-full w-full object-contain"
                  />
                </div>
                <p className="mt-2.5 text-xs font-medium tracking-wide text-zinc-400">
                  {t.contact.scanToContact}
                </p>
              </div>
            )}
          </ScrollReveal>

          <ScrollReveal delayMs={100} className="lg:col-span-6">
            <ContactForm locale={locale} />
          </ScrollReveal>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-16 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-xs text-zinc-500 sm:flex-row sm:text-sm">
          <p>
            © {year}{' '}
            <span className="font-display font-semibold text-[#F5F3EE]">{profile.siteName}</span>.
            All rights reserved.
          </p>
          <p className="font-display text-xs uppercase tracking-[0.2em] text-zinc-500">
            Obsidian &amp; Gold Editorial
          </p>
        </div>
      </div>
    </footer>
  );
}
