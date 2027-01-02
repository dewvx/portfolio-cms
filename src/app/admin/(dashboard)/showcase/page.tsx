import { ShowcaseManager } from '@/components/admin/ShowcaseManager';
import { getAdminProfileBundle } from '@/server/services/profile.service';

export const dynamic = 'force-dynamic';

export default async function AdminShowcasePage() {
  const bundle = await getAdminProfileBundle();
  return (
    <ShowcaseManager
      initialSlides={bundle.showcaseSlides}
      initialShowShowcase={bundle.profile.showShowcase}
      initialDefaultLayout={bundle.profile.showcaseDefaultLayout}
      initialUseProjectsFallback={bundle.profile.showcaseUseProjectsFallback}
    />
  );
}
