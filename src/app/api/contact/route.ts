import { NextResponse } from 'next/server';
import { handleApiError, readJsonBody } from '@/server/lib/http';
import {
  contactFormSchema,
  contactRateLimiter,
  formatContactLineMessage,
  sendLinePushMessage,
} from '@/server/lib/line-messaging';
import { extractClientIp } from '@/server/lib/rate-limit';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const parsed = contactFormSchema.parse(await readJsonBody(request));

    // Honeypot triggered: silently accept without calling LINE API.
    if (parsed.website.trim().length > 0) {
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    const clientIp = extractClientIp(request);
    const limit = contactRateLimiter.check(clientIp);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: 'ส่งข้อความบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
          code: 'RATE_LIMITED',
          retryAfterSeconds: limit.retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(limit.retryAfterSeconds),
          },
        },
      );
    }

    const text = formatContactLineMessage({
      name: parsed.name,
      contact: parsed.contact,
      subject: parsed.subject,
      message: parsed.message,
    });
    await sendLinePushMessage(text);

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
