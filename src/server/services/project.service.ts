import type { Category, Prisma, ProjectImage } from '@prisma/client';
import { NotFoundError, ValidationError } from '../lib/errors';
import { type ExternalLink, parseExternalLinks, parseStringArray } from '../lib/json-fields';
import { revalidatePortfolio } from '../lib/revalidate';
import { generateSlug, isValidSlug } from '../lib/slug';
import { isSupportedVideoUrl } from '../lib/video-embed';
import { deleteIfUnreferenced, extractStorageKeyFromUrl } from '../storage/cleanup';
import { validateImageBuffer } from '../storage/validate-image';
import {
  assertUniqueIds,
  cleanupMediaUrl,
  listPublishedProjectSlugs,
  mapPrismaError,
  normalizeOptionalText,
  resolveAdapter,
  resolveDb,
  type ServiceDeps,
} from './shared';

export const PROJECT_INCLUDE = {
  category: true,
  images: { orderBy: { sortOrder: 'asc' as const } },
} satisfies Prisma.ProjectInclude;

export type ProjectWithRelations = Prisma.ProjectGetPayload<{
  include: typeof PROJECT_INCLUDE;
}>;

export type ProjectDTO = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  contentMarkdown: string;
  coverImageUrl: string | null;
  videoUrl: string | null;
  categoryId: string | null;
  category: Category | null;
  year: string;
  role: string;
  client: string;
  tags: string[];
  links: ExternalLink[];
  isFeatured: boolean;
  isPublished: boolean;
  sortOrder: number;
  viewCount: number;
  images: ProjectImage[];
  createdAt: Date;
  updatedAt: Date;
};

export type FolderPreviewItem = {
  id: string;
  title: string;
  slug: string;
  imageUrl: string;
};

export type FolderPreviewCandidate = {
  id: string;
  title: string;
  slug: string;
  coverImageUrl: string | null;
  isFeatured: boolean;
  sortOrder: number;
  images?: { imageUrl: string }[];
};

export type AdjacentProject = {
  id: string;
  title: string;
  slug: string;
  coverImageUrl: string | null;
};

export type AdminProjectFilters = {
  q?: string;
  categoryId?: string;
  status?: 'all' | 'published' | 'draft';
};

export type CreateProjectInput = {
  title: string;
  slug?: string;
  summary: string;
  contentMarkdown?: string;
  coverImageUrl?: string | null;
  videoUrl?: string | null;
  categoryId?: string | null;
  year?: string;
  role?: string;
  client?: string;
  tags?: string[];
  links?: ExternalLink[];
  isFeatured?: boolean;
  isPublished?: boolean;
};

export type UpdateProjectInput = Partial<CreateProjectInput>;

export type ProjectImageUploadInput = {
  buffer: Buffer;
  mime: string;
  caption?: string;
};

export function toProjectDTO(record: ProjectWithRelations): ProjectDTO {
  const { tagsJson, linksJson, ...rest } = record;
  return {
    ...rest,
    tags: parseStringArray(tagsJson),
    links: parseExternalLinks(linksJson),
  };
}

export function selectFolderPreviews(
  projects: FolderPreviewCandidate[],
  limit = 3,
): FolderPreviewItem[] {
  if (limit <= 0) {
    return [];
  }

  const sorted = [...projects].sort((a, b) => {
    const featuredDiff = Number(b.isFeatured) - Number(a.isFeatured);
    if (featuredDiff !== 0) {
      return featuredDiff;
    }
    return a.sortOrder - b.sortOrder;
  });

  const previews: FolderPreviewItem[] = [];
  for (const project of sorted) {
    const imageUrl = project.coverImageUrl || project.images?.[0]?.imageUrl || null;
    if (!imageUrl) {
      continue;
    }
    previews.push({
      id: project.id,
      title: project.title,
      slug: project.slug,
      imageUrl,
    });
    if (previews.length >= limit) {
      break;
    }
  }

  return previews;
}

export async function listAdminProjects(
  filters?: AdminProjectFilters,
  deps?: ServiceDeps,
): Promise<ProjectDTO[]> {
  const db = resolveDb(deps);
  const where: Prisma.ProjectWhereInput = {};

  if (filters?.status === 'published') {
    where.isPublished = true;
  } else if (filters?.status === 'draft') {
    where.isPublished = false;
  }

  if (filters?.categoryId) {
    if (filters.categoryId === 'uncategorized') {
      where.categoryId = null;
    } else if (filters.categoryId !== 'all') {
      where.categoryId = filters.categoryId;
    }
  }

  const query = filters?.q?.trim();
  if (query) {
    where.OR = [
      { title: { contains: query } },
      { summary: { contains: query } },
      { slug: { contains: query } },
      { client: { contains: query } },
      { role: { contains: query } },
    ];
  }

  const rows = await db.project.findMany({
    where,
    orderBy: { sortOrder: 'asc' },
    include: PROJECT_INCLUDE,
  });

  return rows.map(toProjectDTO);
}

