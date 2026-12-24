import { NextResponse } from 'next/server';
import { requireAdmin } from '@/server/auth/session';
import { AppError, ValidationError } from '@/server/lib/errors';
import { handleApiError } from '@/server/lib/http';
import { storage } from '@/server/storage/local-disk';
import { MAX_UPLOAD_BYTES } from '@/server/storage/types';
import { validateImageBuffer } from '@/server/storage/validate-image';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin();

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      throw new ValidationError('File is required');
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      throw new AppError('File exceeds maximum allowed size of 10 MB', 413, 'PAYLOAD_TOO_LARGE');
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = validateImageBuffer(buffer, file.type);
    const stored = await storage.save(buffer, detected.ext);

    return NextResponse.json(
      { url: stored.url, storageKey: stored.storageKey },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
