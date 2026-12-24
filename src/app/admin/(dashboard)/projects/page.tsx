import { ProjectsManager } from '@/components/admin/ProjectsManager';
import { listCategoriesWithMeta } from '@/server/services/category.service';
import { listAdminProjects } from '@/server/services/project.service';

export const dynamic = 'force-dynamic';

export default async function AdminProjectsPage() {
  const [projects, categories] = await Promise.all([
    listAdminProjects(),
    listCategoriesWithMeta(),
  ]);

  return <ProjectsManager initialProjects={projects} categories={categories} />;
}
