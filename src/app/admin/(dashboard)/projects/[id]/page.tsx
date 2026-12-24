import { notFound } from 'next/navigation';
import { ProjectEditorForm } from '@/components/admin/ProjectEditorForm';
import { NotFoundError } from '@/server/lib/errors';
import { listCategoriesWithMeta } from '@/server/services/category.service';
import { getAdminProjectById } from '@/server/services/project.service';

export const dynamic = 'force-dynamic';

type AdminEditProjectPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ uploadWarning?: string | string[] }>;
};

export default async function AdminEditProjectPage({
  params,
  searchParams,
}: AdminEditProjectPageProps) {
  const [{ id }, resolvedSearchParams, categories] = await Promise.all([
    params,
    searchParams,
    listCategoriesWithMeta(),
  ]);

  let project;
  try {
    project = await getAdminProjectById(id);
  } catch (error) {
    if (error instanceof NotFoundError) {
      notFound();
    }
    throw error;
  }

  const uploadWarning =
    typeof resolvedSearchParams.uploadWarning === 'string'
      ? resolvedSearchParams.uploadWarning
      : null;

  return (
    <ProjectEditorForm
      mode="edit"
      categories={categories}
      initialProject={project}
      initialUploadWarning={uploadWarning}
    />
  );
}
