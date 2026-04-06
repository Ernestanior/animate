/**
 * Image Generation Service Types
 */

export interface JimengImageParams {
  prompt: string;
  negativePrompt: string;
  width: number;
  height: number;
  style: string;
  referenceImage?: string;
  referenceStrength?: number;
  seed?: number;
}

export interface JimengResponse {
  taskId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  imageUrl?: string;
  error?: string;
}

export interface JimengTaskStatus {
  taskId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  imageUrl?: string;
  error?: string;
  progress?: number;
}

export interface GeneratedImage {
  sceneNumber: number;
  imageUrl: string;
  jimengTaskId: string;
  generatedAt: Date;
  status?: 'completed' | 'failed';
  error?: string;
}

export interface GenerationContext {
  mainCharacter?: string; // 主角基础描述
  characterTransformations?: Record<string, string>; // 形态变化映射
  supportingCharacters?: Record<string, string>; // 配角描述映射
  styleDescription: string;
  referenceImageUrl?: string;
  referenceImageUrls?: string[]; // 支持多张参考图
  referenceStrength?: number;
  seed?: number;
}

export interface ImageGenerationResult {
  successful: GeneratedImage[];
  failed: FailedScene[];
  totalCount: number;
  successRate: number;
}

export interface FailedScene {
  sceneNumber: number;
  error: string;
}

export class ImageGenerationError extends Error {
  constructor(
    message: string,
    public code:
      | 'API_ERROR'
      | 'TIMEOUT'
      | 'RATE_LIMIT'
      | 'INVALID_RESPONSE'
      | 'GENERATION_FAILED',
    public statusCode?: number,
    public retryable: boolean = false
  ) {
    super(message);
    this.name = 'ImageGenerationError';
  }
}
