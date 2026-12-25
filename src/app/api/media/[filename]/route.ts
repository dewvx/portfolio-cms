import { NextResponse } from 'next/server';
import { storage } from '@/server/storage/local-disk';
import {
  type AllowedMediaExt,
  MIME_BY_EXT,
  SAFE_MEDIA_FILENAME_REGEX,
} from '@/server/storage/types';

export async function GET(
  request: Request,
  context: { params: Promise<{ filename: string }> },
): Promise<NextResponse> {
  const { filename } = await context.params;

  if (!SAFE_MEDIA_FILENAME_REGEX.test(filename)) {
    return new NextResponse('Invalid filename', { status: 400 });
  }

  const buffer = await storage.read(filename);
  if (!buffer) {
    return new NextResponse('Not found', { status: 404 });
  }

  const ext = filename.slice(filename.lastIndexOf('.') + 1) as AllowedMediaExt;
  const contentType = MIME_BY_EXT[ext];
  const headers: Record<string, string> = {
    'Content-Type': contentType,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'public, max-age=31536000, immutable',
  };

  if (ext === 'pdf') {
    const isDownload = new URL(request.url).searchParams.get('download') === '1';
    headers['Content-Disposition'] = isDownload
      ? 'attachment; filename="resume.pdf"'
      : 'inline; filename="resume.pdf"';
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers,
  });
}
