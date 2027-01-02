import type { ShowcaseSlide } from '@prisma/client';
import type { ProjectDTO } from '../services/project.service';

export const SHOWCASE_LAYOUTS = ['sphere', 'dome', 'helix', 'tunnel'] as const;
export type ShowcaseLayout = (typeof SHOWCASE_LAYOUTS)[number];

export type OrbisSlideItem = {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  linkUrl: string | null;
};

export function normalizeShowcaseLayout(raw?: string | null): ShowcaseLayout {
  const candidate = raw?.trim().toLowerCase();
  if (candidate && (SHOWCASE_LAYOUTS as readonly string[]).includes(candidate)) {
    return candidate as ShowcaseLayout;
  }
  return 'sphere';
}

export function resolveOrbisItems(
  slides: ShowcaseSlide[],
  projects: ProjectDTO[],
  useProjectsFallback: boolean,
): OrbisSlideItem[] {
  const customVisible = slides
    .filter((slide) => slide.isVisible && slide.imageUrl.trim().length > 0)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((slide) => ({
      id: slide.id,
      title: slide.title,
      subtitle: slide.subtitle,
      imageUrl: slide.imageUrl,
      linkUrl: slide.linkUrl,
    }));

  if (customVisible.length > 0 || !useProjectsFallback) {
    return customVisible;
  }

  const seen = new Set<string>();
  const fallback: OrbisSlideItem[] = [];
  const ordered = [...projects].sort((a, b) => a.sortOrder - b.sortOrder);

  for (const project of ordered) {
    if (project.coverImageUrl && !seen.has(project.coverImageUrl)) {
      seen.add(project.coverImageUrl);
      fallback.push({
        id: `proj-cover-${project.id}`,
        title: project.title,
        subtitle: project.category?.name || project.year || '',
        imageUrl: project.coverImageUrl,
        linkUrl: `/works/${project.slug}`,
      });
    }
    if (fallback.length >= 16) break;

    for (const img of project.images) {
      if (!img.imageUrl || seen.has(img.imageUrl)) continue;
      seen.add(img.imageUrl);
      fallback.push({
        id: `proj-img-${img.id}`,
        title: img.caption || project.title,
        subtitle: project.title,
        imageUrl: img.imageUrl,
        linkUrl: `/works/${project.slug}`,
      });
      if (fallback.length >= 16) break;
    }
    if (fallback.length >= 16) break;
  }

  return fallback;
}
