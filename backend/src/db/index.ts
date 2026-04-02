import { drizzle } from 'drizzle-orm/d1';
import * as schema from './schema';

export type Env = {
  DB: D1Database;
  CACHE: KVNamespace;
  TASK_QUEUE: DurableObjectNamespace;
  PROGRESS_BROADCASTER?: DurableObjectNamespace; // Optional for backward compatibility
  LLM_API_KEY: string;
  JIMENG_API_KEY: string;
  LLM_PROVIDER: string; // Changed from LLM_API_PROVIDER to match .dev.vars
  LLM_MODEL?: string; // Optional model override
  LLM_API_BASE_URL: string;
  JIMENG_API_BASE_URL: string;
  STYLE_REFERENCE_URL?: string; // Optional style reference image URL
  MAX_TASKS_PER_USER_PER_DAY: string;
  MAX_CONCURRENT_TASKS: string;
};

export function getDb(env: Env) {
  return drizzle(env.DB, { schema });
}

export * from './schema';
