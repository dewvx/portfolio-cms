import type { PrismaClient } from '@prisma/client';
import { prisma } from '../db/prisma';
import { storage } from './local-disk';
import { SAFE_MEDIA_FILENAME_REGEX, type StorageAdapter } from './types';

const MEDIA_URL_PREFIX = '/api/media/';

export function extractStorageKeyFromUrl(url: string | null | undefined): string | null {
  if (!url || !url.startsWith(MEDIA_URL_PREFIX)) {
    return null;
  }

  const candidate = url.slice(MEDIA_URL_PREFIX.length);
  return SAFE_MEDIA_FILENAME_REGEX.test(candidate) ? candidate : null;
}

export async function isStorageKeyReferenced(
  storageKey: string,
  db: PrismaClient = prisma,
): Promise<boolean> {
  const mediaUrl = `${MEDIA_URL_PREFIX}${storageKey}`;

  const [siteProfile, focusArea, category, showcaseSlide, project, projectImage] = await Promise.all([
    db.siteProfile.findFirst({
      where: {
        OR: [
          { profileImageUrl: mediaUrl },
          { contactQrImageUrl: mediaUrl },
          { ogImageUrl: mediaUrl },
          { resumeUrl: mediaUrl },
          { allFolderPreviewImagesJson: { contains: storageKey } },
        ],
      },
      select: { id: true },
    }),
    db.focusArea.findFirst({
      where: { imageUrl: mediaUrl },
      select: { id: true },
    }),
    db.category.findFirst({
      where: { previewImagesJson: { contains: storageKey } },
      select: { id: true },
    }),
    db.showcaseSlide.findFirst({
      where: { imageUrl: mediaUrl },
      select: { id: true },
    }),
    db.project.findFirst({
      where: {
        OR: [
          { coverImageUrl: mediaUrl },
          { contentMarkdown: { contains: storageKey } },
        ],
      },
      select: { id: true },
    }),
    db.projectImage.findFirst({
      where: { storageKey },
      select: { id: true },
    }),
  ]);

  return Boolean(siteProfile || focusArea || category || showcaseSlide || project || projectImage);
}

export async function deleteIfUnreferenced(
  storageKey: string,
  db: PrismaClient = prisma,
  adapter: StorageAdapter = storage,
): Promise<boolean> {
  if (await isStorageKeyReferenced(storageKey, db)) {
    return false;
  }

  await adapter.delete(storageKey);
  return true;
}
