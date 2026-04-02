import apiClient from './client';

export interface CreateTaskRequest {
  theme: string;
  storyContent?: string;
  scenes?: Array<{
    sceneNumber: number;
    description: string;
    narrationText: string;
    characterAction?: string;
    focus?: string;
  }>;
}

export interface CreateTaskResponse {
  taskId: string;
  status: string;
  message: string;
}

export interface StoryResponse {
  taskId: string;
  theme: string;
  storyContent: string;
  wordCount: number;
  confirmed: boolean;
  workflowStage: string;
}

export interface SceneData {
  sceneNumber: number;
  description: string;
  narrationText: string;
  characterAction?: string;
  focus?: string;
  isEdited: boolean;
}

export interface ScenesResponse {
  taskId: string;
  scenes: SceneData[];
}

export interface TaskStatusResponse {
  taskId: string;
  theme: string;
  status: string;
  workflowStage: 'story' | 'scenes' | 'images' | 'completed';
  progress: {
    currentStep: string;
    currentImage?: number;
    totalImages?: number;
    percentage: number;
    message: string;
  };
  story?: {
    content: string;
    wordCount: number;
  };
  sceneScript?: {
    characterDescription: string;
    styleDescription: string;
    scenes: Array<{
      sceneNumber: number;
      description: string;
      narrationText: string;
    }>;
  };
  images?: Array<{
    sceneNumber: number;
    imageUrl: string;
    generatedAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface TaskHistoryItem {
  taskId: string;
  theme: string;
  status: string;
  createdAt: string;
  imageCount: number;
}

export interface TaskHistoryResponse {
  tasks: TaskHistoryItem[];
  total: number;
  limit: number;
  offset: number;
}

// Create a new generation task (使用简化版API)
export const createTask = async (data: CreateTaskRequest): Promise<CreateTaskResponse> => {
  const response = await apiClient.post<CreateTaskResponse>('/api/simple/tasks', data);
  return response.data;
};

// Get task status by ID (使用简化版API)
export const getTaskStatus = async (taskId: string): Promise<TaskStatusResponse> => {
  const response = await apiClient.get<TaskStatusResponse>(`/api/simple/tasks/${taskId}`);
  return response.data;
};

// Get task history
export const getTaskHistory = async (
  limit: number = 20,
  offset: number = 0
): Promise<TaskHistoryResponse> => {
  const response = await apiClient.get<TaskHistoryResponse>('/api/tasks', {
    params: { limit, offset },
  });
  return response.data;
};

// Retry failed scenes
export const retryFailedScenes = async (taskId: string): Promise<{ message: string }> => {
  const response = await apiClient.post<{ message: string }>(
    `/api/tasks/${taskId}/retry`
  );
  return response.data;
};

// Download ZIP archive
export const downloadTaskZip = async (taskId: string): Promise<Blob> => {
  const response = await apiClient.get(`/api/tasks/${taskId}/download`, {
    responseType: 'blob',
  });
  return response.data;
};

// Download single image
export const downloadSingleImage = async (
  taskId: string,
  sceneNumber: number
): Promise<Blob> => {
  const response = await apiClient.get(
    `/api/tasks/${taskId}/images/${sceneNumber}`,
    {
      responseType: 'blob',
    }
  );
  return response.data;
};

// Get story content
export const getStory = async (taskId: string): Promise<StoryResponse> => {
  const response = await apiClient.get<StoryResponse>(`/api/tasks/${taskId}/story`);
  return response.data;
};

// Update story content
export const updateStory = async (taskId: string, storyContent: string): Promise<{ message: string }> => {
  const response = await apiClient.put<{ message: string }>(`/api/tasks/${taskId}/story`, {
    storyContent,
  });
  return response.data;
};

// Confirm story and generate scenes
export const confirmStory = async (taskId: string): Promise<{ message: string }> => {
  const response = await apiClient.post<{ message: string }>(`/api/tasks/${taskId}/story/confirm`);
  return response.data;
};

// Get scenes
export const getScenes = async (taskId: string): Promise<ScenesResponse> => {
  const response = await apiClient.get<ScenesResponse>(`/api/tasks/${taskId}/scenes`);
  return response.data;
};

// Update a scene
export const updateScene = async (
  taskId: string,
  sceneNumber: number,
  sceneData: Partial<SceneData>
): Promise<{ message: string }> => {
  const response = await apiClient.put<{ message: string }>(
    `/api/tasks/${taskId}/scenes/${sceneNumber}`,
    sceneData
  );
  return response.data;
};

// Confirm scenes and start image generation
export const confirmScenes = async (taskId: string): Promise<{ message: string }> => {
  const response = await apiClient.post<{ message: string }>(`/api/tasks/${taskId}/scenes/confirm`);
  return response.data;
};

// 简化版：生成分镜
export const generateScenes = async (taskId: string, storyContent: string): Promise<any> => {
  const response = await apiClient.post(`/api/simple/tasks/${taskId}/scenes`, {
    storyContent,
  });
  return response.data;
};

// 简化版：生成单张图片
export const generateImage = async (sceneData: {
  sceneNumber: number;
  description: string;
  characterAction?: string;
  focus?: string;
  characterDescription?: string;
  styleDescription?: string;
}): Promise<{ sceneNumber: number; imageUrl: string; status: string; message: string }> => {
  const response = await apiClient.post('/api/simple/images', sceneData);
  return response.data;
};

// Trigger queue processing (for development)
export const triggerQueueProcessing = async (): Promise<{ message: string; stats: any }> => {
  const response = await apiClient.post<{ message: string; stats: any }>('/api/queue/process');
  return response.data;
};
