import { Env } from '../db';

export interface HealthCheckResult {
  status: 'healthy' | 'unhealthy';
  checks: {
    database: boolean;
    cache: boolean;
    queue: boolean;
  };
  timestamp: string;
  errors?: string[];
}

export async function performHealthCheck(env: Env): Promise<HealthCheckResult> {
  const errors: string[] = [];
  const checks = {
    database: false,
    cache: false,
    queue: false,
  };

  // Check D1 Database
  try {
    const result = await env.DB.prepare('SELECT 1 as test').first();
    checks.database = result?.test === 1;
  } catch (error) {
    errors.push(`Database error: ${(error as Error).message}`);
  }

  // Check KV Cache
  try {
    const testKey = '__health_check__';
    const testValue = Date.now().toString();
    await env.CACHE.put(testKey, testValue, { expirationTtl: 60 });
    const retrieved = await env.CACHE.get(testKey);
    checks.cache = retrieved === testValue;
    await env.CACHE.delete(testKey);
  } catch (error) {
    errors.push(`Cache error: ${(error as Error).message}`);
  }

  // Check Durable Object Queue
  try {
    const id = env.TASK_QUEUE.idFromName('health-check');
    const stub = env.TASK_QUEUE.get(id);
    const response = await stub.fetch('http://queue/stats');
    checks.queue = response.ok;
  } catch (error) {
    errors.push(`Queue error: ${(error as Error).message}`);
  }

  const allHealthy = checks.database && checks.cache && checks.queue;

  return {
    status: allHealthy ? 'healthy' : 'unhealthy',
    checks,
    timestamp: new Date().toISOString(),
    ...(errors.length > 0 && { errors }),
  };
}
