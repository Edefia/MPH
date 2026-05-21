import { Request, Response, NextFunction } from 'express';
import { rateLimitCache } from '../utils/smartCache.js';
import { apiError } from '../utils/apiResponse.js';

interface RateLimitOptions {
  windowMs: number;   // Time window in milliseconds
  max: number;        // Max requests per window
  keyPrefix?: string; // Key prefix for namespacing
  message?: string;   // Custom error message
}

/**
 * Smart Rate Limiter — Uses SmartCache instead of Redis
 * Supports per-IP and per-user rate limiting
 */
export const rateLimiter = (options: RateLimitOptions) => {
  const {
    windowMs,
    max,
    keyPrefix = 'general',
    message = 'Too many requests. Please try again later.',
  } = options;

  const windowSeconds = Math.ceil(windowMs / 1000);

  return (req: Request, res: Response, next: NextFunction): void => {
    // Use user ID if authenticated, otherwise use IP
    const identifier = req.user?.userId || req.ip || 'unknown';
    const key = `${keyPrefix}:${identifier}`;

    const current = rateLimitCache.incr(key, windowSeconds);

    // Set rate limit headers
    res.setHeader('X-RateLimit-Limit', max.toString());
    res.setHeader('X-RateLimit-Remaining', Math.max(0, max - current).toString());

    const ttl = rateLimitCache.ttl(key);
    if (ttl > 0) {
      res.setHeader('X-RateLimit-Reset', (Date.now() + ttl * 1000).toString());
    }

    if (current > max) {
      res.setHeader('Retry-After', Math.ceil(windowMs / 1000).toString());
      apiError(res, 429, message);
      return;
    }

    next();
  };
};

// ─── Pre-configured rate limiters ──────────────────────────

export const generalLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  keyPrefix: 'general',
});

export const authLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: 'auth',
  message: 'Too many login attempts. Please wait 15 minutes.',
});

export const paymentLimiter = rateLimiter({
  windowMs: 1 * 60 * 1000,
  max: 5,
  keyPrefix: 'payment',
  message: 'Too many payment requests. Please wait a moment.',
});

export const apiLimiter = rateLimiter({
  windowMs: 1 * 60 * 1000,
  max: 60,
  keyPrefix: 'api',
});

export const smsLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Max 10 SMS-triggering requests per IP
  keyPrefix: 'sms',
  message: 'Too many SMS requests. Please wait a few minutes before trying again.',
});

export const webhookLimiter = rateLimiter({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30, // Max 30 webhooks per minute per IP
  keyPrefix: 'webhook',
});

export const trackLimiter = rateLimiter({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 20, // Max 20 track requests per minute per IP
  keyPrefix: 'track',
  message: 'Too many tracking requests. Please slow down.',
});

export const newsletterLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3, // Max 3 newsletter subs per 15 mins per IP
  keyPrefix: 'newsletter',
  message: 'You have already subscribed. Thank you!',
});
