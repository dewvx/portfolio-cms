import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/auth/session';
import { handleApiError, optionalSafeUrlSchema, readJsonBody } from '@/server/lib/http';
import { getAdminProfileBundle, updateSeoSettings } from '@/server/services/profile.service';

const updateSettingsSchema = z.object({
  siteName: z.string().trim().min(1, 'Site name cannot be empty').optional(),
  metaDescription: z.string().optional(),
  ogImageUrl: optionalSafeUrlSchema,
});

export async function GET(): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { profile } = await getAdminProfileBundle();
    return NextResponse.json({
      siteName: profile.siteName,
      metaDescription: profile.metaDescription,
      ogImageUrl: profile.ogImageUrl,
      updatedAt: profile.updatedAt,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin();
    const parsed = updateSettingsSchema.parse(await readJsonBody(request));
    const updated = await updateSeoSettings(parsed);
    return NextResponse.json({
      siteName: updated.siteName,
      metaDescription: updated.metaDescription,
      ogImageUrl: updated.ogImageUrl,
      updatedAt: updated.updatedAt,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
