import { Prisma, type PrismaClient } from '@prisma/client';
import { prisma } from '../db/prisma';
import { ConflictError, NotFoundError, ValidationError } from '../lib/errors';
import { deleteIfUnreferenced, extractStorageKeyFromUrl } from '../storage/cleanup';
import { storage } from '../storage/local-disk';
import type { StorageAdapter } from '../storage/types';

export type ServiceDeps = {
  db?: PrismaClient;
  adapter?: StorageAdapter;
};

export function resolveDb(deps?: ServiceDeps): PrismaClient {
  return deps?.db ?? prisma;
}

export function resolveAdapter(deps?: ServiceDeps): StorageAdapter {
  return deps?.adapter ?? storage;
}

export function mapPrismaError(
  error: unknown,
  messages?: { conflict?: string; notFound?: string },
): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      throw new ConflictError(messages?.conflict ?? 'A record with this unique value already exists');
    }
    if (error.code === 'P2025') {
      throw new NotFoundError(messages?.notFound ?? 'Requested record not found');
    }
  }
  throw error;
}

export function assertUniqueIds(orderedIds: string[], label: string): void {
  if (new Set(orderedIds).size !== orderedIds.length) {
    throw new ValidationError(`Duplicate ${label} IDs are not allowed when reordering`);
  }
}

export async function cleanupMediaUrl(
  url: string | null | undefined,
  db: PrismaClient,
  adapter: StorageAdapter,
): Promise<boolean> {
  const storageKey = extractStorageKeyFromUrl(url);
  if (!storageKey) {
    return false;
  }
  return deleteIfUnreferenced(storageKey, db, adapter);
}

export function normalizeOptionalText(value: string | null | undefined): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function listPublishedProjectSlugs(db: PrismaClient): Promise<string[]> {
  const rows = await db.project.findMany({
    where: { isPublished: true },
    select: { slug: true },
  });
  return rows.map((row) => row.slug);
}
