import React from 'react';
import type { ExperienceItem, SkillItem } from '@prisma/client';
import { ArrowUpRight, Briefcase, FileText, Sparkles, User } from 'lucide-react';
import type { SiteProfileDTO } from '@/server/services/profile.service';
import {
  CrosshairMark,
  HudBarcode,
  LanyardClasp,
  MetallicBulldogClip,
  PlanetOrbitIcon,
} from './CraftOrnaments';
import { resolveSafeResumeUrl } from './HeroSection';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';
import { InteractiveTiltCard } from './InteractiveTiltCard';
import { ScrollReveal } from './ScrollReveal';

export type AboutSectionProps = {
  profile: SiteProfileDTO;
  experiences: ExperienceItem[];
  skills: SkillItem[];
  locale?: Locale;
};

function groupSkills(skills: SkillItem[]): Array<{ group: string; items: SkillItem[] }> {
  const map = new Map<string, SkillItem[]>();
  for (const skill of skills) {
    const key = skill.group.trim() || 'Other';
    const existing = map.get(key);
    if (existing) {
      existing.push(skill);
    } else {
      map.set(key, [skill]);
    }
  }
  return Array.from(map.entries()).map(([group, items]) => ({ group, items }));
}

const SPIRAL_RINGS = Array.from({ length: 11 }, (_, idx) => idx);

