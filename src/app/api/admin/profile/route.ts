import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/auth/session';
import {
  contactLinkSchema,
  handleApiError,
  optionalSafeUrlSchema,
  profileMetaItemSchema,
  readJsonBody,
  safeUrlSchema,
} from '@/server/lib/http';
import { getAdminProfileBundle, updateSiteProfile } from '@/server/services/profile.service';
import { SHOWCASE_LAYOUTS } from '@/server/services/showcase.service';

const updateProfileSchema = z.object({
  heroTitle: z.string().optional(),
  heroSubtitle: z.string().optional(),
  heroBadge: z.string().optional(),
  heroIntro: z.string().optional(),
  heroPrimaryCta: z.string().optional(),
  heroSecondaryCta: z.string().optional(),
  aboutBio: z.string().optional(),
  profileImageUrl: optionalSafeUrlSchema,
  profileMeta: z.array(profileMetaItemSchema).optional(),
  resumeUrl: optionalSafeUrlSchema,
  contactEmail: z.union([z.string().trim().email('Valid email is required'), z.literal('')]).optional(),
  contactQrImageUrl: optionalSafeUrlSchema,
  contactLinks: z.array(contactLinkSchema).optional(),
  showAbout: z.boolean().optional(),
  showFocusAreas: z.boolean().optional(),
  showWorks: z.boolean().optional(),
  showContact: z.boolean().optional(),
  showResume: z.boolean().optional(),
  showShowcase: z.boolean().optional(),
  showcaseDefaultLayout: z.enum(SHOWCASE_LAYOUTS).optional(),
  showcaseUseProjectsFallback: z.boolean().optional(),
  allFolderPreviewImages: z.array(safeUrlSchema).max(6).optional(),
});

export async function GET(): Promise<NextResponse> {
  try {
    await requireAdmin();
    const bundle = await getAdminProfileBundle();
    return NextResponse.json(bundle);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin();
    const parsed = updateProfileSchema.parse(await readJsonBody(request));
    const updated = await updateSiteProfile(parsed);
    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
