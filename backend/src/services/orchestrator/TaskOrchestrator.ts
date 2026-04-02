/**
 * Task Orchestrator
 * Orchestrates the complete story generation workflow
 */

import { Env, getDb, generationTasks, scenes } from '../../db';
import { QueueClient } from '../../queue/queue-client';
import { eq, and } from 'drizzle-orm';

export interface TaskRequest {
  userId: string;
  theme: string;
  sceneCount?: number;
  style?: string;
}

export interface TaskWithStoryRequest {
  userId: string;
  theme: string;
  storyContent: string;
}

export interface TaskWithScenesRequest {
  userId: string;
  theme: string;
  storyContent: string;
  scenes: Array<{
    sceneNumber: number;
    description: string;
    narrationText: string;
    characterAction?: string;
    focus?: string;
  }>;
}

export interface TaskResponse {
  taskId: string;
  status: string;
  message: string;
}

export interface TaskStatusResponse {
  taskId: string;
  status: string;
  workflowStage: 'story' | 'scenes' | 'images' | 'completed';
  progress: ProgressInfo;
  story?: StoryInfo;
  sceneScript?: SceneScriptInfo;
  images?: ImageInfo[];
  error?: ErrorInfo;
}

export interface ProgressInfo {
  currentStep: 'story_generation' | 'scene_splitting' | 'image_generation' | 'completed';
  currentImage?: number;
  totalImages?: number;
  percentage: number;
  message: string;
}

export interface StoryInfo {
  content: string;
  wordCount: number;
}

export interface SceneScriptInfo {
  characterDescription: string;
  styleDescription: string;
  sceneCount: number;
}

export interface ImageInfo {
  sceneNumber: number;
  imageUrl: string;
  generatedAt: Date;
  status: 'pending' | 'generating' | 'completed' | 'failed';
}

export interface ErrorInfo {
  message: string;
  code?: string;
}

export class TaskOrchestrator {
  private env: Env;
  private queueClient: QueueClient;

  constructor(env: Env) {
    this.env = env;
    this.queueClient = new QueueClient(env);
  }

