import { AboutSection } from '@/components/public/AboutSection';
import { AmbientAura } from '@/components/public/AmbientAura';
import { ContactSection } from '@/components/public/ContactSection';
import { FocusAreasSection } from '@/components/public/FocusAreasSection';
import { HangingLampToggle } from '@/components/public/HangingLampToggle';
import { HeroSection } from '@/components/public/HeroSection';
import { OrbisShowcaseSection } from '@/components/public/OrbisShowcaseSection';
import { ScrollProgressBar } from '@/components/public/ScrollProgressBar';
import { TopNav } from '@/components/public/TopNav';
import { WorksSection } from '@/components/public/WorksSection';
import { getRequestLocale } from '@/server/lib/locale';
import { resolveOrbisItems } from '@/server/lib/showcase-layout';
import { getPublicHomeData } from '@/server/services/profile.service';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [data, locale] = await Promise.all([getPublicHomeData(), getRequestLocale()]);
  const {
    profile,
    experiences,
    skills,
    focusAreas,
    categories,
    projects,
    folderPreviews,
    showcaseSlides,
  } = data;
  const hasShowcaseItems =
    resolveOrbisItems(showcaseSlides, projects, profile.showcaseUseProjectsFallback).length > 0;

  return (
    <div className="relative min-h-screen bg-[#040817] text-[#F5F3EE]">
      <ScrollProgressBar />
      <AmbientAura />
      <HangingLampToggle locale={locale} />

      <div className="relative z-10">
        <TopNav
          siteName={profile.siteName}
          showShowcase={profile.showShowcase && hasShowcaseItems}
          showAbout={profile.showAbout}
          showFocusAreas={profile.showFocusAreas}
          showWorks={profile.showWorks}
          showContact={profile.showContact}
          locale={locale}
        />

        <main>
          <HeroSection profile={profile} focusAreas={focusAreas} locale={locale} />

          {profile.showShowcase && hasShowcaseItems && (
            <OrbisShowcaseSection
              slides={showcaseSlides}
              projects={projects}
              defaultLayout={profile.showcaseDefaultLayout}
              useProjectsFallback={profile.showcaseUseProjectsFallback}
              locale={locale}
            />
          )}

          {profile.showAbout && (
            <AboutSection
              profile={profile}
              experiences={experiences}
              skills={skills}
              locale={locale}
            />
          )}

          {profile.showFocusAreas && <FocusAreasSection focusAreas={focusAreas} locale={locale} />}

          {profile.showWorks && (
            <WorksSection
              categories={categories}
              projects={projects}
              folderPreviews={folderPreviews}
              locale={locale}
            />
          )}
        </main>

        {profile.showContact && <ContactSection profile={profile} locale={locale} />}
      </div>
    </div>
  );
}
