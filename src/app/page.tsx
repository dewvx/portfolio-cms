import { AboutSection } from '@/components/public/AboutSection';
import { ContactSection } from '@/components/public/ContactSection';
import { FocusAreasSection } from '@/components/public/FocusAreasSection';
import { HeroSection } from '@/components/public/HeroSection';
import { TopNav } from '@/components/public/TopNav';
import { WorksSection } from '@/components/public/WorksSection';
import { getPublicHomeData } from '@/server/services/profile.service';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const data = await getPublicHomeData();
  const { profile, experiences, skills, focusAreas, categories, projects, folderPreviews } = data;

  return (
    <div className="min-h-screen bg-[#1557D6]">
      <TopNav
        siteName={profile.siteName}
        showAbout={profile.showAbout}
        showFocusAreas={profile.showFocusAreas}
        showWorks={profile.showWorks}
        showContact={profile.showContact}
      />

      <main>
        <HeroSection profile={profile} focusAreas={focusAreas} />

        {profile.showAbout && (
          <AboutSection profile={profile} experiences={experiences} skills={skills} />
        )}

        {profile.showFocusAreas && <FocusAreasSection focusAreas={focusAreas} />}

        {profile.showWorks && (
          <WorksSection
            categories={categories}
            projects={projects}
            folderPreviews={folderPreviews}
          />
        )}
      </main>

      {profile.showContact && <ContactSection profile={profile} />}
    </div>
  );
}