  /**
   * Create a new generation task and add it to the queue
   */
  async createTask(request: TaskRequest): Promise<TaskResponse> {
    const { userId, theme, sceneCount = 20, style = '温馨卡通风格' } = request;

    // Generate unique task ID
    const taskId = crypto.randomUUID();

    try {
      const db = getDb(this.env);

      // Create task record in database
      await db.insert(generationTasks).values({
        id: taskId,
        userId,
        theme,
        sceneCount,
        style,
        status: 'pending',
        workflowStage: 'story',
        storyConfirmed: false,
        scenesConfirmed: false,
        progressPercentage: 0,
        currentStep: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Add job to queue
      await this.queueClient.addJob({
        taskId,
        userId,
        theme,
        sceneCount,
        style,
      });

      console.log(`Task ${taskId} created and queued for user ${userId}`);

      return {
        taskId,
        status: 'pending',
        message: '任务已创建，正在处理中',
      };
    } catch (error) {
      console.error(`Failed to create task ${taskId}:`, error);
      throw new Error(`任务创建失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Create a task with user-provided story content
   * Skips story generation, goes directly to scene splitting
   */
  async createTaskWithStory(request: TaskWithStoryRequest): Promise<TaskResponse> {
    const { userId, theme, storyContent } = request;
    const taskId = crypto.randomUUID();

    try {
      const db = getDb(this.env);

      // Create task record with story already provided
      await db.insert(generationTasks).values({
        id: taskId,
        userId,
        theme,
        sceneCount: 20,
        style: '固定风格',
        status: 'pending',
        workflowStage: 'story',
        storyConfirmed: true, // Story is already confirmed
        scenesConfirmed: false,
        storyContent,
        storyWordCount: storyContent.length,
        progressPercentage: 0,
        currentStep: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Add job to queue to generate scenes
      await this.queueClient.addJob({
        taskId,
        userId,
        theme,
        sceneCount: 20,
        style: '固定风格',
        action: 'generate_scenes',
      });

      console.log(`Task ${taskId} created with user story, queued for scene generation`);

      return {
        taskId,
        status: 'pending',
        message: '任务已创建，正在生成分镜',
      };
    } catch (error) {
      console.error(`Failed to create task with story ${taskId}:`, error);
      throw new Error(`任务创建失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Create a task with user-provided scenes
   * Skips story and scene generation, goes directly to image generation
   */
  async createTaskWithScenes(request: TaskWithScenesRequest): Promise<TaskResponse> {
    const { userId, theme, storyContent, scenes: userScenes } = request;
    const taskId = crypto.randomUUID();

    try {
      const db = getDb(this.env);

      // Create task record with story and scenes already provided
      await db.insert(generationTasks).values({
        id: taskId,
        userId,
        theme,
        sceneCount: userScenes.length,
        style: '固定风格',
        status: 'pending',
        workflowStage: 'scenes',
        storyConfirmed: true,
        scenesConfirmed: true, // Scenes are already confirmed
        storyContent,
        storyWordCount: storyContent.length,
        progressPercentage: 0,
        currentStep: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Create scene records
      for (const scene of userScenes) {
        await db.insert(scenes).values({
          taskId,
          sceneNumber: scene.sceneNumber,
          description: scene.description,
          narrationText: scene.narrationText,
          characterAction: scene.characterAction || null,
          focus: scene.focus || null,
          generationStatus: 'pending',
          isEdited: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      // Add job to queue to generate images
      await this.queueClient.addJob({
        taskId,
        userId,
        theme,
        sceneCount: userScenes.length,
        style: '固定风格',
        action: 'generate_images',
      });

      console.log(`Task ${taskId} created with user scenes, queued for image generation`);

      return {
        taskId,
        status: 'pending',
        message: '任务已创建，正在生成图片',
      };
    } catch (error) {
      console.error(`Failed to create task with scenes ${taskId}:`, error);
      throw new Error(`任务创建失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Get task status and progress information
   */
  async getTaskStatus(taskId: string): Promise<TaskStatusResponse> {
    try {
      const db = getDb(this.env);

      // Get task from database
      const taskResults = await db
        .select()
        .from(generationTasks)
        .where(eq(generationTasks.id, taskId))
        .limit(1);

      if (taskResults.length === 0) {
        throw new Error('任务不存在');
      }

      const task = taskResults[0];

      // Get scenes for this task
      const sceneResults = await db
        .select()
        .from(scenes)
        .where(eq(scenes.taskId, taskId))
        .orderBy(scenes.sceneNumber);

      // Build progress info
      const progress = this.buildProgressInfo(task, sceneResults);

      // Build response
      const response: TaskStatusResponse = {
        taskId,
        status: task.status,
        workflowStage: (task.workflowStage || 'story') as any,
        progress,
      };

      // Add story info if available
      if (task.storyContent) {
        response.story = {
          content: task.storyContent,
          wordCount: task.storyWordCount || 0,
        };
      }

      // Add scene script info if available
      if (task.characterDescription && task.styleDescription) {
        response.sceneScript = {
          characterDescription: task.characterDescription,
          styleDescription: task.styleDescription,
          sceneCount: sceneResults.length,
        };
      }

      // Add images info if available
      if (sceneResults.length > 0) {
        response.images = sceneResults.map((scene) => ({
          sceneNumber: scene.sceneNumber,
          imageUrl: scene.imageUrl || '',
          generatedAt: scene.updatedAt,
          status: scene.generationStatus as 'pending' | 'generating' | 'completed' | 'failed',
        }));
      }

      // Add error info if task failed
      if (task.status === 'failed' && task.errorMessage) {
        response.error = {
          message: task.errorMessage,
        };
      }

      return response;
    } catch (error) {
      console.error(`Failed to get task status for ${taskId}:`, error);
      throw error;
    }
  }

  /**
   * Retry failed scenes for a task
   */
  async retryFailedScenes(taskId: string, sceneNumbers: number[]): Promise<void> {
    try {
      const db = getDb(this.env);

      // Verify task exists
      const taskResults = await db
        .select()
        .from(generationTasks)
        .where(eq(generationTasks.id, taskId))
        .limit(1);

      if (taskResults.length === 0) {
        throw new Error('任务不存在');
      }

      const task = taskResults[0];

      // Reset failed scenes to pending status
      for (const sceneNumber of sceneNumbers) {
        await db
          .update(scenes)
          .set({
            generationStatus: 'pending',
            errorMessage: null,
            updatedAt: new Date(),
          })
          .where(and(
            eq(scenes.taskId, taskId),
            eq(scenes.sceneNumber, sceneNumber)
          ));
      }

      // Create a retry job in the queue
      await this.queueClient.addJob({
        taskId: `${taskId}-retry-${Date.now()}`,
        userId: task.userId,
        theme: task.theme,
        sceneCount: task.sceneCount,
        style: task.style,
      });

      console.log(`Retry job created for task ${taskId}, scenes: ${sceneNumbers.join(', ')}`);
    } catch (error) {
      console.error(`Failed to retry scenes for task ${taskId}:`, error);
      throw error;
    }
  }

  /**
   * Build progress information based on task and scenes
   */
  private buildProgressInfo(task: any, sceneResults: any[]): ProgressInfo {
    const status = task.status;
    const currentStep = task.currentStep || 'story_generation';
    const progressPercentage = task.progressPercentage || 0;

    let message = '';
    let currentImage: number | undefined;
    let totalImages: number | undefined;

    switch (currentStep) {
      case 'story_generation':
        message = '正在生成故事文案...';
        break;

      case 'scene_splitting':
        message = '正在拆解分镜脚本...';
        break;

      case 'image_generation':
        const completedImages = sceneResults.filter(
          (s) => s.generationStatus === 'completed'
        ).length;
        currentImage = completedImages + 1;
        totalImages = sceneResults.length;
        message = `正在生成第${currentImage}张图片...`;
        break;

      case 'completed':
        message = '任务已完成';
        break;

      default:
        message = '正在处理...';
    }

    if (status === 'failed') {
      message = '任务失败';
    } else if (status === 'timeout') {
      message = '任务超时';
    }

    return {
      currentStep: currentStep as any,
      currentImage,
      totalImages,
      percentage: progressPercentage,
      message,
    };
  }
}
