import { Hono } from 'hono';
import { Env, getDb, generationTasks, scenes } from '../db';
import { eq, and } from 'drizzle-orm';
import { createTaskRateLimiter } from '../middleware/rate-limiter';
import { ValidationError } from '../middleware/error-handler';
import { TaskOrchestrator } from '../services/orchestrator';
import { QueueClient } from '../queue/queue-client';

const tasks = new Hono<{ Bindings: Env }>();

/**
 * POST /api/tasks - Create a new generation task
 * Rate limited based on MAX_TASKS_PER_HOUR environment variable
 * Now supports multiple entry points:
 * - theme only: generate story from scratch
 * - theme + story: skip story generation, go to scenes
 * - theme + scenes: skip story and scene generation, go to images
 */
tasks.post('/', async (c) => {
  // Rate limiting check
  const userId = c.req.header('x-user-id') || 'anonymous';
  const maxRequests = parseInt(c.env.MAX_TASKS_PER_HOUR || '100', 10);
  const key = `task-create:${userId}`;
  const kv = c.env.CACHE;
  
  if (kv) {
    const currentCountStr = await kv.get(key);
    const currentCount = currentCountStr ? parseInt(currentCountStr, 10) : 0;
    
    if (currentCount >= maxRequests) {
      return c.json({ error: `每小时最多创建${maxRequests}个任务` }, 429);
    }
    
    const newCount = currentCount + 1;
    const ttl = 60 * 60; // 1 hour in seconds
    await kv.put(key, newCount.toString(), { expirationTtl: ttl });
    
    c.header('X-RateLimit-Limit', maxRequests.toString());
    c.header('X-RateLimit-Remaining', (maxRequests - newCount).toString());
  }
  
  const body = await c.req.json();
  
  // Validate input
  const { theme, storyContent, scenes: userScenes } = body;
  
  if (!theme || typeof theme !== 'string') {
    throw new ValidationError('主题不能为空');
  }
  
  if (theme.trim().length === 0) {
    throw new ValidationError('主题不能为空');
  }
  
  if (theme.length > 200) {
    throw new ValidationError('主题长度不能超过200个字符');
  }
  
  const orchestrator = new TaskOrchestrator(c.env);
  
  // Determine entry point based on provided data
  if (userScenes && Array.isArray(userScenes) && userScenes.length > 0) {
    // Entry point 3: User provides scenes directly
    const result = await orchestrator.createTaskWithScenes({
      userId,
      theme: theme.trim(),
      storyContent: storyContent || '',
      scenes: userScenes,
    });
    return c.json(result, 201);
  } else if (storyContent && typeof storyContent === 'string' && storyContent.trim().length > 0) {
    // Entry point 2: User provides story, generate scenes
    const result = await orchestrator.createTaskWithStory({
      userId,
      theme: theme.trim(),
      storyContent: storyContent.trim(),
    });
    return c.json(result, 201);
  } else {
    // Entry point 1: Generate story from theme
    const result = await orchestrator.createTask({
      userId,
      theme: theme.trim(),
      sceneCount: 20,
      style: '固定风格',
    });
    return c.json(result, 201);
  }
});

/**
 * GET /api/tasks/:taskId - Get task status
 */
tasks.get('/:taskId', async (c) => {
  const taskId = c.req.param('taskId');
  
  const orchestrator = new TaskOrchestrator(c.env);
  const status = await orchestrator.getTaskStatus(taskId);
  
  return c.json(status);
});

/**
 * GET /api/tasks - Get task history
 */
tasks.get('/', async (c) => {
  const limit = parseInt(c.req.query('limit') || '20', 10);
  const offset = parseInt(c.req.query('offset') || '0', 10);
  
  // TODO: Implement task history retrieval from database
  // For now, return empty array
  
  return c.json({
    tasks: [],
    total: 0,
    limit,
    offset,
  });
});

/**
 * POST /api/tasks/:taskId/retry - Retry failed scenes
 */
tasks.post('/:taskId/retry', async (c) => {
  const taskId = c.req.param('taskId');
  const body = await c.req.json();
  const { sceneNumbers } = body;
  
  if (!Array.isArray(sceneNumbers) || sceneNumbers.length === 0) {
    throw new ValidationError('sceneNumbers必须是非空数组');
  }
  
  const orchestrator = new TaskOrchestrator(c.env);
  await orchestrator.retryFailedScenes(taskId, sceneNumbers);
  
  return c.json({
    message: '重试任务已创建',
    taskId,
    retryingScenes: sceneNumbers,
  });
});

/**
 * GET /api/tasks/:taskId/story - Get generated story
 */
