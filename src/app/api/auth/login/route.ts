import { NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyPassword } from '@/server/auth/password';
import { getSessionSecret, setSessionCookie } from '@/server/auth/session';
import { SESSION_TTL_SECONDS, signSessionToken } from '@/server/auth/session-token';
import { prisma } from '@/server/db/prisma';
import { handleApiError, readJsonBody } from '@/server/lib/http';

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const parsed = loginSchema.parse(await readJsonBody(request));
    const admin = await prisma.adminUser.findUnique({
      where: { email: parsed.email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        isDefaultPassword: true,
      },
    });

    if (!admin || !verifyPassword(parsed.password, admin.passwordHash)) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const token = await signSessionToken(
      {
        sub: admin.id,
        email: admin.email,
        exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
      },
      getSessionSecret(),
    );
    await setSessionCookie(token);

    return NextResponse.json({
      admin: {
        id: admin.id,
        email: admin.email,
        isDefaultPassword: admin.isDefaultPassword,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
