import { NextResponse } from 'next/server';
import { requireAdmin } from '@/server/auth/session';
import { handleApiError, readJsonBody, reorderSchema } from '@/server/lib/http';
import { reorderCategories } from '@/server/services/category.service';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin();
    const parsed = reorderSchema.parse(await readJsonBody(request));
    await reorderCategories(parsed.orderedIds);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
