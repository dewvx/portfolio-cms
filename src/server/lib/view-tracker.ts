import { createRateLimiter } from './rate-limit';

export const projectViewLimiter = createRateLimiter({
  windowMs: 30 * 60 * 1000,
  maxRequests: 1,
});
