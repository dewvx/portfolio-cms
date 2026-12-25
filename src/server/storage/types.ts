export type AllowedImageExt = 'jpg' | 'jpeg' | 'png' | 'webp' | 'gif';
export type AllowedDocumentExt = 'pdf';
export type AllowedMediaExt = AllowedImageExt | AllowedDocumentExt;

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const SAFE_MEDIA_FILENAME_REGEX = /^[a-z0-9][a-z0-9-]*\.(jpg|jpeg|png|webp|gif|pdf)$/;

export const IMAGE_MIME_BY_EXT: Record<AllowedImageExt, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

export const MIME_BY_EXT: Record<AllowedMediaExt, string> = {
  ...IMAGE_MIME_BY_EXT,
  pdf: 'application/pdf',
};

export type StoredFile = {
  storageKey: string;
  url: string;
  mime: string;
  size: number;
};

export type StorageAdapter = {
  save(buffer: Buffer, ext: AllowedMediaExt): Promise<StoredFile>;
  read(storageKey: string): Promise<Buffer | null>;
  delete(storageKey: string): Promise<void>;
};
