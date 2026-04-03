/**
 * Story Generation Service Types
 */

export interface StoryContent {
  content: string;
  wordCount: number;
  generatedAt: Date;
}

export interface StoryGenerationOptions {
  theme: string;
  wordCount?: string; // 字数范围，如 "200", "200-500", "500-1000" 等
  language?: string;
}

export class StoryGenerationError extends Error {
  constructor(
    message: string,
    public code: 'WORD_COUNT_INVALID' | 'GENERATION_FAILED' | 'CONTENT_FILTER',
    public retryable: boolean = false
  ) {
    super(message);
    this.name = 'StoryGenerationError';
  }
}