tasks.get('/:taskId/story', async (c) => {
  const taskId = c.req.param('taskId');
  const db = getDb(c.env);
  
  const taskResults = await db
    .select()
    .from(generationTasks)
    .where(eq(generationTasks.id, taskId))
    .limit(1);
  
  if (taskResults.length === 0) {
    throw new ValidationError('任务不存在');
  }
  
  const task = taskResults[0];
  
  return c.json({
    taskId,
    theme: task.theme,
    storyContent: task.storyContent,
    wordCount: task.storyWordCount,
    confirmed: task.storyConfirmed,
    workflowStage: task.workflowStage,
  });
});

/**
 * PUT /api/tasks/:taskId/story - Update story content
 */
tasks.put('/:taskId/story', async (c) => {
  const taskId = c.req.param('taskId');
  const body = await c.req.json();
  const { storyContent } = body;
  
  if (!storyContent || typeof storyContent !== 'string') {
    throw new ValidationError('故事内容不能为空');
  }
  
  const db = getDb(c.env);
  
  await db
    .update(generationTasks)
    .set({
      storyContent,
      storyWordCount: storyContent.length,
      updatedAt: new Date(),
    })
    .where(eq(generationTasks.id, taskId));
  
  return c.json({
    message: '故事内容已更新',
    taskId,
  });
});

/**
 * POST /api/tasks/:taskId/story/confirm - Confirm story and generate scenes
 */
tasks.post('/:taskId/story/confirm', async (c) => {
  const taskId = c.req.param('taskId');
  const db = getDb(c.env);
  
  // Update task to mark story as confirmed
  await db
    .update(generationTasks)
    .set({
      storyConfirmed: true,
      workflowStage: 'scenes',
      status: 'processing',
      updatedAt: new Date(),
    })
    .where(eq(generationTasks.id, taskId));
  
  // Trigger scene generation via queue
  const queueClient = new QueueClient(c.env);
  await queueClient.addJob({
    taskId,
    userId: 'system',
    theme: '',
    sceneCount: 20,
    style: '固定风格',
    action: 'generate_scenes',
  });
  
  return c.json({
    message: '故事已确认，开始生成分镜',
    taskId,
  });
});

/**
 * GET /api/tasks/:taskId/scenes - Get scene list
 */
tasks.get('/:taskId/scenes', async (c) => {
  const taskId = c.req.param('taskId');
  const db = getDb(c.env);
  
  const sceneResults = await db
    .select()
    .from(scenes)
    .where(eq(scenes.taskId, taskId))
    .orderBy(scenes.sceneNumber);
  
  return c.json({
    taskId,
    scenes: sceneResults.map(scene => ({
      sceneNumber: scene.sceneNumber,
      description: scene.description,
      narrationText: scene.narrationText,
      characterAction: scene.characterAction,
      focus: scene.focus,
      isEdited: scene.isEdited,
    })),
  });
});

/**
 * PUT /api/tasks/:taskId/scenes/:sceneNumber - Update a scene
 */
tasks.put('/:taskId/scenes/:sceneNumber', async (c) => {
  const taskId = c.req.param('taskId');
  const sceneNumber = parseInt(c.req.param('sceneNumber'), 10);
  const body = await c.req.json();
  
  const { description, narrationText, characterAction, focus } = body;
  
  const db = getDb(c.env);
  
  await db
    .update(scenes)
    .set({
      description: description || undefined,
      narrationText: narrationText || undefined,
      characterAction: characterAction || undefined,
      focus: focus || undefined,
      isEdited: true,
      updatedAt: new Date(),
    })
    .where(and(
      eq(scenes.taskId, taskId),
      eq(scenes.sceneNumber, sceneNumber)
    ));
  
  return c.json({
    message: '分镜已更新',
    taskId,
    sceneNumber,
  });
});

/**
 * POST /api/tasks/:taskId/scenes/confirm - Confirm scenes and start image generation
 */
tasks.post('/:taskId/scenes/confirm', async (c) => {
  const taskId = c.req.param('taskId');
  const db = getDb(c.env);
  
  // Update task to mark scenes as confirmed
  await db
    .update(generationTasks)
    .set({
      scenesConfirmed: true,
      workflowStage: 'images',
      status: 'processing',
      updatedAt: new Date(),
    })
    .where(eq(generationTasks.id, taskId));
  
  // Trigger image generation via queue
  const queueClient = new QueueClient(c.env);
  await queueClient.addJob({
    taskId,
    userId: 'system',
    theme: '',
    sceneCount: 20,
    style: '固定风格',
    action: 'generate_images',
  });
  
  return c.json({
    message: '分镜已确认，开始生成图片',
    taskId,
  });
});

export default tasks;
