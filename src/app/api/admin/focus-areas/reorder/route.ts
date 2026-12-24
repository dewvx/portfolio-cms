import { NextResponse } from 'next/server';
import { requireAdmin } from '@/server/auth/session';
import { handleApiError, readJsonBody, reorderSchema } from '@/server/lib/http';
import { reorderFocusAreas } from '@/server/services/profile.service';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin();
    const parsed = reorderSchema.parse(await readJsonBody(request));
    await reorderFocusAreas(parsed.orderedIds);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
