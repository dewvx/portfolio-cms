import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/server/auth/session';
import { handleApiError } from '@/server/lib/http';

export async function POST(): Promise<NextResponse> {
  try {
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
