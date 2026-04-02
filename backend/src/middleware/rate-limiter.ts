import { Context, Next } from 'hono';
import { RateLimitError } from './error-handler';

export interface RateLimiterConfig {
  maxRequests: number;
  windowMs: number;
  keyPrefix?: string;
}

/**
 * Rate limiter middleware using Cloudflare KV
 * Limits requests per user within a time window
 */
export function rateLimiter(config: RateLimiterConfig) {
  const { maxRequests, windowMs, keyPrefix = 'rate-limit' } = config;

  return async (c: Context, next: Next) => {
    const userId = c.req.header('x-user-id') || 'anonymous';
    const key = `${keyPrefix}:${userId}`;
    
    const env = c.env as any;
    const kv = env.CACHE;

    if (!kv) {
      console.warn('KV namespace not available, skipping rate limiting');
      await next();
      return;
    }

    try {
      // Get current count from KV
      const currentCountStr = await kv.get(key);
      const currentCount = currentCountStr ? parseInt(currentCountStr, 10) : 0;

      if (currentCount >= maxRequests) {
        throw new RateLimitError(`每小时最多创建${maxRequests}个任务`);
      }

      // Increment count
      const newCount = currentCount + 1;
      const ttl = Math.floor(windowMs / 1000); // Convert to seconds
      await kv.put(key, newCount.toString(), { expirationTtl: ttl });

      // Add rate limit headers
      c.header('X-RateLimit-Limit', maxRequests.toString());
      c.header('X-RateLimit-Remaining', (maxRequests - newCount).toString());
      c.header('X-RateLimit-Reset', new Date(Date.now() + windowMs).toISOString());

      await next();
    } catch (error) {
      if (error instanceof RateLimitError) {
        throw error;
      }
      console.error('Rate limiter error:', error);
      // Continue on error to avoid blocking requests
      await next();
    }
  };
}

/**
 * Create a rate limiter for task creation
 * Uses MAX_TASKS_PER_HOUR from environment variables
 */
export function createTaskRateLimiter(env?: any) {
  const maxRequests = env?.MAX_TASKS_PER_HOUR 
    ? parseInt(env.MAX_TASKS_PER_HOUR, 10) 
    : 100; // Default to 100 if not set
  
  return rateLimiter({
    maxRequests,
    windowMs: 60 * 60 * 1000, // 1 hour
    keyPrefix: 'task-create',
  });
}
