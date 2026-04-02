/**
 * Integration Example: How to use Story Generation Service in Task Queue
 * 
 * This demonstrates how Task 4 integrates with the overall system
 */

import { StoryGenerationService } from './StoryGenerationService';
import { Env, getDb, generationTasks } from '../../db';
import { eq } from 'drizzle-orm';

/**
 * Example: Generate story as part of task processing
 * This would be called from the TaskQueue processor
 */
export async function processStoryGeneration(
  env: Env,
  taskId: string,
  theme: string
): Promise<void> {
  const db = getDb(env);

  try {
    // Update task status to story_generation
    await db
      .update(generationTasks)
      .set({
        status: 'story_generation',
        currentStep: 'story_generation',
        progressPercentage: 10,
        updatedAt: new Date(),
      })
      .where(eq(generationTasks.id, taskId));

    console.log(`[Task ${taskId}] Starting story generation for theme: ${theme}`);

    // Create story generation service
    const storyService = new StoryGenerationService(env);

    // Generate story
    const story = await storyService.generateStory({ theme }, taskId);

    console.log(`[Task ${taskId}] Story generated: ${story.wordCount} words`);

    // Update task with story content
    await db
      .update(generationTasks)
      .set({
        storyContent: story.content,
        storyWordCount: story.wordCount,
        progressPercentage: 30,
        updatedAt: new Date(),
      })
      .where(eq(generationTasks.id, taskId));

    console.log(`[Task ${taskId}] Story saved to database`);

    // Next step would be scene splitting (Task 5)
    // await processSceneSplitting(env, taskId, story.content);

  } catch (error) {
    console.error(`[Task ${taskId}] Story generation failed:`, error);

    // Update task with error
    await db
      .update(generationTasks)
      .set({
        status: 'failed',
        errorMessage: error instanceof Error ? error.message : String(error),
        updatedAt: new Date(),
      })
      .where(eq(generationTasks.id, taskId));

    throw error;
  }
}

/**
 * Example: Retry story generation for a failed task
 */
export async function retryStoryGeneration(
  env: Env,
  taskId: string
): Promise<void> {
  const db = getDb(env);

  // Get task details
  const task = await db.query.generationTasks.findFirst({
    where: eq(generationTasks.id, taskId),
  });

  if (!task) {
    throw new Error(`Task ${taskId} not found`);
  }

  if (!task.theme) {
    throw new Error(`Task ${taskId} has no theme`);
  }

  // Reset task status
  await db
    .update(generationTasks)
    .set({
      status: 'pending',
      errorMessage: null,
      updatedAt: new Date(),
    })
    .where(eq(generationTasks.id, taskId));

  // Retry story generation
  await processStoryGeneration(env, taskId, task.theme);
}
