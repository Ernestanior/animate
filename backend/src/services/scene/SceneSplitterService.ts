/**
 * Scene Splitter Service
 * Splits story content into structured scene scripts using LLM API
 */

import { LLMClient } from '../llm/LLMClient';
import { LLMError } from '../llm/types';
import {
  SceneScript,
  SceneSplitterOptions,
  SceneSplitterError,
  Scene,
} from './types';
import { buildSceneSplitterPrompt } from './prompts';
import { Env, getDb, apiLogs } from '../../db';

export class SceneSplitterService {
  private llmClient: LLMClient;
  private env: Env;

  constructor(env: Env) {
    this.env = env;
    this.llmClient = new LLMClient({
      provider: env.LLM_PROVIDER as 'openai' | 'tongyi' | 'gemini',
      apiKey: env.LLM_API_KEY,
      baseUrl: env.LLM_API_BASE_URL,
      timeout: 120000, // 120 seconds for scene generation
      maxRetries: 3,
    });
  }

  /**
   * Split story content into scene script
   */
  async splitIntoScenes(
    options: SceneSplitterOptions,
    taskId?: string
  ): Promise<SceneScript> {
    const { storyContent, targetSceneCount, language = '中文' } = options;
    const startTime = Date.now();

    try {
      console.log(
        `Splitting story into ${targetSceneCount} scenes (${storyContent.length} chars) in ${language}`
      );

      // Build prompt
      const prompt = buildSceneSplitterPrompt(storyContent, targetSceneCount, language);

      // Call LLM API
      const response = await this.llmClient.generate({
        prompt,
        temperature: 0.7,
        maxTokens: 8000, // Increased for 20 scenes
        model: this.env.LLM_MODEL, // Use model from env if specified
      });

      const content = response.content.trim();

      // Parse JSON response
      const sceneScript = this.parseSceneScript(content);

      // Validate scene script
      this.validateSceneScript(sceneScript);

      // Log API call
      await this.logApiCall(
        taskId,
        'llm',
        { storyContent: storyContent.substring(0, 200) + '...', targetSceneCount },
        { sceneScript, usage: response.usage },
        200,
        Date.now() - startTime
      );

      console.log(
        `Scene script generated successfully: ${sceneScript.scenes.length} scenes`
      );

      return sceneScript;
    } catch (error) {
      const duration = Date.now() - startTime;

      // Log error
      await this.logApiCall(
        taskId,
        'llm',
        { storyContent: storyContent.substring(0, 200) + '...', targetSceneCount },
        null,
        error instanceof LLMError ? error.statusCode : undefined,
        duration,
        error instanceof Error ? error.message : String(error)
      );

      // Re-throw as SceneSplitterError
      if (error instanceof SceneSplitterError) {
        throw error;
      }

      if (error instanceof LLMError) {
        throw new SceneSplitterError(
          `Scene splitting failed: ${error.message}`,
          'SPLITTING_FAILED',
          error.retryable
        );
      }

      throw new SceneSplitterError(
        `Scene splitting failed: ${error}`,
        'SPLITTING_FAILED',
        false
      );
    }
  }

  /**
   * Parse JSON response from LLM
   */
  private parseSceneScript(content: string): SceneScript {
    try {
      let jsonContent = content.trim();
      
      // Remove markdown code blocks (```json ... ``` or ``` ... ```)
      if (jsonContent.startsWith('```')) {
        // Find the first newline after opening ```
        const firstNewline = jsonContent.indexOf('\n');
        // Find the closing ```
        const lastBackticks = jsonContent.lastIndexOf('```');
        
        if (firstNewline !== -1 && lastBackticks > firstNewline) {
          jsonContent = jsonContent.substring(firstNewline + 1, lastBackticks).trim();
        } else {
          // If we can't find proper closing, just remove the opening ```json or ```
          jsonContent = jsonContent.replace(/^```(?:json)?\s*\n?/, '').replace(/```\s*$/, '').trim();
        }
      }

      // Parse JSON
      const parsed = JSON.parse(jsonContent);

      // Validate basic structure
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Response is not a valid object');
      }

      return parsed as SceneScript;
    } catch (error) {
      // Log the raw content for debugging
      console.error('Failed to parse scene script. Raw content:', content.substring(0, 500));
      throw new SceneSplitterError(
        `Failed to parse JSON response: ${error instanceof Error ? error.message : String(error)}`,
        'INVALID_JSON',
        true
      );
    }
  }

  /**
   * Validate scene script structure and content
   */
  private validateSceneScript(sceneScript: SceneScript): void {
    // Check required fields
    if (!sceneScript.characterDescription) {
      throw new SceneSplitterError(
        'Missing characterDescription field',
        'MISSING_FIELDS',
        true
      );
    }

    if (!sceneScript.styleDescription) {
      throw new SceneSplitterError(
        'Missing styleDescription field',
        'MISSING_FIELDS',
        true
      );
    }

    if (!Array.isArray(sceneScript.scenes)) {
      throw new SceneSplitterError(
        'scenes field must be an array',
        'MISSING_FIELDS',
        true
      );
    }

    // Validate scene count (15-30)
    const sceneCount = sceneScript.scenes.length;
    if (sceneCount < 15 || sceneCount > 30) {
      throw new SceneSplitterError(
        `Scene count (${sceneCount}) is outside the valid range (15-30)`,
        'SCENE_COUNT_INVALID',
        true
      );
    }

    // Validate each scene
    sceneScript.scenes.forEach((scene, index) => {
      this.validateScene(scene, index);
    });
  }

  /**
   * Validate individual scene structure
   */
  private validateScene(scene: Scene, index: number): void {
    const requiredFields = [
      'sceneNumber',
      'description',
      'characterAction',
      'focus',
      'narrationText',
    ];

    for (const field of requiredFields) {
      if (!(field in scene) || scene[field as keyof Scene] === null || scene[field as keyof Scene] === undefined) {
        throw new SceneSplitterError(
          `Scene ${index + 1} is missing required field: ${field}`,
          'MISSING_FIELDS',
          true
        );
      }
    }

    // Validate scene number
    if (typeof scene.sceneNumber !== 'number' || scene.sceneNumber <= 0) {
      throw new SceneSplitterError(
        `Scene ${index + 1} has invalid sceneNumber: ${scene.sceneNumber}`,
        'MISSING_FIELDS',
        true
      );
    }

    // Validate string fields are not empty
    const stringFields: (keyof Scene)[] = [
      'description',
      'characterAction',
      'focus',
      'narrationText',
    ];

    for (const field of stringFields) {
      const value = scene[field];
      if (typeof value !== 'string' || value.trim().length === 0) {
        throw new SceneSplitterError(
          `Scene ${index + 1} has empty or invalid ${field}`,
          'MISSING_FIELDS',
          true
        );
      }
    }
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
