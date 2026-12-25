import type { ProjectDTO } from '@/server/services/project.service';

export type TagCount = {
  tag: string;
  count: number;
};

export type WorksFilterOptions = {
  categoryId?: string | null;
  tag?: string | null;
  query?: string;
};

export function collectUniqueTags(projects: ProjectDTO[]): TagCount[] {
  const counts = new Map<string, TagCount>();

  for (const project of projects) {
    const seenInProject = new Set<string>();
    for (const rawTag of project.tags) {
      const label = rawTag.trim();
      if (!label) {
        continue;
      }
      const key = label.toLowerCase();
      if (seenInProject.has(key)) {
        continue;
      }
      seenInProject.add(key);

      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { tag: label, count: 1 });
      }
    }
  }

  return Array.from(counts.values()).sort((a, b) => {
    if (b.count !== a.count) {
      return b.count - a.count;
    }
    return a.tag.localeCompare(b.tag, 'en', { sensitivity: 'base' });
  });
}

export function filterWorksProjects(
  projects: ProjectDTO[],
  filters: WorksFilterOptions,
): ProjectDTO[] {
  const sorted = [...projects].sort((a, b) => a.sortOrder - b.sortOrder);
  const categoryId = filters.categoryId?.trim() || null;
  const tagKey = filters.tag?.trim().toLowerCase() || null;
  const queryKey = filters.query?.trim().toLowerCase() || '';

  return sorted.filter((project) => {
    if (categoryId && project.categoryId !== categoryId) {
      return false;
    }

    if (tagKey && !project.tags.some((t) => t.trim().toLowerCase() === tagKey)) {
      return false;
    }

    if (queryKey) {
      const haystack = [
        project.title,
        project.summary,
        project.role,
        project.client,
        project.year,
        project.category?.name ?? '',
        ...project.tags,
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(queryKey)) {
        return false;
      }
    }

    return true;
  });
}
