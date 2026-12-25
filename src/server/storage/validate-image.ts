import { AppError, ValidationError } from '../lib/errors';
import { type AllowedImageExt, IMAGE_MIME_BY_EXT, MAX_UPLOAD_BYTES } from './types';

const ALLOWED_MIMES = new Set<string>(Object.values(IMAGE_MIME_BY_EXT));

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const GIF89A_MAGIC = Buffer.from('GIF89a', 'ascii');
const GIF87A_MAGIC = Buffer.from('GIF87a', 'ascii');
const RIFF_MAGIC = Buffer.from('RIFF', 'ascii');
const WEBP_MAGIC = Buffer.from('WEBP', 'ascii');

function detectImageType(buffer: Buffer): { ext: AllowedImageExt; mime: string } | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }

  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(PNG_MAGIC)) {
    return { ext: 'png', mime: 'image/png' };
  }

  if (
    buffer.length >= 6 &&
    (buffer.subarray(0, 6).equals(GIF89A_MAGIC) || buffer.subarray(0, 6).equals(GIF87A_MAGIC))
  ) {
    return { ext: 'gif', mime: 'image/gif' };
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).equals(RIFF_MAGIC) &&
    buffer.subarray(8, 12).equals(WEBP_MAGIC)
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }

  return null;
}

export function validateImageBuffer(
  buffer: Buffer,
  declaredMime: string,
): { ext: AllowedImageExt; mime: string } {
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new AppError('File exceeds maximum allowed size of 10 MB', 413, 'PAYLOAD_TOO_LARGE');
  }

  if (buffer.length === 0) {
    throw new ValidationError('Uploaded file is empty');
  }

  const normalizedMime = declaredMime.trim().toLowerCase();
  if (!ALLOWED_MIMES.has(normalizedMime)) {
    throw new ValidationError(`Unsupported image MIME type: ${declaredMime}`);
  }

  const detected = detectImageType(buffer);
  if (!detected) {
    throw new ValidationError('File content does not match any allowed raster image format');
  }

  if (detected.mime !== normalizedMime) {
    throw new ValidationError(
      `Declared MIME type (${normalizedMime}) does not match detected image type (${detected.mime})`,
    );
  }

  return detected;
}
