import React from 'react';
import type { ExperienceItem, SkillItem } from '@prisma/client';
import { ArrowUpRight, Briefcase, FileText, Sparkles, User } from 'lucide-react';
import type { SiteProfileDTO } from '@/server/services/profile.service';
import { resolveSafeResumeUrl } from './HeroSection';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';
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
      className="obsidian-section-alt relative overflow-x-clip border-t border-white/10 px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="mx-auto max-w-6xl">
        <ScrollReveal>
          <div className="mb-12 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
            <div>
              <p className="font-display mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#F5C451]">
                01 / Profile
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-[#F5F3EE] sm:text-5xl">
                <span className="font-display">ABOUT </span>
                <span className="font-editorial text-gold-gradient pr-1.5 text-4xl font-normal italic sm:text-6xl">
                  Me
                </span>
              </h2>
            </div>
            <span className="rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1 text-xs font-semibold text-zinc-300">
              {t.about.badge}
            </span>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Dark Editorial Dossier Card */}
          <ScrollReveal className="lg:col-span-4">
            <div className="aura-card overflow-hidden rounded-2xl p-5">
              <div className="aspect-square w-full overflow-hidden rounded-xl border border-white/10 bg-[#09090B]">
                {profile.profileImageUrl ? (
                  <img
                    src={profile.profileImageUrl}
                    alt={profile.siteName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#121218] text-zinc-600">
                    <User className="h-16 w-16 opacity-40" aria-hidden="true" />
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-b border-white/10 pb-3.5">
                <span className="font-display truncate text-sm font-bold text-[#F5F3EE]">
                  {profile.siteName}
                </span>
                <span className="rounded border border-[#F5C451]/40 bg-[#F5C451]/10 px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-widest text-[#F5C451]">
                  ID 01
                </span>
              </div>

              {profile.profileMeta.length > 0 && (
                <dl className="mt-3 divide-y divide-white/[0.07] text-sm">
                  {profile.profileMeta.map((item, idx) => (
                    <div
                      key={`${item.label}-${idx}`}
                      className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"
                    >
                      <dt className="font-display shrink-0 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                        {item.label}
                      </dt>
                      <dd className="min-w-0 break-words font-medium text-[#F5F3EE] sm:text-right">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {safeResumeUrl && (
                <a
                  href={safeResumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5C451] px-5 py-3 text-sm font-bold text-[#09090B] shadow-[0_0_24px_-6px_rgba(245,196,81,0.5)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#FAD474] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/40"
                >
                  <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.about.resumeButton}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              )}
            </div>
          </ScrollReveal>

          {/* Right Column: Bio, Timeline & Grouped Skills */}
          <ScrollReveal delayMs={100} className="space-y-10 lg:col-span-8">
            {profile.aboutBio && (
              <div className="aura-card rounded-2xl p-6 sm:p-8">
                <p className="text-[15px] leading-[1.95] text-zinc-200 sm:text-base">
                  {profile.aboutBio}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
              {/* Experience / Education Timeline */}
              {sortedExperiences.length > 0 && (
                <div className="md:col-span-7">
                  <h3 className="mb-5 flex items-center gap-2.5 text-sm font-bold text-[#F5F3EE] sm:text-base">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#F5C451]/40 bg-[#F5C451]/12 text-[#F5C451]">
                      <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span>{t.about.experienceTitle}</span>
                  </h3>

                  <ol className="relative space-y-6 border-l border-white/15 pl-6">
                    {sortedExperiences.map((exp) => (
                      <li key={exp.id} className="relative">
                        <span
                          aria-hidden="true"
                          className="absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#F5C451] shadow-[0_0_12px_rgba(245,196,81,0.8)] ring-4 ring-[#0D0D13]"
                        />
                        <p className="font-display mb-1.5 inline-block rounded-md border border-[#F5C451]/25 bg-[#F5C451]/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#F5C451]">
                          {exp.period}
                        </p>
                        <h4 className="font-semibold leading-snug text-[#F5F3EE]">{exp.title}</h4>
                        <p className="text-xs font-medium text-purple-300 sm:text-sm">
                          {exp.organization}
                        </p>
                        {exp.description && (
                          <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                            {exp.description}
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Grouped Skill Pills */}
              {skillGroups.length > 0 && (
                <div className={sortedExperiences.length > 0 ? 'md:col-span-5' : 'md:col-span-12'}>
                  <h3 className="mb-5 flex items-center gap-2.5 text-sm font-bold text-[#F5F3EE] sm:text-base">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#A855F7]/40 bg-[#A855F7]/15 text-purple-300">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span>{t.about.skillsTitle}</span>
                  </h3>

                  <div className="space-y-4">
                    {skillGroups.map((group) => (
                      <div
                        key={group.group}
                        className="rounded-xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-sm"
                      >
                        <p className="font-display mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                          {group.group}
                        </p>
                        <ul className="flex flex-wrap gap-1.5">
                          {group.items.map((skill) => (
                            <li
                              key={skill.id}
                              className="rounded-full border border-white/12 bg-[#09090B]/70 px-3 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-[#F5C451]/45 hover:text-[#F5C451]"
                            >
                              {skill.name}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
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
