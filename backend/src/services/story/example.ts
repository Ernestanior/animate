/**
 * Example usage of Story Generation Service
 * This file demonstrates how to use the service
 */

import { StoryGenerationService } from './StoryGenerationService';
import { Env } from '../../db';

/**
 * Example: Generate a story
 */
export async function exampleGenerateStory(env: Env) {
  const service = new StoryGenerationService(env);

  try {
    const story = await service.generateStory({
      theme: '拔苗助长的成语故事',
    });

    console.log('Story generated successfully!');
    console.log(`Word count: ${story.wordCount}`);
    console.log(`Content preview: ${story.content.substring(0, 100)}...`);

    return story;
  } catch (error) {
    console.error('Failed to generate story:', error);
    throw error;
  }
}
