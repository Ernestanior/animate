/**
 * EvoLink AI API Client (Seedream)
 * Handles image generation requests to EvoLink AI service
 * Uses async task workflow: Submit → Poll → Get Result
 */

import {
  JimengImageParams,
  JimengResponse,
  JimengTaskStatus,
  ImageGenerationError,
} from './types';

export interface JimengConfig {
  apiKey: string;
  baseUrl: string;
  timeout?: number;
  maxRetries?: number;
}

export class JimengAPIClient {
  private config: JimengConfig;

  constructor(config: JimengConfig) {
    this.config = {
      timeout: 120000, // 120 seconds for image generation
      maxRetries: 3,
      ...config,
    };
  }

  /**
   * Generate image using EvoLink AI API (Seedream model)
   * Step 1: Submit task and get task_id
   */
  async generateImage(params: JimengImageParams): Promise<JimengResponse> {
    const startTime = Date.now();

    try {
      console.log('Calling EvoLink AI API to generate image');

      // Build request body according to EvoLink documentation
      const requestBody: any = {
        model: 'doubao-seedream-4.0', // Seedream 4.0 model
        prompt: params.prompt,
        n: 1, // Generate 1 image
        size: `${params.width}x${params.height}`, // Fixed size for consistency
      };

      // Add negative prompt if provided
      if (params.negativePrompt) {
        requestBody.negative_prompt = params.negativePrompt;
      }

      // Add seed for reproducibility
      if (params.seed !== undefined) {
        requestBody.seed = params.seed;
        console.log('Using seed:', params.seed);
      }

      // Add reference images if provided (for style consistency)
      // Support multiple reference images (up to 10 according to docs)
      if (params.referenceImage && params.referenceImage.trim()) {
        const imageUrls = params.referenceImage.split(',').map(url => url.trim()).filter(Boolean);
        console.log(`Adding ${imageUrls.length} reference image(s):`, imageUrls);
        requestBody.image_urls = imageUrls;
        // Add prompt_priority to balance between prompt and reference
        requestBody.prompt_priority = 0.5; // 0.5 = balanced between prompt and reference
      }

      console.log('Request body:', JSON.stringify(requestBody, null, 2));

      const response = await this.fetchWithTimeout(
        `${this.config.baseUrl}/images/generations`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.config.apiKey}`,
          },
          body: JSON.stringify(requestBody),
        }
      );

      const responseText = await response.text();
      console.log('Response status:', response.status);
      console.log('Response body:', responseText);

      if (!response.ok) {
        console.error(`EvoLink API error response: ${responseText}`);
        throw new Error(`HTTP ${response.status}: ${responseText}`);
      }

      const data = JSON.parse(responseText) as any;

      // EvoLink returns 'id' (not 'task_id') for async processing
      const taskId = data.id || data.task_id;
      
      if (!taskId) {
        throw new ImageGenerationError(
          'Invalid response from EvoLink API: no task id',
          'INVALID_RESPONSE',
          undefined,
          false
        );
      }

      const duration = Date.now() - startTime;
      console.log(`EvoLink API task submitted in ${duration}ms, task_id: ${taskId}`);

      return {
        taskId: taskId,
        status: data.status || 'pending',
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`EvoLink API call failed after ${duration}ms:`, error);
      throw this.handleError(error);
    }
  }

  /**
   * Check task status
   * Step 2: Poll for task completion
   */
  async checkTaskStatus(taskId: string): Promise<JimengTaskStatus> {
    try {
      const response = await this.fetchWithTimeout(
        `${this.config.baseUrl}/tasks/${taskId}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${this.config.apiKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = (await response.json()) as any;

      // EvoLink task response format:
      // status: "pending" | "processing" | "completed" | "failed"
      // results: ["https://..."] when completed (array of URLs, not objects)
      
      let imageUrl: string | undefined;
      if (data.status === 'completed' && data.results && data.results.length > 0) {
        // Results is an array of URL strings directly
        imageUrl = typeof data.results[0] === 'string' ? data.results[0] : data.results[0].url;
      }

      return {
        taskId: data.task_id || taskId,
        status: data.status || 'pending',
        imageUrl,
        error: data.error,
        progress: data.progress,
      };
    } catch (error) {
      console.error('Failed to check EvoLink task status:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Wait for image generation to complete
   * Polls the API until the task is completed or failed
   */
  async waitForCompletion(
    taskId: string,
    maxWaitTime: number = 120000 // 2 minutes default
  ): Promise<string> {
    const startTime = Date.now();
    const pollInterval = 3000; // 3 seconds (start with shorter interval)
    let pollCount = 0;

    console.log(`Waiting for task ${taskId} to complete...`);

    while (Date.now() - startTime < maxWaitTime) {
      pollCount++;
      
      const status = await this.checkTaskStatus(taskId);
      console.log(`Poll ${pollCount}: status=${status.status}`);

      if (status.status === 'completed' && status.imageUrl) {
        const duration = Date.now() - startTime;
        console.log(`Image generation completed for task ${taskId} in ${duration}ms`);
        return status.imageUrl;
      }

      if (status.status === 'failed') {
        const errorMsg = typeof status.error === 'string' 
          ? status.error 
          : JSON.stringify(status.error) || 'Unknown error';
        throw new ImageGenerationError(
          `Image generation failed: ${errorMsg}`,
          'GENERATION_FAILED',
          undefined,
          false
        );
      }

      // Adaptive polling: increase interval after 20 seconds
      const currentInterval = Date.now() - startTime > 20000 ? 5000 : pollInterval;
      await this.sleep(currentInterval);
    }

    throw new ImageGenerationError(
      'Image generation timeout',
      'TIMEOUT',
      undefined,
      true
    );
  }

  /**
   * Fetch with timeout support
   */
  private async fetchWithTimeout(
    url: string,
    options: RequestInit
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      if ((error as Error).name === 'AbortError') {
        throw new ImageGenerationError(
          'Request timeout',
          'TIMEOUT',
          undefined,
          true
        );
      }
      throw error;
    }
  }

  /**
   * Handle API errors
   */
  private handleError(error: unknown): ImageGenerationError {
    if (error instanceof ImageGenerationError) {
      return error;
    }

    if (error instanceof Error) {
      // Check for timeout
      if (
        error.message.includes('timeout') ||
        error.message.includes('ETIMEDOUT')
      ) {
        return new ImageGenerationError(
          'EvoLink API request timeout',
          'TIMEOUT',
          undefined,
          true
        );
      }

      // Check for rate limit (HTTP 429)
      if (error.message.includes('429')) {
        return new ImageGenerationError(
          'EvoLink API rate limit exceeded',
          'RATE_LIMIT',
          429,
          true
        );
      }

      // Check for server errors (5xx)
      const statusMatch = error.message.match(/HTTP (\d+)/);
      if (statusMatch) {
        const statusCode = parseInt(statusMatch[1]);
        return new ImageGenerationError(
          `EvoLink API error: ${error.message}`,
          'API_ERROR',
          statusCode,
          statusCode >= 500
        );
      }

      return new ImageGenerationError(
        `EvoLink API error: ${error.message}`,
        'API_ERROR',
        undefined,
        false
      );
    }

    // Unknown error
    return new ImageGenerationError(
      `Unknown error: ${error}`,
      'API_ERROR',
      undefined,
      false
    );
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
