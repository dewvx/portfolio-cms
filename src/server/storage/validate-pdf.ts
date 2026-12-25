import { AppError, ValidationError } from '../lib/errors';
import { MAX_UPLOAD_BYTES } from './types';

const PDF_MAGIC = Buffer.from('%PDF-', 'ascii');

export function validatePdfBuffer(
  buffer: Buffer,
  declaredMime: string,
): { ext: 'pdf'; mime: 'application/pdf' } {
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new AppError('File exceeds maximum allowed size of 10 MB', 413, 'PAYLOAD_TOO_LARGE');
  }

  if (buffer.length === 0) {
    throw new ValidationError('Uploaded file is empty');
  }

  const normalizedMime = declaredMime.trim().toLowerCase();
  if (normalizedMime !== 'application/pdf') {
    throw new ValidationError(`Unsupported PDF MIME type: ${declaredMime}`);
  }

  if (buffer.length < PDF_MAGIC.length || !buffer.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC)) {
    throw new ValidationError('File content does not match PDF format');
  }

  return { ext: 'pdf', mime: 'application/pdf' };
}
