import type { Prisma, ShowcaseSlide } from '@prisma/client';
import { NotFoundError, ValidationError } from '../lib/errors';
import { revalidatePortfolio } from '../lib/revalidate';
import {
  normalizeShowcaseLayout,
  SHOWCASE_LAYOUTS,
  type ShowcaseLayout,
} from '../lib/showcase-layout';
import {
  assertUniqueIds,
  cleanupMediaUrl,
  mapPrismaError,
  normalizeOptionalText,
  resolveAdapter,
  resolveDb,
  type ServiceDeps,
} from './shared';

export { normalizeShowcaseLayout, SHOWCASE_LAYOUTS, type ShowcaseLayout };

export type ShowcaseSlideInput = {
  title: string;
  subtitle?: string;
  imageUrl: string;
  linkUrl?: string | null;
  isVisible?: boolean;
};

export async function listShowcaseSlides(deps?: ServiceDeps): Promise<ShowcaseSlide[]> {
  const db = resolveDb(deps);
  return db.showcaseSlide.findMany({
    orderBy: { sortOrder: 'asc' },
  });
}

export async function createShowcaseSlide(
  input: ShowcaseSlideInput,
  deps?: ServiceDeps,
): Promise<ShowcaseSlide> {
  const db = resolveDb(deps);
  const title = input.title.trim();
  const imageUrl = input.imageUrl.trim();
  if (!title) {
    throw new ValidationError('Slide title is required');
  }
  if (!imageUrl) {
    throw new ValidationError('Slide image URL is required');
  }

  const maxSort = await db.showcaseSlide.aggregate({ _max: { sortOrder: true } });
  const created = await db.showcaseSlide.create({
    data: {
      title,
      subtitle: input.subtitle?.trim() ?? '',
      imageUrl,
      linkUrl: normalizeOptionalText(input.linkUrl),
      isVisible: input.isVisible ?? true,
      sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
    },
  });
  revalidatePortfolio();
  return created;
}

export async function updateShowcaseSlide(
  id: string,
  input: Partial<ShowcaseSlideInput>,
  deps?: ServiceDeps,
): Promise<ShowcaseSlide> {
  const db = resolveDb(deps);
  const adapter = resolveAdapter(deps);

  const existing = await db.showcaseSlide.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Showcase slide not found');
  }

  const data: Prisma.ShowcaseSlideUpdateInput = {};
  if (input.title !== undefined) {
    const title = input.title.trim();
    if (!title) {
      throw new ValidationError('Slide title cannot be empty');
    }
    data.title = title;
  }
  if (input.subtitle !== undefined) {
    data.subtitle = input.subtitle.trim();
  }
  if (input.imageUrl !== undefined) {
    const imageUrl = input.imageUrl.trim();
    if (!imageUrl) {
      throw new ValidationError('Slide image URL cannot be empty');
    }
    data.imageUrl = imageUrl;
  }
  if (input.linkUrl !== undefined) {
    data.linkUrl = normalizeOptionalText(input.linkUrl);
  }
  if (input.isVisible !== undefined) {
    data.isVisible = input.isVisible;
  }

  const updated = await db.showcaseSlide.update({ where: { id }, data });

  if (input.imageUrl !== undefined && existing.imageUrl && existing.imageUrl !== updated.imageUrl) {
    await cleanupMediaUrl(existing.imageUrl, db, adapter);
  }

  revalidatePortfolio();
  return updated;
}

export async function deleteShowcaseSlide(
  id: string,
  deps?: ServiceDeps,
): Promise<{ deletedId: string }> {
  const db = resolveDb(deps);
  const adapter = resolveAdapter(deps);

  const existing = await db.showcaseSlide.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Showcase slide not found');
  }

  await db.showcaseSlide.delete({ where: { id } });
  await cleanupMediaUrl(existing.imageUrl, db, adapter);

  revalidatePortfolio();
  return { deletedId: id };
}

export async function reorderShowcaseSlides(
  orderedIds: string[],
  deps?: ServiceDeps,
): Promise<void> {
  const db = resolveDb(deps);
  assertUniqueIds(orderedIds, 'showcase slide');
  if (orderedIds.length === 0) return;

  try {
    await db.$transaction(
      orderedIds.map((id, index) =>
        db.showcaseSlide.update({ where: { id }, data: { sortOrder: index + 1 } }),
      ),
    );
    revalidatePortfolio();
  } catch (err) {
    mapPrismaError(err, { notFound: 'One or more showcase slides were not found' });
  }
}
