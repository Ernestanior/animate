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
    this.jimengClient = new JimengAPIClient({
      apiKey: env.JIMENG_API_KEY,
      baseUrl: env.JIMENG_API_BASE_URL,
      timeout: 60000, // 60 seconds
      maxRetries: 3,
    });
    
    // Use style reference image URL from environment or default
    // For now, we'll use a placeholder - you need to upload the image to R2 or a public URL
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
        'evolink',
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
        'evolink',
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
        // Build generation context with fixed style reference
        const context: GenerationContext = {
          characterDescription: sceneScript.characterDescription,
          styleDescription: sceneScript.styleDescription,
          referenceImageUrl: this.styleReferenceUrl || undefined,
          referenceStrength: this.styleReferenceUrl ? 0.7 : undefined, // Higher strength for style consistency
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
    // 使用纯英文提示词，避免任何中文字符导致生成文字
    // 翻译场景描述为简单的英文关键词
    const englishPrompt = this.translateToEnglishKeywords(
      scene.description,
      scene.characterAction,
      scene.focus,
      context.characterDescription,
      context.styleDescription
    );

    // 极强的负面提示词 - 多种语言和表达方式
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
      prompt: englishPrompt,
      negativePrompt,
      width: 1280, // 16:9 横屏，固定尺寸
      height: 720,
      style: 'cartoon',
      seed: context.seed, // 添加种子参数
    };

    // Add reference images for style consistency
    // 优先使用多张参考图，其次使用单张参考图
    if (context.referenceImageUrls && context.referenceImageUrls.length > 0) {
      params.referenceImage = context.referenceImageUrls.join(','); // 多张图用逗号分隔
      params.referenceStrength = context.referenceStrength || 0.7;
    } else if (context.referenceImageUrl) {
      params.referenceImage = context.referenceImageUrl;
      params.referenceStrength = context.referenceStrength || 0.6;
    }

    return params;
  }

  /**
   * 将中文场景描述转换为英文关键词
   * 避免中文提示词导致生成中文文字
   */
  private translateToEnglishKeywords(
    description: string,
    characterAction: string,
    focus: string,
    characterDescription: string,
    styleDescription: string
  ): string {
    // 第一部分：全局固定元素（确保每张图都包含这些）
    const globalStyle = 'simple 2D cartoon illustration, bright soft colors, clean flat design, warm and cute, children book style';
    
    // 第二部分：一致性约束（强调保持统一）
    const consistencyConstraints = 'IMPORTANT: maintain consistent art style, same character appearance, same color palette, same drawing technique throughout all scenes';
    
    // 第三部分：角色和风格（全局设定）
    const globalCharacterAndStyle = [
      characterDescription ? `Character: ${characterDescription}` : '',
      styleDescription ? `Style: ${styleDescription}` : '',
    ].filter(Boolean).join(', ');
    
    // 第四部分：当前场景的具体内容
    const sceneSpecific = [
      description,
      characterAction,
      focus,
    ].filter(Boolean).join(', ');
    
    // 组合：全局元素放在最前面，确保AI优先考虑
    return [
      globalStyle,
      consistencyConstraints,
      globalCharacterAndStyle,
      `Scene: ${sceneSpecific}`,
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
        const startTime = Date.now();

        // Call EvoLink API (async task mode)
        // Step 1: Submit task
        const response = await this.jimengClient.generateImage(params);
        
        // Step 2: Wait for completion (polls automatically)
        const imageUrl = await this.jimengClient.waitForCompletion(
          response.taskId,
          120000 // 2 minutes
        );

        const duration = Date.now() - startTime;

        // Log successful API call
        await this.logApiCall(
          taskId,
          'evolink',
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
