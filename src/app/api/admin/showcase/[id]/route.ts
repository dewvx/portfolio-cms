import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/auth/session';
import {
  handleApiError,
  optionalSafeUrlSchema,
  readJsonBody,
  safeUrlSchema,
} from '@/server/lib/http';
import { deleteShowcaseSlide, updateShowcaseSlide } from '@/server/services/showcase.service';

const updateShowcaseSlideSchema = z.object({
  title: z.string().trim().min(1, 'Slide title cannot be empty').optional(),
  subtitle: z.string().optional(),
  imageUrl: safeUrlSchema.optional(),
  linkUrl: optionalSafeUrlSchema,
  isVisible: z.boolean().optional(),
});

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const parsed = updateShowcaseSlideSchema.parse(await readJsonBody(request));
    const updated = await updateShowcaseSlide(id, parsed);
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
    const result = await deleteShowcaseSlide(id);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
