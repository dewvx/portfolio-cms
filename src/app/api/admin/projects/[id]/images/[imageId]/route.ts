import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/auth/session';
import { ValidationError } from '@/server/lib/errors';
import { handleApiError, readJsonBody } from '@/server/lib/http';
import {
  deleteProjectImage,
  setProjectCoverFromGallery,
  updateProjectImage,
} from '@/server/services/project.service';

const updateProjectImageSchema = z.object({
  caption: z.string().optional(),
  setAsCover: z.boolean().optional(),
});

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string; imageId: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { id, imageId } = await context.params;
    const parsed = updateProjectImageSchema.parse(await readJsonBody(request));

    if (parsed.caption === undefined && !parsed.setAsCover) {
      throw new ValidationError('Either caption or setAsCover must be provided');
    }

    let updatedImage = null;
    if (parsed.caption !== undefined) {
      updatedImage = await updateProjectImage(id, imageId, { caption: parsed.caption });
    }

    if (parsed.setAsCover) {
      const updatedProject = await setProjectCoverFromGallery(id, imageId);
      return NextResponse.json(updatedProject);
    }

    return NextResponse.json(updatedImage);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; imageId: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin();
    const { id, imageId } = await context.params;
    const result = await deleteProjectImage(id, imageId);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
