import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/auth/session';
import {
  externalLinkSchema,
  handleApiError,
  optionalSafeUrlSchema,
  optionalVideoUrlSchema,
  readJsonBody,
} from '@/server/lib/http';
import {
  type AdminProjectFilters,
  createProject,
  listAdminProjects,
} from '@/server/services/project.service';

const createProjectSchema = z.object({
  title: z.string().trim().min(1, 'Project title is required'),
  slug: z.string().optional(),
  summary: z.string().default(''),
  contentMarkdown: z.string().optional(),
  coverImageUrl: optionalSafeUrlSchema,
  videoUrl: optionalVideoUrlSchema,
  categoryId: z.string().nullable().optional(),
  year: z.string().optional(),
  role: z.string().optional(),
  client: z.string().optional(),
  tags: z.array(z.string()).optional(),
  links: z.array(externalLinkSchema).optional(),
  isFeatured: z.boolean().optional(),
  isPublished: z.boolean().optional(),
});

const STATUS_VALUES = new Set<NonNullable<AdminProjectFilters['status']>>([
  'all',
  'published',
  'draft',
]);

export async function GET(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') ?? undefined;
    const categoryId = searchParams.get('categoryId') ?? undefined;
    const rawStatus = searchParams.get('status');
    const status =
      rawStatus && STATUS_VALUES.has(rawStatus as NonNullable<AdminProjectFilters['status']>)
        ? (rawStatus as NonNullable<AdminProjectFilters['status']>)
        : undefined;

    const projects = await listAdminProjects({ q, categoryId, status });
    return NextResponse.json(projects);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin();
    const parsed = createProjectSchema.parse(await readJsonBody(request));
    const created = await createProject(parsed);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
