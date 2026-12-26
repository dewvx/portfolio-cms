import React from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';
import type { SiteProfileDTO } from '@/server/services/profile.service';
import { ContactForm } from './ContactForm';
import { SparkleStar } from './CraftOrnaments';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';
import { safeUrlTransform } from './MarkdownContent';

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
      className="blueprint-grid relative overflow-x-clip border-t-4 border-[#071A42] px-4 pb-10 pt-16 text-[#FFFDF9] sm:px-6 sm:pt-20"
    >
      {/* Top ruler ticks ornament */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 flex h-3 justify-around overflow-hidden opacity-45"
      >
        {Array.from({ length: 28 }).map((_, idx) => (
          <span
            key={idx}
            className={`block w-px bg-[#FFFDF9] ${idx % 4 === 0 ? 'h-3' : 'h-1.5'}`}
          />
        ))}
      </div>

      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="space-y-8 lg:col-span-6">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border-2 border-[#071A42] bg-[#FFD23F] px-3.5 py-1 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#071A42] sticker-shadow-sm">
                <SparkleStar className="h-3.5 w-3.5 text-[#FF4FA3]" />
                <span>04 / Contact</span>
              </div>

              <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-[#FFFDF9] sm:text-4xl lg:text-5xl">
                {t.contact.heading}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-blue-100 sm:text-base">
                {t.contact.subtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {safeEmail && (
                  <a
                    href={`mailto:${safeEmail}`}
                    className="inline-flex items-center gap-2 rounded-xl border-2 border-[#071A42] bg-[#FFFDF9] px-5 py-3 text-sm font-bold text-[#071A42] sticker-shadow transition-transform hover:-translate-y-0.5 hover:bg-[#FFD23F] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFD23F] sm:text-base"
                  >
                    <Mail className="h-4 w-4 text-[#1557D6]" aria-hidden="true" />
                    <span className="break-all">{safeEmail}</span>
                  </a>
                )}

                {safeLinks.map((link, idx) => (
                  <a
                    key={`${link.label}-${idx}`}
                    href={link.safeUrl}
                    target={link.safeUrl.startsWith('http') ? '_blank' : undefined}
                    rel={link.safeUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="inline-flex items-center gap-1.5 rounded-full border-2 border-white/60 bg-[#071A42]/35 px-4 py-2.5 text-sm font-semibold text-[#FFFDF9] backdrop-blur-sm transition-colors hover:border-[#FFD23F] hover:bg-[#FFD23F] hover:text-[#071A42] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFD23F]"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>

            {/* Optional QR Code Sticky-Note Card */}
            {profile.contactQrImageUrl && (
              <div className="relative inline-block">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-3 left-1/2 z-10 h-5 w-16 -translate-x-1/2 -rotate-3 border border-[#071A42]/25 bg-[#FF4FA3]/85 shadow-sm"
                />
                <div className="rotate-2 rounded-xl border-2 border-[#071A42] bg-[#FFD23F] p-3 text-center text-[#071A42] sticker-shadow transition-transform duration-300 hover:rotate-0">
                  <div className="h-36 w-36 overflow-hidden rounded-lg border-2 border-[#071A42] bg-[#FFFDF9] p-1">
                    <img
                      src={profile.contactQrImageUrl}
                      alt={`${t.contact.qrAltPrefix} ${profile.siteName}`}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <p className="mt-2 text-xs font-bold">{t.contact.scanToContact}</p>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-6">
            <ContactForm locale={locale} />
          </div>
        </div>

        {/* Bottom Copyright Ribbon */}
        <div className="mt-14 flex flex-col items-center justify-between gap-2 border-t border-white/25 pt-6 text-xs text-blue-100 sm:flex-row sm:text-sm">
          <p>
            © {year} <span className="font-display font-bold text-[#FFFDF9]">{profile.siteName}</span>. All rights reserved.
          </p>
          <p className="font-display text-xs uppercase tracking-widest text-blue-200">
            Crafted in Royal Blue &amp; Warm Paper
          </p>
        </div>
      </div>
    </footer>
  );
}
