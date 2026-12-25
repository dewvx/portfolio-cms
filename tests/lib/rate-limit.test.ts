import { describe, expect, it } from 'vitest';
import { createRateLimiter, extractClientIp } from '@/server/lib/rate-limit';

describe('createRateLimiter', () => {
  it('allows up to maxRequests, blocks the next, and resets after windowMs', () => {
    const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 2 });

    expect(limiter.check('1.2.3.4', 1_000)).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSeconds: 0,
    });
    expect(limiter.check('1.2.3.4', 2_000)).toEqual({
      allowed: true,
      remaining: 0,
      retryAfterSeconds: 0,
    });

    const blocked = limiter.check('1.2.3.4', 3_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(blocked.retryAfterSeconds).toBe(58);

    // Different key is isolated
    expect(limiter.check('5.6.7.8', 3_000).allowed).toBe(true);

    // Window expired -> allowed again
    expect(limiter.check('1.2.3.4', 61_000)).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSeconds: 0,
    });

    // Reset clears existing buckets
    expect(limiter.check('1.2.3.4', 62_000).remaining).toBe(0);
    limiter.reset();
    expect(limiter.check('1.2.3.4', 62_000).remaining).toBe(1);
  });
});

describe('extractClientIp', () => {
  it('uses first IP in x-forwarded-for, falls back to x-real-ip, then unknown', () => {
    const fwd = new Request('http://localhost/api/contact', {
      headers: { 'x-forwarded-for': '203.0.113.10, 10.0.0.1' },
    });
    expect(extractClientIp(fwd)).toBe('203.0.113.10');

    const real = new Request('http://localhost/api/contact', {
      headers: { 'x-real-ip': '198.51.100.5' },
    });
    expect(extractClientIp(real)).toBe('198.51.100.5');

    const none = new Request('http://localhost/api/contact');
    expect(extractClientIp(none)).toBe('unknown');
  });
});
