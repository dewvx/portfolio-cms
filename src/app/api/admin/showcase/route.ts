import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/auth/session';
import {
  handleApiError,
  optionalSafeUrlSchema,
  readJsonBody,
  safeUrlSchema,
} from '@/server/lib/http';
import { createShowcaseSlide, listShowcaseSlides } from '@/server/services/showcase.service';

const createShowcaseSlideSchema = z.object({
  title: z.string().trim().min(1, 'Slide title is required'),
  subtitle: z.string().optional(),
  imageUrl: safeUrlSchema,
  linkUrl: optionalSafeUrlSchema,
  isVisible: z.boolean().optional(),
});

export async function GET(): Promise<NextResponse> {
  try {
    await requireAdmin();
    const slides = await listShowcaseSlides();
    return NextResponse.json(slides);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin();
    const parsed = createShowcaseSlideSchema.parse(await readJsonBody(request));
    const created = await createShowcaseSlide(parsed);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