export async function getAdminProjectById(id: string, deps?: ServiceDeps): Promise<ProjectDTO> {
  const db = resolveDb(deps);
  const project = await db.project.findUnique({
    where: { id },
    include: PROJECT_INCLUDE,
  });

  if (!project) {
    throw new NotFoundError('Project not found');
  }

  return toProjectDTO(project);
}

export async function getPublicProjectBySlug(
  slug: string,
  options?: { includeDrafts?: boolean },
  deps?: ServiceDeps,
): Promise<{
  project: ProjectDTO;
  prevProject: AdjacentProject | null;
  nextProject: AdjacentProject | null;
} | null> {
  const db = resolveDb(deps);
  const project = await db.project.findUnique({
    where: { slug },
    include: PROJECT_INCLUDE,
  });

  if (!project) {
    return null;
  }

  if (!project.isPublished && !options?.includeDrafts) {
    return null;
  }

  const published = await db.project.findMany({
    where: { isPublished: true },
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true,
      title: true,
      slug: true,
      coverImageUrl: true,
    },
  });

  const index = published.findIndex((item) => item.id === project.id);
  const prevProject = index > 0 ? published[index - 1] : null;
  const nextProject = index >= 0 && index < published.length - 1 ? published[index + 1] : null;

  return {
    project: toProjectDTO(project),
    prevProject,
    nextProject,
  };
}

export async function incrementProjectView(
  slug: string,
  deps?: ServiceDeps,
): Promise<{ viewCount: number } | null> {
  const db = resolveDb(deps);
  const project = await db.project.findFirst({
    where: { slug, isPublished: true },
    select: { id: true },
  });
  if (!project) {
    return null;
  }

  return db.project.update({
    where: { id: project.id },
    data: { viewCount: { increment: 1 } },
    select: { viewCount: true },
  });
}

export async function createProject(
  input: CreateProjectInput,
  deps?: ServiceDeps,
): Promise<ProjectDTO> {
  const db = resolveDb(deps);
  const title = input.title.trim();
  if (!title) {
    throw new ValidationError('Project title is required');
  }

  let slug: string;
  if (input.slug !== undefined && input.slug.trim() !== '') {
    slug = input.slug.trim();
    if (!isValidSlug(slug)) {
      throw new ValidationError('Project slug must be lowercase ASCII letters, numbers, and hyphens');
    }
  } else {
    slug = generateSlug(title, 'work');
  }

  const categoryId = normalizeOptionalText(input.categoryId);
  if (categoryId) {
    const category = await db.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new ValidationError('Selected category does not exist');
    }
  }

  const videoUrl = normalizeOptionalText(input.videoUrl);
  if (videoUrl && !isSupportedVideoUrl(videoUrl)) {
    throw new ValidationError('Video URL must be a valid YouTube, TikTok, or Instagram Reels link');
  }

  const maxSort = await db.project.aggregate({ _max: { sortOrder: true } });
  const sortOrder = (maxSort._max.sortOrder ?? 0) + 1;

  try {
    const created = await db.project.create({
      data: {
        title,
        slug,
        summary: input.summary,
        contentMarkdown: input.contentMarkdown ?? '',
        coverImageUrl: normalizeOptionalText(input.coverImageUrl),
        videoUrl,
        categoryId,
        year: input.year ?? '',
        role: input.role ?? '',
        client: input.client ?? '',
        tagsJson: JSON.stringify(input.tags ?? []),
        linksJson: JSON.stringify(input.links ?? []),
        isFeatured: input.isFeatured ?? false,
        isPublished: input.isPublished ?? false,
        sortOrder,
      },
      include: PROJECT_INCLUDE,
    });
    const slugs = created.isPublished
      ? Array.from(new Set([created.slug, ...(await listPublishedProjectSlugs(db))]))
      : [created.slug];
    revalidatePortfolio(slugs);
    return toProjectDTO(created);
  } catch (err) {
    mapPrismaError(err, { conflict: 'A project with this slug already exists' });
  }
}

