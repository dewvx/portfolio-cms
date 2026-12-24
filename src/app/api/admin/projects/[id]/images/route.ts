import { NextResponse } from 'next/server';
import { requireAdmin } from '@/server/auth/session';
import { AppError, ValidationError } from '@/server/lib/errors';
import { handleApiError } from '@/server/lib/http';
import {
  addProjectImages,
  type ProjectImageUploadInput,
} from '@/server/services/project.service';
import { MAX_UPLOAD_BYTES } from '@/server/storage/types';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const formData = await request.formData();

    const multiFiles = formData.getAll('files');
    const singleFile = formData.get('file');
    const rawEntries = multiFiles.length > 0 ? multiFiles : singleFile !== null ? [singleFile] : [];

    if (rawEntries.length === 0) {
      throw new ValidationError('At least one image file is required');
    }

    const captions = formData.getAll('captions');
    const fallbackCaption = formData.get('caption');

    const uploads: ProjectImageUploadInput[] = [];
    for (let i = 0; i < rawEntries.length; i += 1) {
      const entry = rawEntries[i];
      if (!(entry instanceof File)) {
        throw new ValidationError('Invalid file upload entry');
      }
      if (entry.size > MAX_UPLOAD_BYTES) {
        throw new AppError('File exceeds maximum allowed size of 10 MB', 413, 'PAYLOAD_TOO_LARGE');
      }
      const rawCaption = captions[i] ?? (i === 0 ? fallbackCaption : null);
      uploads.push({
        buffer: Buffer.from(await entry.arrayBuffer()),
        mime: entry.type,
        caption: typeof rawCaption === 'string' ? rawCaption : '',
      });
    }

    const created = await addProjectImages(id, uploads);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
