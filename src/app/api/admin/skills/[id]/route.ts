import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/auth/session';
import { handleApiError, readJsonBody } from '@/server/lib/http';
import { deleteSkillItem, updateSkillItem } from '@/server/services/profile.service';

const updateSkillSchema = z.object({
  name: z.string().trim().min(1, 'Name cannot be empty').optional(),
  group: z.string().trim().min(1, 'Group cannot be empty').optional(),
});

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const parsed = updateSkillSchema.parse(await readJsonBody(request));
    const updated = await updateSkillItem(id, parsed);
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
    const result = await deleteSkillItem(id);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