export async function updateProject(
  id: string,
  input: UpdateProjectInput,
  deps?: ServiceDeps,
): Promise<ProjectDTO> {
  const db = resolveDb(deps);
  const adapter = resolveAdapter(deps);

  const existing = await db.project.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      title: true,
      coverImageUrl: true,
      isPublished: true,
    },
  });
  if (!existing) {
    throw new NotFoundError('Project not found');
  }

  const data: Prisma.ProjectUncheckedUpdateInput = {};

  if (input.title !== undefined) {
    const title = input.title.trim();
    if (!title) {
      throw new ValidationError('Project title cannot be empty');
    }
    data.title = title;
  }

  if (input.slug !== undefined) {
    const slug = input.slug.trim();
    if (!slug || !isValidSlug(slug)) {
      throw new ValidationError('Project slug must be lowercase ASCII letters, numbers, and hyphens');
    }
    data.slug = slug;
  }

  if (input.summary !== undefined) {
    data.summary = input.summary;
  }
  if (input.contentMarkdown !== undefined) {
    data.contentMarkdown = input.contentMarkdown;
  }
  if (input.coverImageUrl !== undefined) {
    data.coverImageUrl = normalizeOptionalText(input.coverImageUrl);
  }
  if (input.videoUrl !== undefined) {
    const videoUrl = normalizeOptionalText(input.videoUrl);
    if (videoUrl && !isSupportedVideoUrl(videoUrl)) {
      throw new ValidationError('Video URL must be a valid YouTube, TikTok, or Instagram Reels link');
    }
    data.videoUrl = videoUrl;
  }
  if (input.categoryId !== undefined) {
    const categoryId = normalizeOptionalText(input.categoryId);
    if (categoryId) {
      const category = await db.category.findUnique({
        where: { id: categoryId },
        select: { id: true },
      });
      if (!category) {
        throw new ValidationError('Selected category does not exist');
      }
    }
    data.categoryId = categoryId;
  }
  if (input.year !== undefined) {
    data.year = input.year;
  }
  if (input.role !== undefined) {
    data.role = input.role;
  }
  if (input.client !== undefined) {
    data.client = input.client;
  }
  if (input.tags !== undefined) {
    data.tagsJson = JSON.stringify(input.tags);
  }
  if (input.links !== undefined) {
    data.linksJson = JSON.stringify(input.links);
  }
  if (input.isFeatured !== undefined) {
    data.isFeatured = input.isFeatured;
  }
  if (input.isPublished !== undefined) {
    data.isPublished = input.isPublished;
  }

  let updated: ProjectWithRelations;
  try {
    updated = await db.project.update({
      where: { id },
      data,
      include: PROJECT_INCLUDE,
    });
  } catch (err) {
    mapPrismaError(err, {
      conflict: 'A project with this slug already exists',
      notFound: 'Project not found',
    });
  }

  if (
    input.coverImageUrl !== undefined &&
    existing.coverImageUrl &&
    existing.coverImageUrl !== updated.coverImageUrl
  ) {
    await cleanupMediaUrl(existing.coverImageUrl, db, adapter);
  }

  const affectsPublishedNeighbors =
    existing.isPublished !== updated.isPublished ||
    (updated.isPublished &&
      (existing.slug !== updated.slug ||
        existing.title !== updated.title ||
        existing.coverImageUrl !== updated.coverImageUrl));
  const slugs = affectsPublishedNeighbors
    ? Array.from(new Set([existing.slug, updated.slug, ...(await listPublishedProjectSlugs(db))]))
    : Array.from(new Set([existing.slug, updated.slug]));
  revalidatePortfolio(slugs);
  return toProjectDTO(updated);
}

export async function deleteProject(
  id: string,
  deps?: ServiceDeps,
): Promise<{ deletedId: string; slug: string }> {
  const db = resolveDb(deps);
  const adapter = resolveAdapter(deps);

  const existing = await db.project.findUnique({
    where: { id },
    include: { images: { select: { storageKey: true } } },
  });
  if (!existing) {
    throw new NotFoundError('Project not found');
  }

  const candidateKeys = new Set<string>();
  const coverKey = extractStorageKeyFromUrl(existing.coverImageUrl);
  if (coverKey) {
    candidateKeys.add(coverKey);
  }
  for (const image of existing.images) {
    candidateKeys.add(image.storageKey);
  }

  try {
    await db.project.delete({ where: { id } });
  } catch (err) {
    mapPrismaError(err, { notFound: 'Project not found' });
  }

  for (const key of candidateKeys) {
    await deleteIfUnreferenced(key, db, adapter);
  }

  const slugs = existing.isPublished
    ? Array.from(new Set([existing.slug, ...(await listPublishedProjectSlugs(db))]))
    : [existing.slug];
  revalidatePortfolio(slugs);
  return { deletedId: id, slug: existing.slug };
}

export async function reorderProjects(orderedIds: string[], deps?: ServiceDeps): Promise<void> {
  const db = resolveDb(deps);
  assertUniqueIds(orderedIds, 'project');
  if (orderedIds.length === 0) {
    return;
  }

  try {
    await db.$transaction(
      orderedIds.map((id, index) =>
        db.project.update({
          where: { id },
          data: { sortOrder: index + 1 },
        }),
      ),
    );
    revalidatePortfolio(await listPublishedProjectSlugs(db));
  } catch (err) {
    mapPrismaError(err, { notFound: 'One or more projects were not found' });
  }
}

