/**
 * Image Generation Service
 * Generates images for story scenes using Jimeng AI
 */

import { JimengAPIClient } from './JimengAPIClient';
import { Scene, SceneScript } from '../scene/types';
import {
  GeneratedImage,
  GenerationContext,
  ImageGenerationResult,
  FailedScene,
  ImageGenerationError,
  JimengImageParams,
} from './types';
import { Env, getDb, apiLogs, scenes } from '../../db';
import { eq, and } from 'drizzle-orm';

export class ImageGenerationService {
  private jimengClient: JimengAPIClient;
  private env: Env;
  private styleReferenceUrl: string;

  constructor(env: Env) {
    this.env = env;
    
    // 使用自营API替代EvoLink
    this.jimengClient = new JimengAPIClient({
      apiKey: env.CUSTOM_API_KEY || env.JIMENG_API_KEY,
      baseUrl: env.CUSTOM_API_BASE_URL || env.JIMENG_API_BASE_URL,
      timeout: 60000, // 60 seconds
      maxRetries: 3,
    });
    
    // Use style reference image URL from environment or default
    this.styleReferenceUrl = env.STYLE_REFERENCE_URL || '';
  }

  /**
   * Generate a cover image for a story
   */
  async generateCoverImage(
    theme: string,
    language: string = '中文',
    taskId?: string
  ): Promise<GeneratedImage> {
    const startTime = Date.now();

    try {
      console.log(`Generating cover image for theme: ${theme}`);

      // 构建封面图提示词
      const coverPrompt = this.buildCoverPrompt(theme, language);

      const params: JimengImageParams = {
        prompt: coverPrompt,
        negativePrompt: [
          'text', 'words', 'letters', 'numbers', 'characters', 'writing', 'typography',
          'alphabet', 'font', 'label', 'caption', 'subtitle', 'title', 'watermark',
          '文字', '字母', '数字', '文本', '汉字', '标签',
          'blurry', 'low quality', 'distorted', 'deformed',
        ].join(', '),
        width: 1280,
        height: 720,
        style: 'cartoon',
      };

      // Call API
      const response = await this.jimengClient.generateImage(params);
      const imageUrl = await this.jimengClient.waitForCompletion(response.taskId, 120000);

      const duration = Date.now() - startTime;

      // Log API call
      await this.logApiCall(
        taskId,
        'custom-api',
        { type: 'cover', theme, params },
        { taskId: response.taskId, imageUrl },
        200,
        duration
      );

      console.log(`Cover image generated successfully: ${imageUrl}`);

      return {
        sceneNumber: 0, // 封面图使用0
        imageUrl,
        jimengTaskId: response.taskId,
        generatedAt: new Date(),
        status: 'completed',
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error('Failed to generate cover image:', error);

      await this.logApiCall(
        taskId,
        'custom-api',
        { type: 'cover', theme },
        null,
        error instanceof ImageGenerationError ? error.statusCode : undefined,
        duration,
        error instanceof Error ? error.message : String(error)
      );

      throw error;
    }
  }

  /**
   * Build cover image prompt
   */
  private buildCoverPrompt(theme: string, language: string): string {
    // 封面图需要更吸引人，展示故事主题
    return [
      'Children book cover illustration',
      'Colorful and attractive design',
      'Simple 2D cartoon style',
      'Bright soft colors',
      'Warm and inviting atmosphere',
      'Main character in center',
      'Story theme background',
      `Theme: ${theme}`,
      'Professional children book cover quality',
      'Eye-catching composition',
    ].join(', ');
  }

  /**
   * Generate a single image for a scene
   */
  async generateImage(
    scene: Scene,
    context: GenerationContext,
    taskId?: string
  ): Promise<GeneratedImage> {
    const startTime = Date.now();

    try {
      console.log(`Generating image for scene ${scene.sceneNumber}`);

      // Build image generation parameters
      const params = this.buildImageParams(scene, context);

      // Call Jimeng API with retry
      const result = await this.generateWithRetry(
        scene.sceneNumber,
        params,
        taskId
      );

      console.log(
        `Image generated successfully for scene ${scene.sceneNumber}`
      );

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(
        `Failed to generate image for scene ${scene.sceneNumber}:`,
        error
      );

      // Log error
      await this.logApiCall(
        taskId,
        'jimeng',
        { sceneNumber: scene.sceneNumber, params: this.buildImageParams(scene, context) },
        null,
        error instanceof ImageGenerationError ? error.statusCode : undefined,
        duration,
        error instanceof Error ? error.message : String(error)
      );

      throw error;
    }
  }

  /**
   * Generate images for all scenes in a sequence
   * Now uses fixed style reference image for all scenes
   */
  async generateImageSequence(
    sceneScript: SceneScript,
    taskId: string,
    onProgress?: (progress: number, currentScene: number) => void
  ): Promise<ImageGenerationResult> {
    const results: GeneratedImage[] = [];
    const failures: FailedScene[] = [];

    console.log(
      `Starting image generation for ${sceneScript.scenes.length} scenes with fixed style reference`
    );

    if (this.styleReferenceUrl) {
      console.log(`Using style reference: ${this.styleReferenceUrl}`);
    } else {
      console.warn('No style reference URL configured - images may have inconsistent style');
    }

    for (let i = 0; i < sceneScript.scenes.length; i++) {
      const scene = sceneScript.scenes[i];

      try {
        // Build generation context
        const context: GenerationContext = {
          mainCharacter: sceneScript.mainCharacter,
          characterTransformations: sceneScript.characterTransformations,
          supportingCharacters: sceneScript.supportingCharacters,
          styleDescription: sceneScript.styleDescription,
          referenceImageUrl: this.styleReferenceUrl || undefined,
          referenceStrength: this.styleReferenceUrl ? 0.7 : undefined,
        };

        // Generate image
        const image = await this.generateImage(scene, context, taskId);
        results.push(image);

        // Update progress
        if (onProgress) {
          const progress = ((i + 1) / sceneScript.scenes.length) * 100;
          onProgress(progress, scene.sceneNumber);
        }
      } catch (error) {
        // Record failure but continue with other scenes
        console.error(
          `Scene ${scene.sceneNumber} failed, continuing with other scenes`
        );

        failures.push({
          sceneNumber: scene.sceneNumber,
          error: error instanceof Error ? error.message : String(error),
        });

        results.push({
          sceneNumber: scene.sceneNumber,
          imageUrl: '',
          jimengTaskId: '',
          generatedAt: new Date(),
          status: 'failed',
          error: error instanceof Error ? error.message : String(error),
        });

        // Mark scene as failed in database
        await this.markSceneAsFailed(
          taskId,
          scene.sceneNumber,
          error instanceof Error ? error.message : String(error)
        );
      }
    }

    const successRate = results.filter((r) => r.status !== 'failed').length / sceneScript.scenes.length;

    console.log(
      `Image generation completed: ${results.length - failures.length}/${sceneScript.scenes.length} successful`
    );

    return {
      successful: results.filter((r) => r.status !== 'failed'),
      failed: failures,
      totalCount: sceneScript.scenes.length,
      successRate,
    };
  }

  /**
   * Build image generation parameters
   */
  private buildImageParams(
    scene: Scene,
    context: GenerationContext
  ): JimengImageParams {
    // 构建场景提示词
    const scenePrompt = this.buildScenePrompt(scene, context);

    // 极强的负面提示词
    const negativePrompt = [
      // 英文
      'text', 'words', 'letters', 'numbers', 'characters', 'writing', 'typography',
      'alphabet', 'font', 'label', 'caption', 'subtitle', 'title', 'watermark',
      'speech bubble', 'dialogue', 'sign', 'banner', 'poster text',
      // 中文
      '文字', '字母', '数字', '文本', '汉字', '标签', '对话框', '字体',
      '标题', '水印', '气泡', '对话', '招牌', '横幅', '海报文字',
      // 其他质量问题
      'blurry', 'low quality', 'distorted', 'deformed',
      '模糊', '低质量', '变形', '扭曲',
    ].join(', ');

    const params: JimengImageParams = {
      prompt: scenePrompt,
      negativePrompt,
      width: 1280,
      height: 720,
      style: 'cartoon',
      seed: context.seed,
    };

    // Add reference images for style consistency
    if (context.referenceImageUrls && context.referenceImageUrls.length > 0) {
      params.referenceImage = context.referenceImageUrls.join(',');
      params.referenceStrength = context.referenceStrength || 0.7;
    } else if (context.referenceImageUrl) {
      params.referenceImage = context.referenceImageUrl;
      params.referenceStrength = context.referenceStrength || 0.6;
    }

    return params;
  }

  /**
   * 构建场景提示词
   * 根据场景中的角色动态构建
   */
  private buildScenePrompt(
    scene: Scene,
    context: GenerationContext
  ): string {
    const parts: string[] = [];

    // 全局风格
    parts.push('simple 2D cartoon illustration, bright soft colors, clean flat design, warm and cute, children book style');

    // 风格描述
    if (context.styleDescription) {
      parts.push(`Style: ${context.styleDescription}`);
    }

    // 主角描述（如果场景包含主角）
    if (scene.hasMainCharacter) {
      let mainCharDesc = '';
      
      // 如果有形态变化，使用对应形态的描述
      if (scene.mainCharacterForm && context.characterTransformations && context.characterTransformations[scene.mainCharacterForm]) {
        mainCharDesc = `Main character (${scene.mainCharacterForm}): ${context.characterTransformations[scene.mainCharacterForm]}`;
      } else if (context.mainCharacter) {
        mainCharDesc = `Main character: ${context.mainCharacter}`;
      }
      
      if (mainCharDesc) {
        parts.push(mainCharDesc);
      }
    }

    // 配角描述（如果场景包含配角）
    if (scene.supportingCharacters && scene.supportingCharacters.length > 0 && context.supportingCharacters) {
      const supportingDescs = scene.supportingCharacters
        .map(name => {
          const desc = context.supportingCharacters![name];
          return desc ? `${name}: ${desc}` : null;
        })
        .filter(Boolean);
      
      if (supportingDescs.length > 0) {
        parts.push(`Supporting characters: ${supportingDescs.join(', ')}`);
      }
    }

    // 场景描述
    parts.push(`Scene: ${scene.description}`);

    return parts.join('. ');
  }

  /**
   * 将场景描述转换为英文关键词（已废弃，使用buildScenePrompt）
   */
  private translateToEnglishKeywords(
    description: string,
    characterAction: string,
    focus: string,
    characterDescription: string,
    styleDescription: string
  ): string {
    // 全局风格
    const globalStyle = 'simple 2D cartoon illustration, bright soft colors, clean flat design, warm and cute, children book style';
    
    // 风格描述
    const style = styleDescription ? `Style: ${styleDescription}` : '';
    
    // 场景描述（已经是综合描述）
    const sceneDesc = `Scene: ${description}`;
    
    // 组合提示词
    return [
      globalStyle,
      style,
      sceneDesc,
    ].filter(Boolean).join('. ');
  }

  /**
   * Generate image with retry mechanism (exponential backoff)
   */
  private async generateWithRetry(
    sceneNumber: number,
    params: JimengImageParams,
    taskId?: string,
    maxRetries: number = 3
  ): Promise<GeneratedImage> {
    let lastError: Error | undefined;
    let retryCount = 0;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response = await this.jimengClient.generateImage(params);
        
        // Check if it's a synchronous response (image already generated)
        if (response.status === 'completed' && response.imageUrl) {
          // Sync API - image is ready immediately
          console.log(`Sync API: Image ready immediately`);
          const duration = Date.now() - startTime;

          await this.logApiCall(
            taskId,
            'custom-api',
            { sceneNumber, params },
            { taskId: response.taskId, imageUrl: response.imageUrl },
            200,
            duration
          );

          if (taskId) {
            await this.updateSceneRetryCount(taskId, sceneNumber, retryCount);
          }

          return {
            sceneNumber,
            imageUrl: response.imageUrl,
            jimengTaskId: response.taskId,
            generatedAt: new Date(),
            status: 'completed',
          };
        }
        
        // Async API - need to wait for completion
        const imageUrl = await this.jimengClient.waitForCompletion(
          response.taskId,
          120000 // 2 minutes
        );

        const duration = Date.now() - startTime;

        // Log successful API call
        await this.logApiCall(
          taskId,
          'custom-api',
          { sceneNumber, params },
          { taskId: response.taskId, imageUrl },
          200,
          duration
        );

        // Update retry count in database if this scene exists
        if (taskId) {
          await this.updateSceneRetryCount(taskId, sceneNumber, retryCount);
        }

        console.log(`Image URL for scene ${sceneNumber}: ${imageUrl}`);

        return {
          sceneNumber,
          imageUrl,
          jimengTaskId: response.taskId,
          generatedAt: new Date(),
          status: 'completed',
        };
      } catch (error) {
        lastError = error as Error;
        retryCount = attempt;

        console.error(
          `Attempt ${attempt}/${maxRetries} failed for scene ${sceneNumber}:`,
          error
        );

        // Don't retry on non-retryable errors
        if (error instanceof ImageGenerationError && !error.retryable) {
          throw error;
        }

        // Don't retry on last attempt
        if (attempt === maxRetries) {
          throw new ImageGenerationError(
            `Scene ${sceneNumber} generation failed after ${maxRetries} retries: ${lastError.message}`,
            'GENERATION_FAILED',
            undefined,
            false
          );
        }

        // Exponential backoff with jitter
        const delay = Math.pow(2, attempt) * 1000;
        const jitter = Math.random() * 1000;
        console.log(`Retrying after ${delay + jitter}ms`);
        await this.sleep(delay + jitter);
      }
    }

