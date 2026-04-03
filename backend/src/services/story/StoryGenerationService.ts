/**
 * Story Generation Service
 * Generates children's story content using LLM API
 */

import { LLMClient } from '../llm/LLMClient';
import { LLMError } from '../llm/types';
import { StoryContent, StoryGenerationOptions, StoryGenerationError } from './types';
import { buildStoryGenerationPrompt } from './prompts';
import { Env, getDb, apiLogs } from '../../db';

export class StoryGenerationService {
  private llmClient: LLMClient;
  private env: Env;

  constructor(env: Env) {
    this.env = env;
    this.llmClient = new LLMClient({
      provider: env.LLM_PROVIDER as 'openai' | 'tongyi' | 'gemini',
      apiKey: env.LLM_API_KEY,
      baseUrl: env.LLM_API_BASE_URL,
      timeout: 30000, // 30 seconds
      maxRetries: 3,
    });
  }

  /**
   * Generate story content from theme
   */
  async generateStory(
    options: StoryGenerationOptions,
    taskId?: string
  ): Promise<StoryContent> {
    const { theme, wordCount = '500-1000', language = '中文' } = options;
    const startTime = Date.now();

    try {
      console.log(`Generating story for theme: ${theme} in ${language}, wordCount: ${wordCount}`);

      // Build prompt
      const prompt = buildStoryGenerationPrompt(theme, wordCount, language);

      // Call LLM API
      const response = await this.llmClient.generate({
        prompt,
        temperature: 0.7,
        maxTokens: 8000, // Increased to ensure complete story
        model: this.env.LLM_MODEL, // Use model from env if specified
      });

      const content = response.content.trim();
      const actualWordCount = this.countChineseWords(content);

      console.log(`Story generated: ${actualWordCount} words (requested: ${wordCount})`);

      const storyContent: StoryContent = {
        content,
        wordCount: actualWordCount,
        generatedAt: new Date(),
      };

      // Log API call
      await this.logApiCall(
        taskId,
        'llm',
        { theme, wordCount, prompt },
        { content, wordCount: actualWordCount, usage: response.usage },
        200,
        Date.now() - startTime
      );

      console.log(`Story generated successfully: ${actualWordCount} words`);

      return storyContent;
    } catch (error) {
      const duration = Date.now() - startTime;

      // Log error
      await this.logApiCall(
        taskId,
        'llm',
        { theme },
        null,
        error instanceof LLMError ? error.statusCode : undefined,
        duration,
        error instanceof Error ? error.message : String(error)
      );

      // Re-throw as StoryGenerationError
      if (error instanceof StoryGenerationError) {
        throw error;
      }

      if (error instanceof LLMError) {
        throw new StoryGenerationError(
          `Story generation failed: ${error.message}`,
          'GENERATION_FAILED',
          error.retryable
        );
      }

      throw new StoryGenerationError(
        `Story generation failed: ${error}`,
        'GENERATION_FAILED',
        false
      );
    }
  }

  /**
   * Count Chinese words (characters)
   * For Chinese text, we count characters as words
   */
  private countChineseWords(text: string): number {
    // Remove whitespace and count characters
    // This is a simplified approach for Chinese text
    const cleanText = text.replace(/\s+/g, '');
    return cleanText.length;
  }

  /**
   * Log API call to database
   */
  private async logApiCall(
    taskId: string | undefined,
    serviceName: string,
    requestPayload: any,
    responsePayload: any,
    statusCode: number | undefined,
    durationMs: number,
    errorMessage?: string
  ): Promise<void> {
    try {
      const db = getDb(this.env);

      await db.insert(apiLogs).values({
        taskId: taskId || null,
        serviceName,
        requestPayload: JSON.stringify(requestPayload),
        responsePayload: responsePayload ? JSON.stringify(responsePayload) : null,
        statusCode: statusCode || null,
        errorMessage: errorMessage || null,
        durationMs,
      });
    } catch (error) {
      // Don't fail the main operation if logging fails
      console.error('Failed to log API call:', error);
    }
  }
}
