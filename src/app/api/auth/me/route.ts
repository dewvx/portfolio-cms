import { NextResponse } from 'next/server';
import { getAdminSession } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { handleApiError } from '@/server/lib/http';

export async function GET(): Promise<NextResponse> {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const admin = await prisma.adminUser.findUnique({
      where: { id: session.sub },
      select: {
        id: true,
        email: true,
        isDefaultPassword: true,
      },
    });

    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json({ admin });
  } catch (error) {
    return handleApiError(error);
  }
}
