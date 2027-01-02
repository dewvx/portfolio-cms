import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/auth/session';
import { handleApiError, readJsonBody, safeUrlSchema } from '@/server/lib/http';
import { createCategory, listCategoriesWithMeta } from '@/server/services/category.service';

const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required'),
  slug: z.string().optional(),
  description: z.string().optional(),
  previewImages: z.array(safeUrlSchema).max(6).optional(),
});

export async function GET(): Promise<NextResponse> {
  try {
    await requireAdmin();
    const categories = await listCategoriesWithMeta();
    return NextResponse.json(categories);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin();
    const parsed = createCategorySchema.parse(await readJsonBody(request));
    const created = await createCategory(parsed);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
