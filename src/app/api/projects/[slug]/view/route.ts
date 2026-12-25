import { NextResponse } from 'next/server';
import { getAdminSession } from '@/server/auth/session';
import { handleApiError } from '@/server/lib/http';
import { extractClientIp } from '@/server/lib/rate-limit';
import { projectViewLimiter } from '@/server/lib/view-tracker';
import { incrementProjectView } from '@/server/services/project.service';

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
): Promise<NextResponse> {
  try {
    const session = await getAdminSession().catch(() => null);
    if (session) {
      return NextResponse.json({ counted: false }, { status: 200 });
    }

    const { slug } = await context.params;
    const normalizedSlug = slug.trim();
    if (!normalizedSlug) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const clientKey = `${extractClientIp(request)}:${normalizedSlug}`;
    const limit = projectViewLimiter.check(clientKey);
    if (!limit.allowed) {
      return NextResponse.json({ counted: false }, { status: 200 });
    }

    const updated = await incrementProjectView(normalizedSlug);
    if (!updated) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    return NextResponse.json({ counted: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