    throw lastError!;
  }

  /**
   * Verify image URL is accessible
   */
  private async verifyImageUrl(url: string): Promise<void> {
    try {
      const response = await fetch(url, { method: 'HEAD' });
      if (!response.ok) {
        throw new ImageGenerationError(
          `Image URL not accessible: HTTP ${response.status}`,
          'INVALID_RESPONSE',
          response.status,
          false
        );
      }
    } catch (error) {
      console.error('Failed to verify image URL:', error);
      throw new ImageGenerationError(
        'Failed to verify image URL accessibility',
        'INVALID_RESPONSE',
        undefined,
        false
      );
    }
  }

  /**
   * Mark scene as failed in database
   */
  private async markSceneAsFailed(
    taskId: string,
    sceneNumber: number,
    errorMessage: string
  ): Promise<void> {
    try {
      const db = getDb(this.env);

      await db
        .update(scenes)
        .set({
          generationStatus: 'failed',
          errorMessage,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(scenes.taskId, taskId),
            eq(scenes.sceneNumber, sceneNumber)
          )
        );
    } catch (error) {
      console.error('Failed to mark scene as failed:', error);
    }
  }

  /**
   * Update scene retry count in database
   */
  private async updateSceneRetryCount(
    taskId: string,
    sceneNumber: number,
    retryCount: number
  ): Promise<void> {
    try {
      const db = getDb(this.env);

      await db
        .update(scenes)
        .set({
          retryCount,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(scenes.taskId, taskId),
            eq(scenes.sceneNumber, sceneNumber)
          )
        );
    } catch (error) {
      console.error('Failed to update retry count:', error);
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

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
