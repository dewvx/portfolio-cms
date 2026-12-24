import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/auth/session';
import { handleApiError, readJsonBody } from '@/server/lib/http';
import { changeAdminPassword } from '@/server/services/profile.service';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters long'),
    confirmPassword: z.string().min(1, 'Please confirm the new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const session = await requireAdmin();
    const parsed = changePasswordSchema.parse(await readJsonBody(request));
    const result = await changeAdminPassword(
      session.sub,
      parsed.currentPassword,
      parsed.newPassword,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
