import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import ImageGallery from '../components/ImageGallery';
import GenerationProgress from '../components/GenerationProgress';
import StoryEditor from '../components/StoryEditor';
import SceneEditor from '../components/SceneEditor';
import WorkflowStepper from '../components/WorkflowStepper';
import { useTaskStore } from '../store';
import { wsClient } from '../services/websocket';
import {
  downloadTaskZip,
  downloadSingleImage,
  getStory,
  updateStory,
  confirmStory,
  getScenes,
  updateScene,
  confirmScenes,
  generateScenes,
} from '../api';
import { SceneData } from '../api/tasks';

interface SceneWithImage {
  sceneNumber: number;
  description: string;
  narrationText: string;
  imageUrl: string | null;
  generationStatus: 'pending' | 'generating' | 'completed' | 'failed';
}

const TaskDetailPage: React.FC = () => {
  const { taskId } = useParams<{ taskId: string }>();
  const [downloadProgress, setDownloadProgress] = useState<{
    isDownloading: boolean;
    message: string;
  }>({ isDownloading: false, message: '' });

  const [storyContent, setStoryContent] = useState<string>('');
  const [scenes, setScenes] = useState<SceneData[]>([]);
  const [isConfirming, setIsConfirming] = useState(false);

  const {
    currentTask: taskStatus,
    currentTaskLoading: loading,
    currentTaskError: error,
    fetchTaskStatus,
    updateTaskProgress,
  } = useTaskStore();

  useEffect(() => {
    if (!taskId) return;

    // Fetch initial task status
    fetchTaskStatus(taskId);

    // 简化版API是同步的，不需要轮询
    // 只在用户操作后才刷新数据
  }, [taskId, fetchTaskStatus]);

  // Load story when workflow stage is 'story'
  useEffect(() => {
    if (taskStatus?.workflowStage === 'story' && taskStatus.story) {
      setStoryContent(taskStatus.story.content || '');
    }
  }, [taskStatus]);

  // Load scenes when workflow stage is 'scenes' or later
  useEffect(() => {
    if (
      taskId &&
      taskStatus?.workflowStage &&
      ['scenes', 'images', 'completed'].includes(taskStatus.workflowStage)
    ) {
      loadScenes();
    }
  }, [taskId, taskStatus?.workflowStage]);

  const loadScenes = async () => {
    if (!taskId) return;
    try {
      const response = await getScenes(taskId);
      setScenes(response.scenes);
    } catch (err) {
      console.error('Failed to load scenes:', err);
    }
  };

  const handleConfirmStory = async (story: string) => {
    if (!taskId) return;
    setIsConfirming(true);
    try {
      // 使用简化版API直接生成分镜
      const result = await generateScenes(taskId, story);
      
      // 更新本地状态
      if (result.scenes) {
        setScenes(result.scenes);
      }
      
      // 刷新任务状态
      await fetchTaskStatus(taskId);
    } catch (err) {
      console.error('Failed to generate scenes:', err);
      alert('生成分镜失败，请重试');
    } finally {
      setIsConfirming(false);
    }
  };

  const handleUpdateScene = async (sceneNumber: number, updates: Partial<SceneData>) => {
    if (!taskId) return;
    try {
      await updateScene(taskId, sceneNumber, updates);
      // Update local state
      setScenes((prev) =>
        prev.map((scene) =>
          scene.sceneNumber === sceneNumber ? { ...scene, ...updates, isEdited: true } : scene
        )
      );
    } catch (err) {
      console.error('Failed to update scene:', err);
      alert('更新分镜失败，请重试');
    }
  };

  const handleConfirmScenes = async () => {
    if (!taskId) return;
    setIsConfirming(true);
    try {
      await confirmScenes(taskId);
      // Refresh task status
      await fetchTaskStatus(taskId);
    } catch (err) {
      console.error('Failed to confirm scenes:', err);
      alert('确认分镜失败，请重试');
    } finally {
      setIsConfirming(false);
    }
  };

  const handleDownloadAll = async () => {
    if (!taskStatus || !taskStatus.images || taskStatus.images.length === 0) {
      alert('没有可下载的图片');
      return;
    }

    try {
      setDownloadProgress({ isDownloading: true, message: '正在下载...' });

      const blob = await downloadTaskZip(taskId!);

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `story_images_${taskId}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setDownloadProgress({ isDownloading: false, message: '' });
    } catch (err) {
      console.error('Download error:', err);
      setDownloadProgress({ isDownloading: false, message: '' });
      alert('下载失败，请重试');
    }
  };

  const handleDownloadSingle = async (sceneNumber: number) => {
    if (!taskStatus || !taskStatus.images) {
      return;
    }

    try {
      setDownloadProgress({
        isDownloading: true,
        message: `正在下载场景 ${sceneNumber} 的图片...`,
      });

      const blob = await downloadSingleImage(taskId!, sceneNumber);

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `scene_${String(sceneNumber).padStart(2, '0')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setDownloadProgress({ isDownloading: false, message: '' });
    } catch (err) {
      console.error('Download error:', err);
      setDownloadProgress({ isDownloading: false, message: '' });
      alert('下载失败，请重试');
    }
  };

  const handleDownload = (type: 'single' | 'all', sceneNumber?: number) => {
    if (type === 'all') {
      handleDownloadAll();
    } else if (type === 'single' && sceneNumber !== undefined) {
      handleDownloadSingle(sceneNumber);
    }
  };

  const getScenesWithImages = (): SceneWithImage[] => {
    if (!taskStatus || !taskStatus.sceneScript) {
      return [];
    }

    return taskStatus.sceneScript.scenes.map((scene) => {
      const image = taskStatus.images?.find((img) => img.sceneNumber === scene.sceneNumber);
      return {
        sceneNumber: scene.sceneNumber,
        description: scene.description,
        narrationText: scene.narrationText,
        imageUrl: image?.imageUrl || null,
        generationStatus: image ? 'completed' : 'pending',
      };
    });
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="text-center text-red-600 py-12">{error}</div>
        </div>
      </div>
    );
  }

  if (!taskStatus) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="text-center text-gray-500 py-12">任务不存在</div>
        </div>
      </div>
    );
  }

  const scenesWithImages = getScenesWithImages();
  const workflowStage = (taskStatus.workflowStage || 'story') as 'story' | 'scenes' | 'images' | 'completed';
  
  // Check if task is actively generating (not just pending for user confirmation)
  const isGenerating = taskStatus.status === 'processing' || 
    (taskStatus.status === 'pending' && 
     taskStatus.progress?.currentStep === 'story_generation' && 
     !taskStatus.story?.content);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Download Progress Overlay */}
      {downloadProgress.isDownloading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 shadow-xl">
            <div className="flex items-center space-x-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="text-gray-800">{downloadProgress.message}</p>
            </div>
          </div>
        </div>
      )}

      {/* Task Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">任务详情</h2>
        <p className="text-gray-600 text-sm">主题: {taskStatus.theme}</p>
        <p className="text-gray-600 text-sm">任务 ID: {taskId}</p>
      </div>

      {/* Workflow Stepper */}
      <WorkflowStepper currentStage={workflowStage} />

      {/* Generation Progress - Show when actively generating */}
      {isGenerating && (
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600"></div>
            <h3 className="text-xl font-semibold text-gray-800">
              {taskStatus.progress?.message || '正在生成中...'}
            </h3>
            <p className="text-gray-600 text-center max-w-md">
              {workflowStage === 'story' && '正在使用 AI 生成故事内容，这可能需要 10-30 秒...'}
              {workflowStage === 'scenes' && '正在分析故事并生成分镜脚本...'}
              {workflowStage === 'images' && '正在生成图片，请耐心等待...'}
            </p>
            {taskStatus.progress?.percentage !== undefined && (
              <div className="w-full max-w-md">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-600">进度</span>
                  <span className="text-sm font-semibold text-blue-600">
                    {taskStatus.progress.percentage}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-blue-600 h-full rounded-full transition-all duration-500"
                    style={{ width: `${taskStatus.progress.percentage}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Story Editor - Show when story is ready for review */}
      {workflowStage === 'story' && storyContent && !isGenerating && (
        <StoryEditor
          taskId={taskId!}
          initialStory={storyContent}
          onConfirm={handleConfirmStory}
          isLoading={isConfirming}
        />
      )}

      {/* Scene Editor - Show when in 'scenes' stage and not generating */}
      {workflowStage === 'scenes' && scenes.length > 0 && !isGenerating && (
        <SceneEditor
          taskId={taskId!}
          scenes={scenes}
          onUpdateScene={handleUpdateScene}
          onConfirm={handleConfirmScenes}
          isLoading={isConfirming}
        />
      )}

      {/* Image Gallery - Show when in 'images' or 'completed' stage */}
      {['images', 'completed'].includes(workflowStage) && scenesWithImages.length > 0 && (
        <ImageGallery scenes={scenesWithImages} onDownload={handleDownload} />
      )}
    </div>
  );
};

export default TaskDetailPage;
