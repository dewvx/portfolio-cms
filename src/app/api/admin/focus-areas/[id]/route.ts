import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/auth/session';
import { handleApiError, optionalSafeUrlSchema, readJsonBody } from '@/server/lib/http';
import { deleteFocusArea, updateFocusArea } from '@/server/services/profile.service';

const updateFocusAreaSchema = z.object({
  title: z.string().trim().min(1, 'Title cannot be empty').optional(),
  description: z.string().trim().min(1, 'Description cannot be empty').optional(),
  imageUrl: optionalSafeUrlSchema,
  isVisible: z.boolean().optional(),
});

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const parsed = updateFocusAreaSchema.parse(await readJsonBody(request));
    const updated = await updateFocusArea(id, parsed);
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
    const result = await deleteFocusArea(id);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
