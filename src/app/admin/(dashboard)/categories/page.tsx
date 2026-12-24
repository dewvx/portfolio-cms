import { CategoriesManager } from '@/components/admin/CategoriesManager';
import { listCategoriesWithMeta } from '@/server/services/category.service';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage() {
  const categories = await listCategoriesWithMeta();
  return <CategoriesManager initialCategories={categories} />;
}
