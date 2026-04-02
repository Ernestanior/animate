/**
 * Download Service Types
 */

export interface DownloadOptions {
  taskId: string;
  includeNarration?: boolean;
  includeSceneData?: boolean;
}

export interface SceneData {
  sceneNumber: number;
  description: string;
  characterAction: string | null;
  focus: string | null;
  narrationText: string;
  imageUrl: string | null;
}

export interface ZipContent {
  filename: string;
  content: Uint8Array | string;
}

export class DownloadError extends Error {
  constructor(
    message: string,
    public code:
      | 'TASK_NOT_FOUND'
      | 'TASK_NOT_COMPLETED'
      | 'NO_IMAGES'
      | 'IMAGE_FETCH_FAILED'
      | 'ZIP_CREATION_FAILED'
      | 'SCENE_NOT_FOUND',
    public statusCode: number = 500,
    public retryable: boolean = false
  ) {
    super(message);
    this.name = 'DownloadError';
  }
}
