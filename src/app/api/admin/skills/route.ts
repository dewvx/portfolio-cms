import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/auth/session';
import { handleApiError, readJsonBody } from '@/server/lib/http';
import { createSkillItem, getAdminProfileBundle } from '@/server/services/profile.service';

const createSkillSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  group: z.string().trim().min(1, 'Group is required'),
});

export async function GET(): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { skills } = await getAdminProfileBundle();
    return NextResponse.json(skills);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin();
    const parsed = createSkillSchema.parse(await readJsonBody(request));
    const created = await createSkillItem(parsed);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
