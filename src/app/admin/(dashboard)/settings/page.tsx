import { redirect } from 'next/navigation';
import { SettingsManager } from '@/components/admin/SettingsManager';
import { getAdminSession } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { getAdminProfileBundle } from '@/server/services/profile.service';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect('/admin/login');
  }

  const [{ profile }, admin] = await Promise.all([
    getAdminProfileBundle(),
    prisma.adminUser.findUnique({
      where: { id: session.sub },
      select: { email: true, isDefaultPassword: true },
    }),
  ]);

  if (!admin) {
    redirect('/admin/login');
  }

  return (
    <SettingsManager
      initialSettings={{
        siteName: profile.siteName,
        metaDescription: profile.metaDescription,
        ogImageUrl: profile.ogImageUrl,
      }}
      initialIsDefaultPassword={admin.isDefaultPassword}
      adminEmail={admin.email}
    />
  );
}
