import React from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';
import type { SiteProfileDTO } from '@/server/services/profile.service';
import { ContactForm } from './ContactForm';
import {
  CrosshairMark,
  HudBarcode,
  PlanetOrbitIcon,
  SparkleStar,
} from './CraftOrnaments';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';
import { safeUrlTransform } from './MarkdownContent';
import { ScrollReveal } from './ScrollReveal';

export type ContactSectionProps = {
  profile: SiteProfileDTO;
  locale?: Locale;
};

const NOTE_RINGS = Array.from({ length: 9 }, (_, idx) => idx);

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
      className="obsidian-stage relative overflow-x-clip border-t border-sky-300/15 px-4 pb-12 pt-20 text-[#F5F3EE] sm:px-6 sm:pt-28"
    >
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
          <ScrollReveal className="space-y-8 lg:col-span-6">
            {/* Spiral Notebook Contact Card (Amru Muiz Contact Note + Sapphire HUD DNA) */}
            <div className="notebook-grid-surface relative overflow-hidden rounded-2xl border border-sky-300/25 p-6 pt-9 shadow-[0_24px_54px_-22px_rgba(2,6,23,0.92)] sm:p-8 sm:pt-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-3 flex items-center justify-between"
              >
                {NOTE_RINGS.map((ring) => (
                  <span
                    key={ring}
                    className="h-2.5 w-2.5 rounded-full border border-sky-300/40 bg-[#030714]"
                  />
                ))}
              </div>

              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#F5C451]/40 bg-[#F5C451]/12 px-3.5 py-1 font-display text-xs font-semibold uppercase tracking-[0.18em] text-[#F5C451]">
                <SparkleStar className="h-3.5 w-3.5 text-[#F5C451]" />
                <span>04 / Contact</span>
              </div>

              <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                {t.contact.heading}
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-sky-100/80 sm:text-base">
                {t.contact.subtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {safeEmail && (
                  <a
                    href={`mailto:${safeEmail}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F5C451] px-5 py-3 text-sm font-bold text-[#040817] shadow-[0_0_26px_-4px_rgba(245,196,81,0.6)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#FAD474] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/45 sm:text-base"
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
                    className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/30 bg-[#08173F]/80 px-4 py-2.5 text-sm font-medium text-sky-100 backdrop-blur-sm transition-colors hover:border-[#F5C451]/65 hover:bg-[#F5C451]/15 hover:text-[#F5C451] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/35"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>

            {/* Optional QR Pass Badge (Prodi Bkpi Crisp QR Block + HUD Barcode) */}
            {profile.contactQrImageUrl && (
              <div className="aura-card inline-flex items-center gap-4 rounded-2xl p-4">
                <div className="h-32 w-32 shrink-0 overflow-hidden rounded-xl border-2 border-sky-200/40 bg-white p-1.5 shadow-lg">
                  <img
                    src={profile.contactQrImageUrl}
                    alt={`${t.contact.qrAltPrefix} ${profile.siteName}`}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="space-y-2 pr-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#F5C451]">
                    <PlanetOrbitIcon className="h-4 w-6" />
                    <span>DIRECT QR</span>
                  </div>
                  <p className="text-xs font-medium leading-relaxed text-sky-100/85 sm:text-sm">
                    {t.contact.scanToContact}
                  </p>
                  <HudBarcode className="h-3.5 w-20 text-sky-300/45" />
                </div>
              </div>
            )}
          </ScrollReveal>

          <ScrollReveal delayMs={100} className="lg:col-span-6">
            <ContactForm locale={locale} />
          </ScrollReveal>
        </div>

        {/* Bottom Poster Registration Copyright Bar */}
        <div className="mt-16 flex flex-col items-center justify-between gap-3 border-t border-sky-300/15 pt-6 text-xs text-sky-200/60 sm:flex-row sm:text-sm">
          <p className="flex items-center gap-2">
            <CrosshairMark />
            <span>
              © {year}{' '}
              <span className="font-display font-semibold text-white">{profile.siteName}</span>.
              All rights reserved.
            </span>
          </p>
          <p className="font-display inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-sky-300/75">
            <span>DXVV</span>
            <span aria-hidden="true">••</span>
            <span className="text-[#F5C451]">Sapphire &amp; Gold Studio</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
