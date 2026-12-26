import { AboutSection } from '@/components/public/AboutSection';
import { ContactSection } from '@/components/public/ContactSection';
import { FocusAreasSection } from '@/components/public/FocusAreasSection';
import { HeroSection } from '@/components/public/HeroSection';
import { TopNav } from '@/components/public/TopNav';
import { WorksSection } from '@/components/public/WorksSection';
import { getRequestLocale } from '@/server/lib/locale';
import { getPublicHomeData } from '@/server/services/profile.service';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [data, locale] = await Promise.all([getPublicHomeData(), getRequestLocale()]);
  const { profile, experiences, skills, focusAreas, categories, projects, folderPreviews } = data;

  return (
    <div className="min-h-screen bg-[#1557D6]">
      <TopNav
        siteName={profile.siteName}
        showAbout={profile.showAbout}
        showFocusAreas={profile.showFocusAreas}
        showWorks={profile.showWorks}
        showContact={profile.showContact}
        locale={locale}
      />

      <main>
        <HeroSection profile={profile} focusAreas={focusAreas} locale={locale} />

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
  );
}
