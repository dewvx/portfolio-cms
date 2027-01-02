import { CategoriesManager } from '@/components/admin/CategoriesManager';
import { listCategoriesWithMeta } from '@/server/services/category.service';
import { getAdminProfileBundle } from '@/server/services/profile.service';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage() {
  const [categories, bundle] = await Promise.all([
    listCategoriesWithMeta(),
    getAdminProfileBundle(),
  ]);
  return (
    <CategoriesManager
      initialCategories={categories}
      initialAllFolderImages={bundle.profile.allFolderPreviewImages}
    />
  );
}

