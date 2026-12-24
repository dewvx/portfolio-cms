import { ProfileManager } from '@/components/admin/ProfileManager';
import { getAdminProfileBundle } from '@/server/services/profile.service';

export const dynamic = 'force-dynamic';

export default async function AdminProfilePage() {
  const bundle = await getAdminProfileBundle();
  return <ProfileManager initialBundle={bundle} />;
}
