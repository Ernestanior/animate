/**
 * Custom API Client (OpenAI-compatible)
 * Supports both sync and async image generation APIs
 * Handles image generation requests to custom self-hosted API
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
   * Generate image using Custom API (OpenAI-compatible format)
   * Step 1: Submit task and get task_id or direct image URL
   */
  async generateImage(params: JimengImageParams): Promise<JimengResponse> {
    const startTime = Date.now();

    try {
      console.log('Calling Custom API to generate image');

      // Try OpenAI-compatible format first
      const requestBody: any = {
        model: 'dall-e-3', // Most custom APIs use this
        prompt: params.prompt,
        n: 1,
        size: '1024x1024', // Standard size
        quality: 'standard',
      };

      // Add negative prompt if API supports it (some do via extra params)
      if (params.negativePrompt) {
        requestBody.negative_prompt = params.negativePrompt;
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
        console.error(`Custom API error response: ${responseText}`);
        throw new Error(`HTTP ${response.status}: ${responseText}`);
      }

      const data = JSON.parse(responseText) as any;

      // Check if it's synchronous (OpenAI style) or async (EvoLink style)
      if (data.data && data.data[0] && data.data[0].url) {
        // Synchronous response (OpenAI style) - image is ready immediately
        console.log('Detected synchronous API response');
        const duration = Date.now() - startTime;
        console.log(`Custom API image generated in ${duration}ms`);
        return {
          taskId: `sync-${Date.now()}`,
          status: 'completed',
          imageUrl: data.data[0].url,
        };
      } else if (data.id || data.task_id) {
        // Async response (EvoLink style) - need to poll
        const taskId = data.id || data.task_id;
        console.log('Detected async API response, task_id:', taskId);
        return {
          taskId: taskId,
          status: data.status || 'pending',
        };
      } else {
        throw new ImageGenerationError(
          'Invalid response from Custom API: no image URL or task ID',
          'INVALID_RESPONSE',
          undefined,
          false
        );
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`Custom API call failed after ${duration}ms:`, error);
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
   * Handles both sync (returns immediately) and async (polls) responses
   */
  async waitForCompletion(
    taskId: string,
    maxWaitTime: number = 120000 // 2 minutes default
  ): Promise<string> {
    // If taskId starts with 'custom-', it's a sync response and we already have the URL
    // This is a workaround - the imageUrl should be passed differently
    // For now, we'll poll anyway to maintain compatibility
    
    const startTime = Date.now();
    const pollInterval = 3000; // 3 seconds
    let pollCount = 0;

    console.log(`Waiting for task ${taskId} to complete...`);

    while (Date.now() - startTime < maxWaitTime) {
      pollCount++;
      
      try {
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
      } catch (error) {
        // If polling fails and this is a sync API (taskId starts with 'custom-'),
        // it means we don't need to poll - return error
        if (taskId.startsWith('custom-')) {
          throw new ImageGenerationError(
            'Sync API should not require polling - check implementation',
            'GENERATION_FAILED',
            undefined,
            false
          );
        }
        throw error;
      }

      // Adaptive polling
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
