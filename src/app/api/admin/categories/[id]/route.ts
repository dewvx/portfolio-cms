import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/auth/session';
import { handleApiError, readJsonBody, safeUrlSchema } from '@/server/lib/http';
import { deleteCategory, updateCategory } from '@/server/services/category.service';

const updateCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name cannot be empty').optional(),
  slug: z.string().optional(),
  description: z.string().optional(),
  previewImages: z.array(safeUrlSchema).max(6).optional(),
});

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const parsed = updateCategorySchema.parse(await readJsonBody(request));
    const updated = await updateCategory(id, parsed);
    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const result = await deleteCategory(id);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
