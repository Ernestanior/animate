import { Env } from '../db';
import { QueueClient } from './queue-client';
import { TaskQueueJob } from './TaskQueue';

/**
 * Queue processor that handles background task processing
 * Implements concurrency control (max 10 concurrent tasks)
 */
export class QueueProcessor {
  private env: Env;
  private queueClient: QueueClient;
  private isProcessing: boolean = false;
  private maxConcurrent: number;

  constructor(env: Env, maxConcurrent: number = 10) {
    this.env = env;
    this.queueClient = new QueueClient(env);
    this.maxConcurrent = maxConcurrent;
  }

  /**
   * Start processing jobs from the queue
   * This should be called periodically (e.g., via Cron Trigger)
   */
  async processJobs(): Promise<void> {
    if (this.isProcessing) {
      console.log('Already processing jobs, skipping...');
      return;
    }

    this.isProcessing = true;

    try {
      const stats = await this.queueClient.getStats();
      console.log('Queue stats:', stats);

      // Check if we can process more jobs
      const availableSlots = this.maxConcurrent - stats.processing;
      
      if (availableSlots <= 0) {
        console.log('Queue at max capacity, waiting...');
        return;
      }

      // Process available slots
      const promises: Promise<void>[] = [];
      for (let i = 0; i < availableSlots; i++) {
        promises.push(this.processNextJob());
      }

      await Promise.allSettled(promises);
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process the next pending job
   */
  private async processNextJob(): Promise<void> {
    try {
      const job = await this.queueClient.getNextJob();
      
      if (!job) {
        console.log('No pending jobs');
        return;
      }

      console.log(`Processing job ${job.id} for task ${job.taskId}`);

      try {
        // TODO: Implement actual task processing logic
        // This will be implemented in later tasks:
        // 1. Generate story content
        // 2. Split into scenes
        // 3. Generate images
        
        await this.processTask(job);
        
        // Mark job as completed
        await this.queueClient.completeJob(job.id);
        console.log(`Job ${job.id} completed successfully`);
      } catch (error) {
        // Mark job as failed
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        await this.queueClient.failJob(job.id, errorMessage);
        console.error(`Job ${job.id} failed:`, errorMessage);
      }
    } catch (error) {
      console.error('Error processing next job:', error);
    }
  }

  /**
   * Process a single task through the complete generation workflow
   * Now supports step-by-step workflow based on action field
   */
  private async processTask(job: TaskQueueJob): Promise<void> {
    const { taskId, theme, sceneCount, style, action } = job;
    const startTime = Date.now();
    const TASK_TIMEOUT = 20 * 60 * 1000; // 20 minutes

    console.log(`Processing task ${taskId}:`, { theme, sceneCount, style, action });

    try {
      // Import services dynamically to avoid circular dependencies
      const { StoryGenerationService } = await import('../services/story/StoryGenerationService');
      const { SceneSplitterService } = await import('../services/scene/SceneSplitterService');
      const { ImageGenerationService } = await import('../services/image/ImageGenerationService');
      const { getDb, generationTasks, scenes } = await import('../db');
      const { eq } = await import('drizzle-orm');

      const db = getDb(this.env);

      // Determine which step to execute based on action
      if (action === 'generate_scenes') {
        await this.generateScenes(taskId, sceneCount, db);
        return;
      } else if (action === 'generate_images') {
        await this.generateImages(taskId, db);
        return;
      }
      
      // Default: generate story only (new workflow)

      // Default: generate story only (new workflow)
      await this.generateStory(taskId, theme, db);

    } catch (error) {
      // Handle task failure
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`[${taskId}] Task failed:`, errorMessage);

      try {
        const { getDb, generationTasks } = await import('../db');
        const { eq } = await import('drizzle-orm');
        const db = getDb(this.env);

        await db
          .update(generationTasks)
          .set({
            status: 'failed',
            errorMessage,
            completedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(generationTasks.id, taskId));
      } catch (dbError) {
        console.error(`[${taskId}] Failed to update task status:`, dbError);
      }

      // Broadcast error
      try {
        if (this.env.PROGRESS_BROADCASTER) {
          const { ProgressBroadcastClient } = await import('../services/websocket');
          const broadcaster = new ProgressBroadcastClient(this.env, taskId);
          await broadcaster.broadcastError({
            taskId,
            error: {
              message: errorMessage,
            },
            timestamp: Date.now(),
          });
        }
      } catch (broadcastError) {
        console.error(`[${taskId}] Failed to broadcast error:`, broadcastError);
      }

      throw error;
    }
  }

  /**
   * Generate story content only
   */
  private async generateStory(taskId: string, theme: string, db: any): Promise<void> {
    console.log(`[${taskId}] Generating story for theme: ${theme}`);
    
    const { StoryGenerationService } = await import('../services/story/StoryGenerationService');
    const { generationTasks } = await import('../db');
    const { eq } = await import('drizzle-orm');

    await db
      .update(generationTasks)
      .set({
        status: 'processing',
        currentStep: 'story_generation',
        progressPercentage: 10,
        updatedAt: new Date(),
      })
      .where(eq(generationTasks.id, taskId));

    const storyService = new StoryGenerationService(this.env);
    const storyContent = await storyService.generateStory({ theme }, taskId);

    await db
      .update(generationTasks)
      .set({
        storyContent: storyContent.content,
        storyWordCount: storyContent.wordCount,
        status: 'pending',
        workflowStage: 'story',
        progressPercentage: 100,
        currentStep: 'completed',
        updatedAt: new Date(),
      })
      .where(eq(generationTasks.id, taskId));

    console.log(`[${taskId}] Story generated: ${storyContent.wordCount} words`);

    // Broadcast story completion
    try {
      if (this.env.PROGRESS_BROADCASTER) {
        const { ProgressBroadcastClient } = await import('../services/websocket');
        const broadcaster = new ProgressBroadcastClient(this.env, taskId);
        await broadcaster.broadcastProgress({
          taskId,
          status: 'pending',
          progress: {
            currentStep: 'completed',
            percentage: 100,
            message: '故事生成完成，请查看并确认',
          },
          timestamp: Date.now(),
        });
      }
    } catch (error) {
      console.error(`[${taskId}] Failed to broadcast story completion:`, error);
    }
  }

  /**
   * Generate scene script from story
   */
  private async generateScenes(taskId: string, sceneCount: number, db: any): Promise<void> {
    console.log(`[${taskId}] Generating scenes...`);
    
    const { SceneSplitterService } = await import('../services/scene/SceneSplitterService');
    const { generationTasks, scenes } = await import('../db');
    const { eq } = await import('drizzle-orm');

    // Get story content
    const taskResults = await db
      .select()
      .from(generationTasks)
      .where(eq(generationTasks.id, taskId))
      .limit(1);

    if (taskResults.length === 0 || !taskResults[0].storyContent) {
      throw new Error('Story content not found');
    }

    const task = taskResults[0];

    await db
      .update(generationTasks)
      .set({
        status: 'processing',
        currentStep: 'scene_splitting',
        progressPercentage: 30,
        updatedAt: new Date(),
      })
      .where(eq(generationTasks.id, taskId));

    const sceneService = new SceneSplitterService(this.env);
    const sceneScript = await sceneService.splitIntoScenes(
      {
        storyContent: task.storyContent,
        targetSceneCount: sceneCount,
      },
      taskId
    );

    await db
      .update(generationTasks)
      .set({
        characterDescription: sceneScript.characterDescription,
        styleDescription: sceneScript.styleDescription,
        status: 'pending',
        workflowStage: 'scenes',
        progressPercentage: 100,
        currentStep: 'completed',
        updatedAt: new Date(),
      })
      .where(eq(generationTasks.id, taskId));

    // Create scene records in database
    for (const scene of sceneScript.scenes) {
      await db.insert(scenes).values({
        taskId,
        sceneNumber: scene.sceneNumber,
        description: scene.description,
        characterAction: scene.characterAction,
        focus: scene.focus,
        narrationText: scene.narrationText,
        generationStatus: 'pending',
        isEdited: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    console.log(`[${taskId}] Scene script created: ${sceneScript.scenes.length} scenes`);

    // Broadcast scenes completion
    try {
      if (this.env.PROGRESS_BROADCASTER) {
        const { ProgressBroadcastClient } = await import('../services/websocket');
        const broadcaster = new ProgressBroadcastClient(this.env, taskId);
        await broadcaster.broadcastProgress({
          taskId,
          status: 'pending',
          progress: {
            currentStep: 'completed',
            percentage: 100,
            message: '分镜生成完成，请查看并确认',
          },
          timestamp: Date.now(),
        });
      }
    } catch (error) {
      console.error(`[${taskId}] Failed to broadcast scenes completion:`, error);
    }
  }

  /**
   * Generate images for all scenes
   */
  private async generateImages(taskId: string, db: any): Promise<void> {
    console.log(`[${taskId}] Generating images...`);
    
    const { ImageGenerationService } = await import('../services/image/ImageGenerationService');
    const { generationTasks, scenes } = await import('../db');
    const { eq } = await import('drizzle-orm');

    // Get task and scenes
    const taskResults = await db
      .select()
      .from(generationTasks)
      .where(eq(generationTasks.id, taskId))
      .limit(1);

    if (taskResults.length === 0) {
      throw new Error('Task not found');
    }

    const task = taskResults[0];

    const sceneResults = await db
      .select()
      .from(scenes)
      .where(eq(scenes.taskId, taskId))
      .orderBy(scenes.sceneNumber);

    if (sceneResults.length === 0) {
      throw new Error('No scenes found');
    }

    await db
      .update(generationTasks)
      .set({
        status: 'processing',
        currentStep: 'image_generation',
        progressPercentage: 10,
        updatedAt: new Date(),
      })
      .where(eq(generationTasks.id, taskId));

    // Build scene script from database
    const sceneScript = {
      characterDescription: task.characterDescription || '',
      styleDescription: task.styleDescription || '',
      scenes: sceneResults.map((s: any) => ({
        sceneNumber: s.sceneNumber,
        description: s.description,
        characterAction: s.characterAction,
        focus: s.focus,
        narrationText: s.narrationText,
      })),
    };

    const imageService = new ImageGenerationService(this.env);
    
    // Progress callback
    const onProgress = async (progress: number, currentScene: number) => {
      const totalProgress = 10 + Math.floor(90 * progress / 100);
      
      await db
        .update(generationTasks)
        .set({
          progressPercentage: totalProgress,
          updatedAt: new Date(),
        })
        .where(eq(generationTasks.id, taskId));

      // Broadcast progress
      try {
        if (this.env.PROGRESS_BROADCASTER) {
          const { ProgressBroadcastClient } = await import('../services/websocket');
          const broadcaster = new ProgressBroadcastClient(this.env, taskId);
          await broadcaster.broadcastProgress({
            taskId,
            status: 'processing',
            progress: {
              currentStep: 'image_generation',
              percentage: totalProgress,
              currentImage: currentScene,
              totalImages: sceneResults.length,
              message: `正在生成第${currentScene}张图片...`,
            },
            timestamp: Date.now(),
          });
        }
      } catch (error) {
        console.error(`[${taskId}] Failed to broadcast progress:`, error);
      }

      console.log(`[${taskId}] Image generation progress: ${progress}% (scene ${currentScene})`);
    };

    const imageResult = await imageService.generateImageSequence(
      sceneScript,
      taskId,
      onProgress
    );

    console.log(
      `[${taskId}] Image generation completed: ${imageResult.successful.length}/${imageResult.totalCount} successful`
    );

    // Mark task as completed
    const finalStatus = imageResult.successRate >= 0.8 ? 'completed' : 'failed';
    const errorMessage =
      finalStatus === 'failed'
        ? `部分图片生成失败 (${imageResult.failed.length}/${imageResult.totalCount})`
        : null;

    await db
      .update(generationTasks)
      .set({
        status: finalStatus,
        workflowStage: 'completed',
        currentStep: 'completed',
        progressPercentage: 100,
        completedAt: new Date(),
        updatedAt: new Date(),
        errorMessage,
      })
      .where(eq(generationTasks.id, taskId));

    console.log(`[${taskId}] Image generation completed`);

    // Broadcast completion
    try {
      if (this.env.PROGRESS_BROADCASTER) {
        const { ProgressBroadcastClient } = await import('../services/websocket');
        const broadcaster = new ProgressBroadcastClient(this.env, taskId);
        await broadcaster.broadcastCompleted({
          taskId,
          images: imageResult.successful.map((img) => ({
            sceneNumber: img.sceneNumber,
            imageUrl: img.imageUrl,
          })),
          timestamp: Date.now(),
        });
      }
    } catch (error) {
      console.error(`[${taskId}] Failed to broadcast completion:`, error);
    }
  }

  /**
   * Get queue statistics
   */
  async getStats() {
    return this.queueClient.getStats();
  }
}

/**
 * Create a queue processor instance
 */
export function createQueueProcessor(env: Env, maxConcurrent?: number): QueueProcessor {
  return new QueueProcessor(env, maxConcurrent);
}
