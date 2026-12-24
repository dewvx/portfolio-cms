import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/auth/session';
import { handleApiError, optionalSafeUrlSchema, readJsonBody } from '@/server/lib/http';
import { createFocusArea, getAdminProfileBundle } from '@/server/services/profile.service';

const createFocusAreaSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().trim().min(1, 'Description is required'),
  imageUrl: optionalSafeUrlSchema,
  isVisible: z.boolean().optional(),
});

export async function GET(): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { focusAreas } = await getAdminProfileBundle();
    return NextResponse.json(focusAreas);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin();
    const parsed = createFocusAreaSchema.parse(await readJsonBody(request));
    const created = await createFocusArea(parsed);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