export function AboutSection({
  profile,
  experiences,
  skills,
  locale = DEFAULT_LOCALE,
}: AboutSectionProps) {
  const t = getPublicUiCopy(locale);
  const skillGroups = groupSkills(skills);
  const sortedExperiences = [...experiences].sort((a, b) => a.sortOrder - b.sortOrder);
  const safeResumeUrl = resolveSafeResumeUrl(profile.showResume, profile.resumeUrl);

  return (
    <section
      id="about"
      className="obsidian-section-alt relative overflow-x-clip border-t border-sky-300/15 px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="mx-auto max-w-6xl">
        <ScrollReveal>
          <div className="mb-12 flex flex-wrap items-end justify-between gap-4 border-b border-sky-300/15 pb-6">
            <div>
              <p className="font-display mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-sky-300">
                <CrosshairMark />
                <span>01 / Creator Dossier</span>
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
                <span className="font-display">ABOUT </span>
                <span className="font-editorial text-gold-gradient pr-1.5 text-4xl font-normal italic sm:text-6xl">
                  Me
                </span>
              </h2>
            </div>
            <span className="glossy-pill rounded-full px-4 py-1 text-xs font-semibold text-white">
              {t.about.badge}
            </span>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Tactile Lanyard ID Badge Card (Amru Muiz ID Badge + HUD DNA) */}
          <ScrollReveal className="lg:col-span-4">
            <div className="relative pt-7">
              {/* Woven Lanyard Strap & Metallic Clasp */}
              <LanyardClasp className="absolute -top-1 left-1/2 z-20 -translate-x-1/2" />

              <InteractiveTiltCard maxTiltDeg={6} className="rounded-2xl">
                <div className="aura-card relative overflow-hidden rounded-2xl p-5 pt-6">
                  {/* Die-cut Lanyard Slot Punch Hole */}
                  <div
                    aria-hidden="true"
                    className="mx-auto mb-4 h-2.5 w-16 rounded-full border border-sky-300/35 bg-[#030714] shadow-inner"
                  />

                  <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-sky-200/25 bg-[#040817]">
                    {profile.profileImageUrl ? (
                      <img
                        src={profile.profileImageUrl}
                        alt={profile.siteName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#09163A] text-sky-300/40">
                        <User className="h-16 w-16 opacity-45" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-b border-dashed border-sky-300/25 pb-3.5">
                    <span className="font-display truncate text-sm font-bold text-white">
                      {profile.siteName}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded border border-[#F5C451]/50 bg-[#F5C451]/15 px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-widest text-[#F5C451]">
                      <span>ID 01</span>
                    </span>
                  </div>

                  {profile.profileMeta.length > 0 && (
                    <dl className="mt-3 divide-y divide-sky-200/10 text-sm">
                      {profile.profileMeta.map((item, idx) => (
                        <div
                          key={`${item.label}-${idx}`}
                          className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"
                        >
                          <dt className="font-display shrink-0 text-[11px] font-semibold uppercase tracking-wider text-sky-300/70">
                            {item.label}
                          </dt>
                          <dd className="min-w-0 break-words font-medium text-white sm:text-right">
                            {item.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  {/* Bottom Security Barcode Strip */}
                  <div
                    aria-hidden="true"
                    className="mt-4 flex items-center justify-between rounded-lg border border-sky-300/15 bg-[#04091E]/75 px-3 py-2 text-sky-200/55"
                  >
                    <PlanetOrbitIcon className="h-4 w-6 text-[#F5C451]/80" />
                    <HudBarcode className="h-3.5 w-20" />
                  </div>

                  {safeResumeUrl && (
                    <a
                      href={safeResumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5C451] px-5 py-3 text-sm font-bold text-[#040817] shadow-[0_0_26px_-4px_rgba(245,196,81,0.6)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#FAD474] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/40"
                    >
                      <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t.about.resumeButton}</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </InteractiveTiltCard>
            </div>
          </ScrollReveal>

          {/* Right Column: Spiral Graph-Notebook Bio & Bulldog-Clipped Experience Board */}
          <ScrollReveal delayMs={100} className="space-y-9 lg:col-span-8">
            {profile.aboutBio && (
              <div className="notebook-grid-surface relative overflow-hidden rounded-2xl border border-sky-300/25 p-6 pt-9 shadow-[0_22px_50px_-22px_rgba(2,6,23,0.9)] sm:p-8 sm:pt-10">
                {/* Top Spiral Notebook Wire Holes (from Amru Muiz Graph Notebook ref) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-6 top-3 flex items-center justify-between"
                >
                  {SPIRAL_RINGS.map((ring) => (
                    <span
                      key={ring}
                      className="h-2.5 w-2.5 rounded-full border border-sky-300/40 bg-[#030714] shadow-inner"
                    />
                  ))}
                </div>

                {/* Frosted Washi Tape Corner Accent */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-6 top-3 h-5 w-24 rotate-[28deg] border border-white/25 bg-sky-300/20 backdrop-blur-sm"
                />

                <p className="text-[15px] leading-[1.95] text-sky-50/95 sm:text-base">
                  {profile.aboutBio}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
              {/* Bulldog-Clipped Experience / Education Sheet */}
              {sortedExperiences.length > 0 && (
                <div className="relative pt-5 md:col-span-7">
                  <MetallicBulldogClip className="pointer-events-none absolute -top-1 right-6 z-20 h-11 w-14" />

                  <div className="aura-card rounded-2xl p-5 sm:p-6">
                    <h3 className="mb-5 flex items-center gap-2.5 text-sm font-bold text-white sm:text-base">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#F5C451]/45 bg-[#F5C451]/15 text-[#F5C451]">
                        <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span>{t.about.experienceTitle}</span>
                    </h3>

                    <ol className="relative space-y-6 border-l border-sky-300/25 pl-6">
                      {sortedExperiences.map((exp, idx) => (
                        <li key={exp.id} className="relative">
                          <span
                            aria-hidden="true"
                            className={`absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-[#071230] ${
                              idx === 0
                                ? 'bg-[#F5C451] shadow-[0_0_12px_rgba(245,196,81,0.9)]'
                                : 'bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.8)]'
                            }`}
                          />
                          <p className="font-display mb-1.5 inline-block rounded-md border border-[#F5C451]/35 bg-gradient-to-r from-[#F5C451]/20 to-sky-400/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#F5C451]">
                            {exp.period}
                          </p>
                          <h4 className="font-semibold leading-snug text-white">{exp.title}</h4>
                          <p className="text-xs font-medium text-sky-300 sm:text-sm">
                            {exp.organization}
                          </p>
                          {exp.description && (
                            <p className="mt-1.5 text-sm leading-relaxed text-slate-300/85">
                              {exp.description}
                            </p>
                          )}
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}

              {/* Grouped Toolkit & Skill Dock */}
              {skillGroups.length > 0 && (
                <div
                  className={
                    sortedExperiences.length > 0 ? 'pt-5 md:col-span-5' : 'md:col-span-12'
                  }
                >
                  <div className="aura-card rounded-2xl p-5 sm:p-6">
                    <h3 className="mb-5 flex items-center gap-2.5 text-sm font-bold text-white sm:text-base">
                      <span className="glossy-pill flex h-7 w-7 items-center justify-center rounded-lg text-white">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span>{t.about.skillsTitle}</span>
                    </h3>

                    <div className="space-y-4">
                      {skillGroups.map((group) => (
                        <div
                          key={group.group}
                          className="rounded-xl border border-sky-300/20 bg-[#040B22]/65 p-3.5"
                        >
                          <p className="font-display mb-2.5 text-[11px] font-bold uppercase tracking-widest text-sky-300/80">
                            {group.group}
                          </p>
                          <ul className="flex flex-wrap gap-1.5">
                            {group.items.map((skill) => (
                              <li
                                key={skill.id}
                                className="rounded-lg border border-sky-300/20 bg-[#09173B]/90 px-2.5 py-1 text-xs font-medium text-sky-100 transition-all hover:-translate-y-0.5 hover:border-[#F5C451]/60 hover:text-[#F5C451]"
                              >
                                {skill.name}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
