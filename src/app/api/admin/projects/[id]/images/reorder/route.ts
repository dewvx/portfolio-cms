import { NextResponse } from 'next/server';
import { requireAdmin } from '@/server/auth/session';
import { handleApiError, readJsonBody, reorderSchema } from '@/server/lib/http';
import { reorderProjectImages } from '@/server/services/project.service';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const parsed = reorderSchema.parse(await readJsonBody(request));
    await reorderProjectImages(id, parsed.orderedIds);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
