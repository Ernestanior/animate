import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { Env } from './db';
import { performHealthCheck } from './utils/health';
import { verifyAllSetup } from './utils/verify-setup';
import { TaskQueue } from './queue/TaskQueue';
import { logger } from './middleware/logger';
import { errorHandler } from './middleware/error-handler';
import tasks from './routes/tasks';
import simpleTasks from './routes/simple-tasks';
import simpleImages from './routes/simple-images';
import simpleUpload from './routes/simple-upload';

const app = new Hono<{ Bindings: Env }>();

// Global middleware
app.use('/*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'x-user-id'],
  exposeHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset'],
  maxAge: 86400,
}));

app.use('/*', logger);

// Error handling
app.onError((err, c) => {
  return errorHandler(err, c);
});

// Health check endpoint
app.get('/health', async (c) => {
  const healthResult = await performHealthCheck(c.env);
  const status = healthResult.status === 'healthy' ? 200 : 503;
  return c.json(healthResult, status);
});

// Setup verification endpoint
app.get('/verify', async (c) => {
  const results = await verifyAllSetup(c.env);
  const allSuccess = results.every((r) => r.success);
  const status = allSuccess ? 200 : 500;
  
  return c.json({
    success: allSuccess,
    results,
    timestamp: new Date().toISOString(),
  }, status);
});

// Basic info endpoint
app.get('/', (c) => {
  return c.json({
    name: 'Children Story Video Generator API',
    version: '2.0.0',
    description: 'Cloudflare Workers backend with D1, KV, and Durable Objects',
    stack: {
      runtime: 'Cloudflare Workers',
      database: 'D1 (SQLite)',
      cache: 'KV',
      queue: 'Durable Objects',
      framework: 'Hono',
      orm: 'Drizzle',
    },
    endpoints: {
      info: '/',
      health: '/health',
      verify: '/verify',
      api: '/api/*',
    },
  });
});

// API routes
app.route('/api/tasks', tasks);
app.route('/api/simple/tasks', simpleTasks); // 简化版路由
app.route('/api/simple/images', simpleImages); // 图片生成路由
app.route('/api/simple/upload', simpleUpload); // 图片上传路由

// Import and add download routes
import simpleDownload from './routes/simple-download';
app.route('/api/simple/download', simpleDownload); // 下载路由

// Manual queue processing endpoint (for development)
app.post('/api/queue/process', async (c) => {
  try {
    const { createQueueProcessor } = await import('./queue/queue-processor');
    const processor = createQueueProcessor(c.env);
    
    await processor.processJobs();
    
    const stats = await processor.getStats();
    
    return c.json({
      message: 'Queue processing triggered',
      stats,
    });
  } catch (error) {
    console.error('Queue processing error:', error);
    return c.json({
      error: 'Queue processing failed',
      message: error instanceof Error ? error.message : String(error),
    }, 500);
  }
});

// Get queue stats
app.get('/api/queue/stats', async (c) => {
  try {
    const { createQueueProcessor } = await import('./queue/queue-processor');
    const processor = createQueueProcessor(c.env);
    const stats = await processor.getStats();
    
    return c.json(stats);
  } catch (error) {
    console.error('Failed to get queue stats:', error);
    return c.json({
      error: 'Failed to get queue stats',
      message: error instanceof Error ? error.message : String(error),
    }, 500);
  }
});

// WebSocket endpoint for progress updates
app.get('/ws/progress', async (c) => {
  const taskId = c.req.query('taskId');
  
  if (!taskId) {
    return c.json({ error: 'Missing taskId parameter' }, 400);
  }

  // Get the ProgressBroadcaster Durable Object for this task
  if (!c.env.PROGRESS_BROADCASTER) {
    return c.json({ error: 'WebSocket not available' }, 503);
  }

  const id = c.env.PROGRESS_BROADCASTER.idFromName(taskId);
  const stub = c.env.PROGRESS_BROADCASTER.get(id);
  
  // Forward the request to the Durable Object
  return stub.fetch(`http://broadcaster/ws?taskId=${taskId}`, c.req.raw);
});

// Export Durable Objects
export { TaskQueue };
export { ProgressBroadcaster } from './services/websocket/ProgressBroadcaster';

// Export default worker
export default app;
