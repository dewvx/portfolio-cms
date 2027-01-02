import { describe, expect, it } from 'vitest';
import { collectUniqueTags, filterWorksProjects } from '@/components/public/works-filter';
import type { ProjectDTO } from '@/server/services/project.service';

function makeProject(
  overrides: Partial<ProjectDTO> & { id: string; title: string; slug: string },
): ProjectDTO {
  return {
    summary: 'Summary',
    contentMarkdown: '',
    coverImageUrl: null,
    videoUrl: null,
    categoryId: 'cat-web',
    category: {
      id: 'cat-web',
      name: 'Web Dev',
      slug: 'web-dev',
      description: '',
      previewImagesJson: '[]',
      sortOrder: 1,
    },
    year: '2026',
    role: 'Developer',
    client: 'Client',
    tags: [],
    links: [],
    isFeatured: false,
    isPublished: true,
    sortOrder: 1,
    viewCount: 0,
    images: [],
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

describe('works-filter helpers', () => {
  const sampleProjects: ProjectDTO[] = [
    makeProject({
      id: 'p-2',
      title: 'CHiQ Warranty Portal',
      slug: 'chiq-warranty',
      summary: 'Full-stack warranty registration platform',
      role: 'Full-Stack Developer',
      client: 'CHiQ Thailand',
      categoryId: 'cat-web',
      tags: ['Next.js', 'TypeScript', 'prisma'],
      sortOrder: 2,
    }),
    makeProject({
      id: 'p-1',
      title: 'Brand Poster Series',
      slug: 'brand-poster',
      summary: 'Visual identity campaign',
      role: 'Graphic Designer',
      client: 'Cafe Studio',
      categoryId: 'cat-design',
      category: {
        id: 'cat-design',
        name: 'Graphic Design',
        slug: 'graphic-design',
        description: '',
        previewImagesJson: '[]',
        sortOrder: 2,
      },
      tags: ['Figma', 'next.js', 'Branding'],
      sortOrder: 1,
    }),
    makeProject({
      id: 'p-3',
      title: 'Analytics Dashboard',
      slug: 'analytics-dashboard',
      summary: 'Internal BI reporting tool',
      categoryId: 'cat-web',
      tags: ['Next.js', 'Prisma', 'PRISMA'],
      sortOrder: 3,
    }),
  ];

  it('collects unique tags case-insensitively and sorts by count desc then alphabetically', () => {
    const tags = collectUniqueTags(sampleProjects);
    expect(tags).toEqual([
      { tag: 'Next.js', count: 3 },
      { tag: 'prisma', count: 2 },
      { tag: 'Branding', count: 1 },
      { tag: 'Figma', count: 1 },
      { tag: 'TypeScript', count: 1 },
    ]);
  });

  it('filters by category, tag, and search query while preserving strict sortOrder', () => {
    expect(filterWorksProjects(sampleProjects, {}).map((p) => p.id)).toEqual(['p-1', 'p-2', 'p-3']);
    expect(
      filterWorksProjects(sampleProjects, { categoryId: 'cat-web' }).map((p) => p.id),
    ).toEqual(['p-2', 'p-3']);
    expect(filterWorksProjects(sampleProjects, { tag: 'PRISMA' }).map((p) => p.id)).toEqual([
      'p-2',
      'p-3',
    ]);
    expect(filterWorksProjects(sampleProjects, { query: 'chiq' }).map((p) => p.id)).toEqual([
      'p-2',
    ]);
    expect(
      filterWorksProjects(sampleProjects, {
        categoryId: 'cat-web',
        tag: 'next.js',
        query: 'dashboard',
      }).map((p) => p.id),
    ).toEqual(['p-3']);
    expect(filterWorksProjects(sampleProjects, { query: 'figma' }).map((p) => p.id)).toEqual([
      'p-1',
    ]);
  });
});
