export type AllowedImageExt = 'jpg' | 'jpeg' | 'png' | 'webp' | 'gif';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const SAFE_MEDIA_FILENAME_REGEX = /^[a-z0-9][a-z0-9-]*\.(jpg|jpeg|png|webp|gif)$/;

export const MIME_BY_EXT: Record<AllowedImageExt, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

export type StoredFile = {
  storageKey: string;
  url: string;
  mime: string;
  size: number;
};

export type StorageAdapter = {
  save(buffer: Buffer, ext: AllowedImageExt): Promise<StoredFile>;
  read(storageKey: string): Promise<Buffer | null>;
  delete(storageKey: string): Promise<void>;
};
