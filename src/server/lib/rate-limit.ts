export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

export type RateLimiterOptions = {
  windowMs: number;
  maxRequests: number;
  maxEntries?: number;
};

export function createRateLimiter({
  windowMs,
  maxRequests,
  maxEntries = 10_000,
}: RateLimiterOptions) {
  const buckets = new Map<string, RateLimitBucket>();

  function pruneExpired(now: number): void {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) {
        buckets.delete(key);
      }
    }
  }

  return {
    check(key: string, now = Date.now()): RateLimitResult {
      const existing = buckets.get(key);

      if (!existing || existing.resetAt <= now) {
        if (!existing && buckets.size >= maxEntries) {
          pruneExpired(now);
          if (buckets.size >= maxEntries) {
            const oldestKey = buckets.keys().next().value;
            if (oldestKey !== undefined) {
              buckets.delete(oldestKey);
            }
          }
        }

        const resetAt = now + windowMs;
        buckets.set(key, { count: 1, resetAt });
        return {
          allowed: true,
          remaining: Math.max(0, maxRequests - 1),
          retryAfterSeconds: 0,
        };
      }

      if (existing.count >= maxRequests) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
        };
      }

      existing.count += 1;
      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - existing.count),
        retryAfterSeconds: 0,
      };
    },

    reset(): void {
      buckets.clear();
    },
  };
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) {
      return first;
    }
  }

  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) {
    return realIp;
  }

  return 'unknown';
}
