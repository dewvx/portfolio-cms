import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ValidationError } from '../lib/errors';
import {
  type AllowedMediaExt,
  MIME_BY_EXT,
  SAFE_MEDIA_FILENAME_REGEX,
  type StorageAdapter,
  type StoredFile,
} from './types';

function resolveSafePath(resolvedBaseDir: string, storageKey: string): string {
  if (!SAFE_MEDIA_FILENAME_REGEX.test(storageKey)) {
    throw new ValidationError('Invalid media filename');
  }

  const targetPath = path.resolve(resolvedBaseDir, storageKey);
  if (!targetPath.startsWith(resolvedBaseDir + path.sep)) {
    throw new ValidationError('Invalid media path');
  }

  return targetPath;
}

export function createLocalDiskStorage(baseDir?: string): StorageAdapter {
  const resolvedBaseDir = path.resolve(
    baseDir || process.env.UPLOAD_DIR || path.join(process.cwd(), 'data', 'uploads'),
  );

  return {
    async save(buffer: Buffer, ext: AllowedMediaExt): Promise<StoredFile> {
      if (!Object.hasOwn(MIME_BY_EXT, ext)) {
        throw new ValidationError(`Unsupported media extension: ${ext}`);
      }

      await fs.mkdir(resolvedBaseDir, { recursive: true });
      const storageKey = `${crypto.randomUUID()}.${ext}`;
      const targetPath = resolveSafePath(resolvedBaseDir, storageKey);
      await fs.writeFile(targetPath, buffer);

      return {
        storageKey,
        url: `/api/media/${storageKey}`,
        mime: MIME_BY_EXT[ext],
        size: buffer.length,
      };
    },

    async read(storageKey: string): Promise<Buffer | null> {
      const targetPath = resolveSafePath(resolvedBaseDir, storageKey);
      try {
        return await fs.readFile(targetPath);
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
          return null;
        }
        throw err;
      }
    },

    async delete(storageKey: string): Promise<void> {
      const targetPath = resolveSafePath(resolvedBaseDir, storageKey);
      try {
        await fs.unlink(targetPath);
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
          throw err;
        }
      }
    },
  };
}

export const storage: StorageAdapter = createLocalDiskStorage();