export async function addProjectImages(
  projectId: string,
  files: ProjectImageUploadInput[],
  deps?: ServiceDeps,
): Promise<ProjectImage[]> {
  const db = resolveDb(deps);
  const adapter = resolveAdapter(deps);

  const project = await db.project.findUnique({
    where: { id: projectId },
    select: { id: true, slug: true },
  });
  if (!project) {
    throw new NotFoundError('Project not found');
  }

  if (files.length === 0) {
    return [];
  }

  // Validate every uploaded buffer before writing any file to storage.
  const validated = files.map((file) => ({
    file,
    detected: validateImageBuffer(file.buffer, file.mime),
  }));

  const saved: { storedUrl: string; storageKey: string; caption: string }[] = [];
  try {
    for (const item of validated) {
      const stored = await adapter.save(item.file.buffer, item.detected.ext);
      saved.push({
        storedUrl: stored.url,
        storageKey: stored.storageKey,
        caption: item.file.caption ?? '',
      });
    }

    const maxSort = await db.projectImage.aggregate({
      where: { projectId },
      _max: { sortOrder: true },
    });
    const startOrder = maxSort._max.sortOrder ?? 0;

    const created = await db.$transaction(
      saved.map((item, index) =>
        db.projectImage.create({
          data: {
            projectId,
            imageUrl: item.storedUrl,
            storageKey: item.storageKey,
            caption: item.caption,
            sortOrder: startOrder + index + 1,
          },
        }),
      ),
    );

    revalidatePortfolio([project.slug]);
    return created;
  } catch (err) {
    await Promise.all(saved.map((item) => adapter.delete(item.storageKey).catch(() => {})));
    mapPrismaError(err, { notFound: 'Project not found' });
  }
}

export async function updateProjectImage(
  projectId: string,
  imageId: string,
  input: { caption: string },
  deps?: ServiceDeps,
): Promise<ProjectImage> {
  const db = resolveDb(deps);

  const existing = await db.projectImage.findFirst({
    where: { id: imageId, projectId },
    include: { project: { select: { slug: true } } },
  });
  if (!existing) {
    throw new NotFoundError('Project image not found');
  }

  const updated = await db.projectImage.update({
    where: { id: imageId },
    data: { caption: input.caption },
  });
  revalidatePortfolio([existing.project.slug]);
  return updated;
}

export async function deleteProjectImage(
  projectId: string,
  imageId: string,
  deps?: ServiceDeps,
): Promise<{ deletedId: string }> {
  const db = resolveDb(deps);
  const adapter = resolveAdapter(deps);

  const existing = await db.projectImage.findFirst({
    where: { id: imageId, projectId },
    include: { project: { select: { slug: true } } },
  });
  if (!existing) {
    throw new NotFoundError('Project image not found');
  }

  await db.projectImage.delete({ where: { id: imageId } });
  await deleteIfUnreferenced(existing.storageKey, db, adapter);

  revalidatePortfolio([existing.project.slug]);
  return { deletedId: imageId };
}

export async function setProjectCoverFromGallery(
  projectId: string,
  imageId: string,
  deps?: ServiceDeps,
): Promise<ProjectDTO> {
  const db = resolveDb(deps);
  const adapter = resolveAdapter(deps);

  const image = await db.projectImage.findFirst({
    where: { id: imageId, projectId },
    include: {
      project: { select: { id: true, slug: true, coverImageUrl: true } },
    },
  });
  if (!image) {
    throw new NotFoundError('Project image not found');
  }

  const updated = await db.project.update({
    where: { id: projectId },
    data: { coverImageUrl: image.imageUrl },
    include: PROJECT_INCLUDE,
  });

  if (image.project.coverImageUrl && image.project.coverImageUrl !== image.imageUrl) {
    await cleanupMediaUrl(image.project.coverImageUrl, db, adapter);
  }

  revalidatePortfolio([image.project.slug]);
  return toProjectDTO(updated);
}

export async function reorderProjectImages(
  projectId: string,
  orderedIds: string[],
  deps?: ServiceDeps,
): Promise<void> {
  const db = resolveDb(deps);
  assertUniqueIds(orderedIds, 'project image');

  const project = await db.project.findUnique({
    where: { id: projectId },
    select: { id: true, slug: true },
  });
  if (!project) {
    throw new NotFoundError('Project not found');
  }

  if (orderedIds.length === 0) {
    return;
  }

  try {
    await db.$transaction(
      orderedIds.map((id, index) =>
        db.projectImage.update({
          where: { id, projectId },
          data: { sortOrder: index + 1 },
        }),
      ),
    );
    revalidatePortfolio([project.slug]);
  } catch (err) {
    mapPrismaError(err, { notFound: 'One or more project images were not found' });
  }
}
