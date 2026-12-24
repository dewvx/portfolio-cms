import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/auth/session';
import { handleApiError, readJsonBody } from '@/server/lib/http';
import { createExperienceItem, getAdminProfileBundle } from '@/server/services/profile.service';

const createExperienceSchema = z.object({
  period: z.string().trim().min(1, 'Period is required'),
  title: z.string().trim().min(1, 'Title is required'),
  organization: z.string().trim().min(1, 'Organization is required'),
  description: z.string().optional(),
});

export async function GET(): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { experiences } = await getAdminProfileBundle();
    return NextResponse.json(experiences);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin();
    const parsed = createExperienceSchema.parse(await readJsonBody(request));
    const created = await createExperienceItem(parsed);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
