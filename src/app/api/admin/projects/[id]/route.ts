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
  deleteProject,
  getAdminProjectById,
  updateProject,
} from '@/server/services/project.service';

const updateProjectSchema = z.object({
  title: z.string().trim().min(1, 'Project title cannot be empty').optional(),
  slug: z.string().optional(),
  summary: z.string().optional(),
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

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const project = await getAdminProjectById(id);
    return NextResponse.json(project);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const parsed = updateProjectSchema.parse(await readJsonBody(request));
    const updated = await updateProject(id, parsed);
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
    const result = await deleteProject(id);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
