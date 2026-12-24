import { ProjectEditorForm } from '@/components/admin/ProjectEditorForm';
import { listCategoriesWithMeta } from '@/server/services/category.service';

export const dynamic = 'force-dynamic';

export default async function AdminNewProjectPage() {
  const categories = await listCategoriesWithMeta();
  return <ProjectEditorForm mode="create" categories={categories} />;
}
