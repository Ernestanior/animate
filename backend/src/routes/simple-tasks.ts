import { Hono } from 'hono';
import { Env, getDb, generationTasks } from '../db';
import { eq } from 'drizzle-orm';
import { ValidationError } from '../middleware/error-handler';
import { StoryGenerationService } from '../services/story/StoryGenerationService';

const simpleTasks = new Hono<{ Bindings: Env }>();

/**
 * 简化版 - 直接生成故事，不使用队列
 * POST /api/simple/tasks
 */
simpleTasks.post('/', async (c) => {
  const body = await c.req.json();
  const { theme, wordCount = '500-1000', language = '中文' } = body;

  if (!theme || typeof theme !== 'string' || theme.trim().length === 0) {
    throw new ValidationError('主题不能为空');
  }

  const db = getDb(c.env);
  const userId = 'anonymous';
  const taskId = crypto.randomUUID();

  try {
    // 1. 创建任务记录
    await db.insert(generationTasks).values({
      id: taskId,
      userId,
      theme: theme.trim(),
      status: 'processing',
      workflowStage: 'story',
      currentStep: 'story_generation',
      progressPercentage: 10,
    });

    // 2. 直接调用 LLM 生成故事
    const storyService = new StoryGenerationService(c.env);
    const storyContent = await storyService.generateStory({ theme: theme.trim(), wordCount, language: language || '中文' }, taskId);

    // 3. 更新任务状态
    await db
      .update(generationTasks)
      .set({
        storyContent: storyContent.content,
        storyWordCount: storyContent.wordCount,
        status: 'pending',
        workflowStage: 'story',
        currentStep: 'completed',
        progressPercentage: 100,
        updatedAt: new Date(),
      })
      .where(eq(generationTasks.id, taskId));

    // 4. 返回完整的任务信息
    const task = await db
      .select()
      .from(generationTasks)
      .where(eq(generationTasks.id, taskId))
      .limit(1);

    return c.json({
      taskId,
      status: 'pending',
      workflowStage: 'story',
      story: {
        content: storyContent.content,
        wordCount: storyContent.wordCount,
      },
      message: '故事生成完成',
    }, 201);
  } catch (error) {
    // 更新任务为失败状态
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    await db
      .update(generationTasks)
      .set({
        status: 'failed',
        errorMessage,
        updatedAt: new Date(),
      })
      .where(eq(generationTasks.id, taskId));

    throw error;
  }
});

/**
 * 获取任务详情
 * GET /api/simple/tasks/:taskId
 */
simpleTasks.get('/:taskId', async (c) => {
  const taskId = c.req.param('taskId');
  const db = getDb(c.env);

  const tasks = await db
    .select()
    .from(generationTasks)
    .where(eq(generationTasks.id, taskId))
    .limit(1);

  if (tasks.length === 0) {
    return c.json({ error: '任务不存在' }, 404);
  }

  const task = tasks[0];

  return c.json({
    taskId: task.id,
    theme: task.theme,
    status: task.status,
    workflowStage: task.workflowStage,
    progress: {
      currentStep: task.currentStep || 'story_generation',
      percentage: task.progressPercentage || 0,
      message: task.status === 'failed' ? '任务失败' : '任务已完成',
    },
    story: task.storyContent
      ? {
          content: task.storyContent,
          wordCount: task.storyWordCount || 0,
        }
      : undefined,
    error: task.errorMessage
      ? {
          message: task.errorMessage,
        }
      : undefined,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  });
});

/**
 * 生成分镜
 * POST /api/simple/tasks/:taskId/scenes
 */
simpleTasks.post('/:taskId/scenes', async (c) => {
  const taskId = c.req.param('taskId');
  
  // 如果taskId是'temp'，则不保存到数据库，直接返回结果
  const isTemp = taskId === 'temp';
  
  const body = await c.req.json();
  const { storyContent, language = '中文' } = body;

  if (!storyContent || typeof storyContent !== 'string') {
    throw new ValidationError('故事内容不能为空');
  }

  const db = getDb(c.env);

  try {
    if (!isTemp) {
      // 更新任务状态
      await db
        .update(generationTasks)
        .set({
          status: 'processing',
          workflowStage: 'scenes',
          currentStep: 'scene_splitting',
          progressPercentage: 30,
          updatedAt: new Date(),
        })
        .where(eq(generationTasks.id, taskId));
    }

    // 调用分镜服务
    const { SceneSplitterService } = await import('../services/scene/SceneSplitterService');
    const sceneSplitter = new SceneSplitterService(c.env);
    const sceneScript = await sceneSplitter.splitIntoScenes(
      { storyContent, targetSceneCount: 15, language: language || '中文' }, // Reduced from 20 to 15 for faster generation
      isTemp ? undefined : taskId
    );

    if (!isTemp) {
      // 保存分镜到数据库
      const { scenes: scenesTable } = await import('../db');
      
      for (const scene of sceneScript.scenes) {
        await db.insert(scenesTable).values({
          taskId,
          sceneNumber: scene.sceneNumber,
          description: scene.description,
          narrationText: scene.narrationText,
          characterAction: scene.characterAction,
          focus: scene.focus,
        });
      }

      // 更新任务状态
      await db
        .update(generationTasks)
        .set({
          status: 'pending',
          workflowStage: 'scenes',
          currentStep: 'completed',
          progressPercentage: 60,
          updatedAt: new Date(),
        })
        .where(eq(generationTasks.id, taskId));
    }

    return c.json({
      taskId: isTemp ? undefined : taskId,
      status: 'pending',
      workflowStage: 'scenes',
      characterDescription: sceneScript.characterDescription,
      styleDescription: sceneScript.styleDescription,
      scenes: sceneScript.scenes,
      message: '分镜生成完成',
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    if (!isTemp) {
      await db
        .update(generationTasks)
        .set({
          status: 'failed',
          errorMessage,
          updatedAt: new Date(),
        })
        .where(eq(generationTasks.id, taskId));
    }

    throw error;
  }
});

/**
 * 生成故事封面图
 * POST /api/simple/tasks/:taskId/cover
 */
simpleTasks.post('/:taskId/cover', async (c) => {
  const taskId = c.req.param('taskId');
  const body = await c.req.json();
  const { theme, language = '中文' } = body;

  if (!theme || typeof theme !== 'string') {
    throw new ValidationError('主题不能为空');
  }

  try {
    // 导入图片生成服务
    const { ImageGenerationService } = await import('../services/image/ImageGenerationService');
    const imageService = new ImageGenerationService(c.env);

    // 生成封面图
    const coverImage = await imageService.generateCoverImage(theme, language, taskId);

    return c.json({
      coverImageUrl: coverImage.imageUrl,
      message: '封面图生成完成',
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('封面图生成失败:', errorMessage);
    
    return c.json({
      error: '封面图生成失败',
      message: errorMessage,
    }, 500);
  }
});

export default simpleTasks;
