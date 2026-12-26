import React from 'react';
import type { ExperienceItem, SkillItem } from '@prisma/client';
import { ArrowUpRight, Briefcase, FileText, Sparkles, User } from 'lucide-react';
import type { SiteProfileDTO } from '@/server/services/profile.service';
import { MiniFolderOrnament, SparkleStar } from './CraftOrnaments';
import { resolveSafeResumeUrl } from './HeroSection';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';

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
      className="blueprint-grid relative overflow-x-clip border-t border-white/15 px-4 py-16 sm:px-6 sm:py-24"
    >
      <div className="mx-auto max-w-6xl">
        {/* Desk Kraft Clipboard Frame */}
        <div className="kraft-board relative rounded-[28px] border-2 border-[#071A42] p-4 sm:p-6 lg:p-8">
          <MiniFolderOrnament className="pointer-events-none absolute -right-5 -top-8 z-20 hidden h-20 w-24 rotate-12 md:block" />

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left Column: Lanyard ID Photo Card + Torn Meta Note */}
            <div className="flex flex-col items-center lg:col-span-4">
              {/* Yellow lanyard strap clipped to top of board */}
              <div className="relative z-10 -mb-3 flex flex-col items-center" aria-hidden="true">
                <div className="h-7 w-7 rounded-sm border-2 border-[#071A42] bg-[#FFD23F]" />
                <div className="-mt-1 h-4 w-4 rounded-full border-2 border-[#071A42] bg-[#E2E8F0]" />
              </div>

              {/* Yellow ID Card Frame */}
              <div className="relative w-full max-w-[290px] -rotate-2 rounded-2xl border-2 border-[#071A42] bg-[#FFD23F] p-3.5 shadow-[0_18px_32px_-12px_rgba(7,26,66,0.45)] transition-transform duration-300 hover:rotate-0">
                <SparkleStar className="pointer-events-none absolute -left-3 -top-3 h-7 w-7 text-[#60A5FA]" />
                <div className="mx-auto mb-3 h-2.5 w-12 rounded-full border-2 border-[#071A42] bg-[#FFFDF9]" aria-hidden="true" />

                <div className="aspect-square w-full overflow-hidden rounded-xl border-2 border-[#071A42] bg-[#F6F8FC]">
                  {profile.profileImageUrl ? (
                    <img
                      src={profile.profileImageUrl}
                      alt={profile.siteName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="paper-grid flex h-full w-full items-center justify-center text-[#1557D6]">
                      <User className="h-20 w-20 opacity-40" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 px-1">
                  <span className="font-display truncate text-sm font-bold text-[#071A42]">
                    {profile.siteName}
                  </span>
                  <span className="rounded-md border border-[#071A42] bg-[#FFFDF9] px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#1557D6]">
                    ID 01
                  </span>
                </div>
              </div>

              {/* Torn lined profileMeta card */}
              {profile.profileMeta.length > 0 && (
                <div className="lined-paper torn-paper torn-paper-top relative z-10 -mt-3 w-full max-w-[300px] rotate-1 rounded-sm border-x border-[#071A42]/20 px-5 pb-6 pt-5 shadow-[0_14px_24px_-12px_rgba(7,26,66,0.35)]">
                  <p className="font-display mb-2 inline-block rounded bg-[#071A42] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#FFD23F]">
                    Profile Facts
                  </p>
                  <dl className="space-y-1.5 text-sm">
                    {profile.profileMeta.map((item, idx) => (
                      <div key={`${item.label}-${idx}`} className="flex flex-col border-b border-transparent pb-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                        <dt className="font-display shrink-0 text-[11px] font-bold uppercase tracking-wider text-[#1557D6]">
                          {item.label}
                        </dt>
                        <dd className="min-w-0 break-words font-medium text-[#071A42] sm:text-right">
                          {item.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {safeResumeUrl && (
                <a
                  href={safeResumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex w-full max-w-[300px] items-center justify-center gap-2 rounded-xl border-2 border-[#071A42] bg-[#FFD23F] px-5 py-3 text-sm font-bold text-[#071A42] sticker-shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#FFE066] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1557D6]"
                >
                  <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.about.resumeButton}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              )}
            </div>

            {/* Right Column: Torn Graph-Paper Notebook */}
            <div className="notebook-grid torn-paper relative rounded-xl border-2 border-[#071A42] px-5 pb-10 pt-11 shadow-[0_18px_36px_-14px_rgba(7,26,66,0.38)] sm:px-8 sm:pt-12 lg:col-span-8">
              <div className="pointer-events-none absolute left-5 right-5 top-3 h-3.5 punch-holes-navy opacity-75 sm:left-8 sm:right-8" />

              <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#1557D6]/20 pb-4">
                <div>
                  <span className="font-display mb-1 inline-block text-xs font-bold uppercase tracking-[0.18em] text-[#FF4FA3]">
                    01 / Profile
                  </span>
                  <h2 className="font-display text-3xl font-bold tracking-tight text-[#1557D6] sm:text-4xl">
                    ABOUT ME
                  </h2>
                </div>
                <span className="rounded-full border-2 border-[#071A42] bg-[#DBEAFE] px-3 py-1 text-xs font-bold text-[#0D348C]">
                  {t.about.badge}
                </span>
              </div>

              {profile.aboutBio && (
                <p className="mb-8 text-[15px] leading-[1.9] text-[#1E293B] sm:text-base">
                  {profile.aboutBio}
                </p>
              )}

              <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
                {/* Experience / Education Timeline */}
                {sortedExperiences.length > 0 && (
                  <div className="md:col-span-7">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-[#071A42] sm:text-base">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#071A42] bg-[#FFD23F] text-[#071A42]">
                        <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span>{t.about.experienceTitle}</span>
                    </h3>

                    <ol className="relative space-y-5 border-l-2 border-[#1557D6]/35 pl-5">
                      {sortedExperiences.map((exp) => (
                        <li key={exp.id} className="relative">
                          <span
                            aria-hidden="true"
                            className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-[#071A42] bg-[#1557D6]"
                          />
                          <p className="font-display mb-1 inline-block rounded-md border border-[#071A42]/15 bg-[#E0E7FF] px-2 py-0.5 text-[11px] font-bold text-[#0D348C]">
                            {exp.period}
                          </p>
                          <h4 className="font-bold leading-snug text-[#071A42]">{exp.title}</h4>
                          <p className="text-xs font-semibold text-[#1557D6] sm:text-sm">
                            {exp.organization}
                          </p>
                          {exp.description && (
                            <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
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
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-[#071A42] sm:text-base">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#071A42] bg-[#FF4FA3] text-[#FFFDF9]">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span>{t.about.skillsTitle}</span>
                    </h3>

                    <div className="space-y-4">
                      {skillGroups.map((group) => (
                        <div key={group.group} className="rounded-xl border border-[#071A42]/15 bg-[#F6F8FC]/90 p-3.5">
                          <p className="font-display mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#0D348C]">
                            {group.group}
                          </p>
                          <ul className="flex flex-wrap gap-1.5">
                            {group.items.map((skill) => (
                              <li
                                key={skill.id}
                                className="rounded-full border border-[#071A42]/20 bg-[#FFFDF9] px-3 py-1 text-xs font-semibold text-[#071A42]"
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
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
