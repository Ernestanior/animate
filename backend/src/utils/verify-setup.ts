/**
 * Setup verification utility
 * Tests database, cache, and queue connections
 */

import { Env } from '../db';

export interface VerificationResult {
  success: boolean;
  component: string;
  message: string;
  details?: any;
}

export async function verifyDatabaseSetup(env: Env): Promise<VerificationResult> {
  try {
    // Test basic query
    const result = await env.DB.prepare('SELECT 1 as test').first();
    
    if (result?.test !== 1) {
      return {
        success: false,
        component: 'D1 Database',
        message: 'Database query returned unexpected result',
      };
    }

    // Test table existence
    const tables = await env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type='table'"
    ).all();

    const requiredTables = ['users', 'generation_tasks', 'scenes', 'api_logs'];
    const existingTables = tables.results.map((t: any) => t.name);
    const missingTables = requiredTables.filter((t) => !existingTables.includes(t));

    if (missingTables.length > 0) {
      return {
        success: false,
        component: 'D1 Database',
        message: 'Missing required tables',
        details: { missingTables },
      };
    }

    return {
      success: true,
      component: 'D1 Database',
      message: 'Database setup verified successfully',
      details: { tables: existingTables },
    };
  } catch (error) {
    return {
      success: false,
      component: 'D1 Database',
      message: `Database error: ${(error as Error).message}`,
    };
  }
}

export async function verifyCacheSetup(env: Env): Promise<VerificationResult> {
  try {
    const testKey = '__verify_cache__';
    const testValue = `test_${Date.now()}`;

    // Test write
    await env.CACHE.put(testKey, testValue, { expirationTtl: 60 });

    // Test read
    const retrieved = await env.CACHE.get(testKey);

    if (retrieved !== testValue) {
      return {
        success: false,
        component: 'KV Cache',
        message: 'Cache read/write mismatch',
      };
    }

    // Test delete
    await env.CACHE.delete(testKey);

    return {
      success: true,
      component: 'KV Cache',
      message: 'Cache setup verified successfully',
    };
  } catch (error) {
    return {
      success: false,
      component: 'KV Cache',
      message: `Cache error: ${(error as Error).message}`,
    };
  }
}

export async function verifyQueueSetup(env: Env): Promise<VerificationResult> {
  try {
    const id = env.TASK_QUEUE.idFromName('verify-queue');
    const stub = env.TASK_QUEUE.get(id);

    // Test stats endpoint
    const response = await stub.fetch('http://queue/stats');

    if (!response.ok) {
      return {
        success: false,
        component: 'Durable Objects Queue',
        message: 'Queue stats endpoint failed',
      };
    }

    const stats = await response.json();

    return {
      success: true,
      component: 'Durable Objects Queue',
      message: 'Queue setup verified successfully',
      details: stats,
    };
  } catch (error) {
    return {
      success: false,
      component: 'Durable Objects Queue',
      message: `Queue error: ${(error as Error).message}`,
    };
  }
}

export async function verifyAllSetup(env: Env): Promise<VerificationResult[]> {
  const results = await Promise.all([
    verifyDatabaseSetup(env),
    verifyCacheSetup(env),
    verifyQueueSetup(env),
  ]);

  return results;
}
