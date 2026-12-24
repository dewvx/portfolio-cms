import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/auth/session';
import { handleApiError, readJsonBody } from '@/server/lib/http';
import { deleteExperienceItem, updateExperienceItem } from '@/server/services/profile.service';

const updateExperienceSchema = z.object({
  period: z.string().trim().min(1, 'Period cannot be empty').optional(),
  title: z.string().trim().min(1, 'Title cannot be empty').optional(),
  organization: z.string().trim().min(1, 'Organization cannot be empty').optional(),
  description: z.string().optional(),
});

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const parsed = updateExperienceSchema.parse(await readJsonBody(request));
    const updated = await updateExperienceItem(id, parsed);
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
    const result = await deleteExperienceItem(id);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
