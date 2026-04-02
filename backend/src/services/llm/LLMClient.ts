/**
 * LLM API Client
 * Supports OpenAI, Tongyi Qianwen (通义千问), and Google Gemini
 * Uses fetch API for Cloudflare Workers compatibility
 */

import { LLMConfig, LLMRequest, LLMResponse, LLMError } from './types';

export class LLMClient {
  private config: LLMConfig;

  constructor(config: LLMConfig) {
    this.config = {
      timeout: 30000, // 30 seconds default
      maxRetries: 3,
      ...config,
    };
  }

  /**
   * Generate text using LLM API
   */
  async generate(request: LLMRequest): Promise<LLMResponse> {
    const startTime = Date.now();

    try {
      const response = await this.callWithRetry(request);
      const duration = Date.now() - startTime;

      console.log(`LLM API call completed in ${duration}ms`);

      return response;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`LLM API call failed after ${duration}ms:`, error);
      throw this.handleError(error);
    }
  }

  /**
   * Call LLM API with retry mechanism
   */
  private async callWithRetry(request: LLMRequest): Promise<LLMResponse> {
    let lastError: Error | undefined;

    for (let attempt = 1; attempt <= (this.config.maxRetries || 3); attempt++) {
      try {
        return await this.callAPI(request);
      } catch (error) {
        lastError = error as Error;

        // Don't retry on non-retryable errors
        if (error instanceof LLMError && !error.retryable) {
          throw error;
        }

        // Don't retry on last attempt
        if (attempt === this.config.maxRetries) {
          throw error;
        }

        // Exponential backoff
        const delay = Math.pow(2, attempt) * 1000;
        console.log(`Retry attempt ${attempt} after ${delay}ms`);
        await this.sleep(delay);
      }
    }

    throw lastError;
  }

  /**
   * Call LLM API based on provider
   */
  private async callAPI(request: LLMRequest): Promise<LLMResponse> {
    if (this.config.provider === 'openai') {
      return await this.callOpenAI(request);
    } else if (this.config.provider === 'tongyi') {
      return await this.callTongyi(request);
    } else if (this.config.provider === 'gemini') {
      return await this.callGemini(request);
    } else {
      throw new LLMError(
        `Unsupported LLM provider: ${this.config.provider}`,
        'API_ERROR',
        undefined,
        false
      );
    }
  }

  /**
   * Call OpenAI API
   */
  private async callOpenAI(request: LLMRequest): Promise<LLMResponse> {
    const url = `${this.config.baseUrl}/chat/completions`;
    const body = {
      model: request.model || 'gpt-4',
      messages: [
        {
          role: 'user',
          content: request.prompt,
        },
      ],
      temperature: request.temperature || 0.7,
      max_tokens: request.maxTokens || 3000,
    };

    const response = await this.fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json() as any;

    if (!data.choices || data.choices.length === 0) {
      throw new LLMError(
        'Invalid response from OpenAI API: no choices',
        'INVALID_RESPONSE',
        undefined,
        false
      );
    }

    return {
      content: data.choices[0].message.content,
      usage: data.usage
        ? {
            promptTokens: data.usage.prompt_tokens,
            completionTokens: data.usage.completion_tokens,
            totalTokens: data.usage.total_tokens,
          }
        : undefined,
    };
  }

  /**
   * Call Tongyi Qianwen API
   */
  private async callTongyi(request: LLMRequest): Promise<LLMResponse> {
    const url = `${this.config.baseUrl}/services/aigc/text-generation/generation`;
    const body = {
      model: request.model || 'qwen-turbo',
      input: {
        messages: [
          {
            role: 'user',
            content: request.prompt,
          },
        ],
      },
      parameters: {
        temperature: request.temperature || 0.7,
        max_tokens: request.maxTokens || 3000,
      },
    };

    const response = await this.fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json() as any;

    if (!data.output || !data.output.text) {
      throw new LLMError(
        'Invalid response from Tongyi API: no output text',
        'INVALID_RESPONSE',
        undefined,
        false
      );
    }

    return {
      content: data.output.text,
      usage: data.usage
        ? {
            promptTokens: data.usage.input_tokens,
            completionTokens: data.usage.output_tokens,
            totalTokens: data.usage.total_tokens,
          }
        : undefined,
    };
  }

  /**
   * Call Google Gemini API
   */
  private async callGemini(request: LLMRequest): Promise<LLMResponse> {
    const model = request.model || 'gemini-2.5-flash';
    const url = `${this.config.baseUrl}/models/${model}:generateContent?key=${this.config.apiKey}`;
    
    const body = {
      contents: [
        {
          parts: [
            {
              text: request.prompt,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: request.temperature || 0.7,
        maxOutputTokens: request.maxTokens || 3000,
      },
    };

    const response = await this.fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`HTTP ${response.status}: ${JSON.stringify(errorData)}`);
    }

    const data = await response.json() as any;

    if (!data.candidates || data.candidates.length === 0) {
      throw new LLMError(
        'Invalid response from Gemini API: no candidates',
        'INVALID_RESPONSE',
        undefined,
        false
      );
    }

    const candidate = data.candidates[0];
    if (!candidate.content || !candidate.content.parts || candidate.content.parts.length === 0) {
      throw new LLMError(
        'Invalid response from Gemini API: no content parts',
        'INVALID_RESPONSE',
        undefined,
        false
      );
    }

    return {
      content: candidate.content.parts[0].text,
      usage: data.usageMetadata
        ? {
            promptTokens: data.usageMetadata.promptTokenCount,
            completionTokens: data.usageMetadata.candidatesTokenCount,
            totalTokens: data.usageMetadata.totalTokenCount,
          }
        : undefined,
    };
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
        throw new LLMError('Request timeout', 'TIMEOUT', undefined, true);
      }
      throw error;
    }
  }

  /**
   * Handle API errors
   */
  private handleError(error: unknown): LLMError {
    if (error instanceof LLMError) {
      return error;
    }

    if (error instanceof Error) {
      // Check for timeout
      if (error.message.includes('timeout') || error.message.includes('ETIMEDOUT')) {
        return new LLMError(
          'LLM API request timeout',
          'TIMEOUT',
          undefined,
          true
        );
      }

      // Check for rate limit (HTTP 429)
      if (error.message.includes('429')) {
        return new LLMError(
          'LLM API rate limit exceeded',
          'RATE_LIMIT',
          429,
          true
        );
      }

      // Check for server errors (5xx)
      const statusMatch = error.message.match(/HTTP (\d+)/);
      if (statusMatch) {
        const statusCode = parseInt(statusMatch[1]);
        return new LLMError(
          `LLM API error: ${error.message}`,
          'API_ERROR',
          statusCode,
          statusCode >= 500
        );
      }

      return new LLMError(
        `LLM API error: ${error.message}`,
        'API_ERROR',
        undefined,
        false
      );
    }

    // Unknown error
    return new LLMError(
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
