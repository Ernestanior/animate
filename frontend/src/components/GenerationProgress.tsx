import React, { useEffect, useState, useRef } from 'react';

interface GenerationProgressProps {
  taskId: string;
  onComplete?: () => void;
  onError?: (error: string) => void;
}

interface ProgressData {
  currentStep: 'story_generation' | 'scene_splitting' | 'image_generation';
  percentage: number;
  currentImage?: number;
  totalImages?: number;
  message: string;
}

interface WebSocketMessage {
  type: 'connected' | 'progress' | 'task_completed' | 'task_error';
  taskId?: string;
  timestamp?: number;
  data?: {
    taskId: string;
    status: string;
    progress: ProgressData;
    timestamp: number;
    images?: Array<{ sceneNumber: number; imageUrl: string }>;
    error?: { message: string; code: string };
  };
}

const STEP_LABELS: Record<string, string> = {
  story_generation: '正在生成故事文案...',
  scene_splitting: '正在拆解分镜脚本...',
  image_generation: '正在生成图片...',
};

const GenerationProgress: React.FC<GenerationProgressProps> = ({
  taskId,
  onComplete,
  onError,
}) => {
  const [progress, setProgress] = useState<ProgressData>({
    currentStep: 'story_generation',
    percentage: 0,
    message: '任务已创建，正在处理中...',
  });
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;

  useEffect(() => {
    connectWebSocket();

    return () => {
      // Cleanup on unmount
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [taskId]);

  const connectWebSocket = () => {
    try {
      // Get WebSocket URL from environment or construct from current location
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const apiUrl = (import.meta as any).env?.VITE_API_URL;
      const host = apiUrl ? new URL(apiUrl).host : window.location.host;
      const wsUrl = `${protocol}//${host}/ws/progress?taskId=${taskId}`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        setConnectionError(null);
        reconnectAttemptsRef.current = 0;
      };

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          handleWebSocketMessage(message);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setConnectionError('连接错误');
      };

      ws.onclose = () => {
        console.log('WebSocket connection closed');
        setIsConnected(false);

        // Attempt to reconnect if not at max attempts
        if (reconnectAttemptsRef.current < maxReconnectAttempts) {
          reconnectAttemptsRef.current += 1;
          const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
          console.log(`Reconnecting in ${delay}ms (attempt ${reconnectAttemptsRef.current})`);

          reconnectTimeoutRef.current = setTimeout(() => {
            connectWebSocket();
          }, delay);
        } else {
          setConnectionError('连接已断开，请刷新页面重试');
        }
      };
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
      setConnectionError('无法建立连接');
    }
  };

  const handleWebSocketMessage = (message: WebSocketMessage) => {
    switch (message.type) {
      case 'connected':
        console.log('Connection confirmed:', message);
        break;

      case 'progress':
        if (message.data?.progress) {
          setProgress(message.data.progress);
        }
        break;

      case 'task_completed':
        console.log('Task completed:', message.data);
        setProgress({
          currentStep: 'image_generation',
          percentage: 100,
          message: '生成完成！',
        });
        if (onComplete) {
          onComplete();
        }
        break;

      case 'task_error':
        console.error('Task error:', message.data?.error);
        const errorMessage = message.data?.error?.message || '生成失败';
        setConnectionError(errorMessage);
        if (onError) {
          onError(errorMessage);
        }
        break;

      default:
        console.log('Unknown message type:', message);
    }
  };

  const getStepLabel = (step: string): string => {
    return STEP_LABELS[step] || '处理中...';
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-800">
            生成进度
          </h3>
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-green-500' : 'bg-gray-400'
              }`}
            />
            <span className="text-sm text-gray-600">
              {isConnected ? '已连接' : '未连接'}
            </span>
          </div>
        </div>

        {connectionError && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-600">{connectionError}</p>
          </div>
        )}

        <div className="space-y-4">
          {/* Current Step */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-1">
              当前步骤
            </p>
            <p className="text-base text-gray-900">
              {getStepLabel(progress.currentStep)}
            </p>
          </div>

          {/* Progress Bar */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-700">进度</p>
              <p className="text-sm font-semibold text-blue-600">
                {progress.percentage}%
              </p>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div
                className="bg-blue-600 h-full rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>
          </div>

          {/* Image Progress (only show during image generation) */}
          {progress.currentStep === 'image_generation' &&
            progress.currentImage !== undefined &&
            progress.totalImages !== undefined && (
              <div>
                <p className="text-sm font-medium text-gray-700 mb-1">
                  图片生成进度
                </p>
                <p className="text-base text-gray-900">
                  {progress.currentImage} / {progress.totalImages} 张
                </p>
              </div>
            )}

          {/* Progress Message */}
          <div>
            <p className="text-sm text-gray-600">{progress.message}</p>
          </div>
        </div>
      </div>

      {/* Step Indicators */}
      <div className="flex items-center justify-between">
        <StepIndicator
          label="文案生成"
          isActive={progress.currentStep === 'story_generation'}
          isCompleted={
            progress.currentStep === 'scene_splitting' ||
            progress.currentStep === 'image_generation'
          }
        />
        <div className="flex-1 h-0.5 bg-gray-300 mx-2" />
        <StepIndicator
          label="分镜拆解"
          isActive={progress.currentStep === 'scene_splitting'}
          isCompleted={progress.currentStep === 'image_generation'}
        />
        <div className="flex-1 h-0.5 bg-gray-300 mx-2" />
        <StepIndicator
          label="图片生成"
          isActive={progress.currentStep === 'image_generation'}
          isCompleted={progress.percentage === 100}
        />
      </div>
    </div>
  );
};

interface StepIndicatorProps {
  label: string;
  isActive: boolean;
  isCompleted: boolean;
}

const StepIndicator: React.FC<StepIndicatorProps> = ({
  label,
  isActive,
  isCompleted,
}) => {
  return (
    <div className="flex flex-col items-center">
      <div
        className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 transition-colors ${
          isCompleted
            ? 'bg-green-500 text-white'
            : isActive
            ? 'bg-blue-600 text-white'
            : 'bg-gray-300 text-gray-600'
        }`}
      >
        {isCompleted ? (
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        ) : (
          <div className="w-3 h-3 rounded-full bg-current" />
        )}
      </div>
      <p
        className={`text-xs font-medium ${
          isActive || isCompleted ? 'text-gray-900' : 'text-gray-500'
        }`}
      >
        {label}
      </p>
    </div>
  );
};

export default GenerationProgress;
