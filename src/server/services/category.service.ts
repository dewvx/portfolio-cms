import type { Category } from '@prisma/client';
import { NotFoundError, ValidationError } from '../lib/errors';
import { parseStringArray } from '../lib/json-fields';
import { revalidatePortfolio } from '../lib/revalidate';
import { generateSlug, isValidSlug } from '../lib/slug';
import {
  assertUniqueIds,
  cleanupMediaUrl,
  mapPrismaError,
  resolveAdapter,
  resolveDb,
  type ServiceDeps,
} from './shared';

const MAX_PREVIEW_IMAGES = 6;

export type CategoryWithMeta = Category & {
  _count: {
    projects: number;
  };
  publishedCount: number;
  previewImages: string[];
};

export type CreateCategoryInput = {
  name: string;
  slug?: string;
  description?: string;
  previewImages?: string[];
};

export type UpdateCategoryInput = Partial<{
  name: string;
  slug: string;
  description: string;
  previewImages: string[];
}>;

export function normalizePreviewImages(images?: string[]): string[] {
  if (!images || images.length === 0) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of images) {
    const trimmed = raw.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
    if (result.length >= MAX_PREVIEW_IMAGES) break;
  }
  return result;
}

export async function listCategoriesWithMeta(deps?: ServiceDeps): Promise<CategoryWithMeta[]> {
  const db = resolveDb(deps);
  const rows = await db.category.findMany({
    orderBy: { sortOrder: 'asc' },
    include: {
      _count: { select: { projects: true } },
      projects: {
        where: { isPublished: true },
        select: { id: true },
      },
    },
  });

  return rows.map(({ projects, ...category }) => ({
    ...category,
    publishedCount: projects.length,
    previewImages: parseStringArray(category.previewImagesJson),
  }));
}

export async function createCategory(
  input: CreateCategoryInput,
  deps?: ServiceDeps,
): Promise<Category> {
  const db = resolveDb(deps);
  const name = input.name.trim();
  if (!name) {
    throw new ValidationError('Category name is required');
  }

  let slug: string;
  if (input.slug !== undefined && input.slug.trim() !== '') {
    slug = input.slug.trim();
    if (!isValidSlug(slug)) {
      throw new ValidationError('Category slug must be lowercase ASCII letters, numbers, and hyphens');
    }
    if (slug === 'all') {
      throw new ValidationError("Slug 'all' is reserved");
    }
  } else {
    slug = generateSlug(name, 'category');
    if (slug === 'all') {
      slug = generateSlug('', 'category');
    }
  }

  const maxSort = await db.category.aggregate({ _max: { sortOrder: true } });
  const sortOrder = (maxSort._max.sortOrder ?? 0) + 1;
  const previewImages = normalizePreviewImages(input.previewImages);

  try {
    const created = await db.category.create({
      data: {
        name,
        slug,
        description: input.description ?? '',
        previewImagesJson: JSON.stringify(previewImages),
        sortOrder,
      },
    });
    revalidatePortfolio();
    return created;
  } catch (err) {
    mapPrismaError(err, { conflict: 'A category with this slug already exists' });
  }
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryInput,
  deps?: ServiceDeps,
): Promise<Category> {
  const db = resolveDb(deps);
  const adapter = resolveAdapter(deps);

  const existing = await db.category.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Category not found');
  }

  const data: Partial<Pick<Category, 'name' | 'slug' | 'description' | 'previewImagesJson'>> = {};

  if (input.name !== undefined) {
    const name = input.name.trim();
    if (!name) {
      throw new ValidationError('Category name cannot be empty');
    }
    data.name = name;
  }

  if (input.slug !== undefined) {
    const slug = input.slug.trim();
    if (!slug || !isValidSlug(slug)) {
      throw new ValidationError('Category slug must be lowercase ASCII letters, numbers, and hyphens');
    }
    if (slug === 'all') {
      throw new ValidationError("Slug 'all' is reserved");
    }
    data.slug = slug;
  }

  if (input.description !== undefined) {
    data.description = input.description;
  }

  let removedImages: string[] = [];
  if (input.previewImages !== undefined) {
    const previousImages = parseStringArray(existing.previewImagesJson);
    const nextImages = normalizePreviewImages(input.previewImages);
    const nextSet = new Set(nextImages);
    removedImages = previousImages.filter((url) => !nextSet.has(url));
    data.previewImagesJson = JSON.stringify(nextImages);
  }

  try {
    const updated = await db.category.update({
      where: { id },
      data,
    });
    for (const removedUrl of removedImages) {
      await cleanupMediaUrl(removedUrl, db, adapter);
    }
    const affectedProjects = await db.project.findMany({
      where: { categoryId: id, isPublished: true },
      select: { slug: true },
    });
    revalidatePortfolio(affectedProjects.map((project) => project.slug));
    return updated;
  } catch (err) {
    mapPrismaError(err, {
      conflict: 'A category with this slug already exists',
      notFound: 'Category not found',
    });
  }
}

export async function deleteCategory(
  id: string,
  deps?: ServiceDeps,
): Promise<{ deletedId: string; uncategorizedCount: number }> {
  const db = resolveDb(deps);
  const adapter = resolveAdapter(deps);

  const existing = await db.category.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Category not found');
  }
  const previousImages = parseStringArray(existing.previewImagesJson);

  try {
    const { uncategorizedCount, affectedSlugs } = await db.$transaction(async (tx) => {
      const affectedProjects = await tx.project.findMany({
        where: { categoryId: id },
        select: { slug: true, isPublished: true },
      });
      await tx.category.delete({ where: { id } });
      return {
        uncategorizedCount: affectedProjects.length,
        affectedSlugs: affectedProjects
          .filter((project) => project.isPublished)
          .map((project) => project.slug),
      };
    });
    for (const imageUrl of previousImages) {
      await cleanupMediaUrl(imageUrl, db, adapter);
    }
    revalidatePortfolio(affectedSlugs);
    return { deletedId: id, uncategorizedCount };
  } catch (err) {
    mapPrismaError(err, { notFound: 'Category not found' });
  }
}

export async function reorderCategories(orderedIds: string[], deps?: ServiceDeps): Promise<void> {
  const db = resolveDb(deps);
  assertUniqueIds(orderedIds, 'category');
  if (orderedIds.length === 0) {
    return;
  }

  try {
    await db.$transaction(
      orderedIds.map((id, index) =>
        db.category.update({
          where: { id },
          data: { sortOrder: index + 1 },
        }),
      ),
    );
    revalidatePortfolio();
  } catch (err) {
    mapPrismaError(err, { notFound: 'One or more categories were not found' });
  }
}
