import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/contact/route';
import { contactRateLimiter } from '@/server/lib/line-messaging';

function makeContactRequest(body: unknown, ip = '203.0.113.1'): Request {
  return new Request('http://localhost/api/contact', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': ip,
    },
    body: JSON.stringify(body),
  });
}

const VALID_PAYLOAD = {
  name: 'คุณสมชาย ใจดี',
  contact: 'somchai@example.com',
  subject: 'สนใจชวนร่วมงาน Frontend',
  message: 'สวัสดีครับ สนใจชวนมาร่วมงานตำแหน่ง Full-Stack Developer ครับ',
  website: '',
};

describe('POST /api/contact', () => {
  const originalToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  const originalUserId = process.env.LINE_USER_ID;

  beforeEach(() => {
    contactRateLimiter.reset();
    process.env.LINE_CHANNEL_ACCESS_TOKEN = 'test-line-token';
    process.env.LINE_USER_ID = 'U1234567890abcdef';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalToken === undefined) {
      delete process.env.LINE_CHANNEL_ACCESS_TOKEN;
    } else {
      process.env.LINE_CHANNEL_ACCESS_TOKEN = originalToken;
    }
    if (originalUserId === undefined) {
      delete process.env.LINE_USER_ID;
    } else {
      process.env.LINE_USER_ID = originalUserId;
    }
  });

  it('rejects invalid payloads with 400', async () => {
    const res = await POST(
      makeContactRequest({
        name: 'A',
        contact: 'x',
        message: 'short',
      }),
    );
    expect(res.status).toBe(400);
  });

  it('silently accepts honeypot submissions without calling LINE API', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const res = await POST(
      makeContactRequest({
        ...VALID_PAYLOAD,
        website: 'https://spam.example.com',
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns 503 LINE_NOT_CONFIGURED when LINE env vars are missing', async () => {
    delete process.env.LINE_CHANNEL_ACCESS_TOKEN;
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const res = await POST(makeContactRequest(VALID_PAYLOAD));
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.code).toBe('LINE_NOT_CONFIGURED');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('forwards valid message to LINE Messaging API push endpoint and returns 200', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ sentMessages: [] }), { status: 200 }));

    const res = await POST(makeContactRequest(VALID_PAYLOAD));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('https://api.line.me/v2/bot/message/push');
    expect(init?.method).toBe('POST');
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer test-line-token');

    const parsedBody = JSON.parse(String(init?.body)) as {
      to: string;
      messages: Array<{ type: string; text: string }>;
    };
    expect(parsedBody.to).toBe('U1234567890abcdef');
    expect(parsedBody.messages[0].type).toBe('text');
    expect(parsedBody.messages[0].text).toContain(VALID_PAYLOAD.name);
    expect(parsedBody.messages[0].text).toContain(VALID_PAYLOAD.contact);
    expect(parsedBody.messages[0].text).toContain(VALID_PAYLOAD.subject);
    expect(parsedBody.messages[0].text).toContain(VALID_PAYLOAD.message);
  });

  it('returns 502 LINE_API_ERROR without leaking token when LINE API fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('Internal error', { status: 500 }));

    const res = await POST(makeContactRequest(VALID_PAYLOAD));
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.code).toBe('LINE_API_ERROR');
    expect(JSON.stringify(body)).not.toContain('test-line-token');
  });

  it('rate limits the 6th request from the same IP with 429 and Retry-After', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () => new Response(JSON.stringify({}), { status: 200 }),
    );

    for (let i = 0; i < 5; i += 1) {
      const okRes = await POST(makeContactRequest(VALID_PAYLOAD, '198.51.100.7'));
      expect(okRes.status).toBe(200);
    }

    const limitedRes = await POST(makeContactRequest(VALID_PAYLOAD, '198.51.100.7'));
    expect(limitedRes.status).toBe(429);
    expect(Number(limitedRes.headers.get('Retry-After'))).toBeGreaterThan(0);
    const body = await limitedRes.json();
    expect(body.code).toBe('RATE_LIMITED');
  });
});
