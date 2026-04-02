import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import GenerationProgress from './GenerationProgress';

// Mock WebSocket
class MockWebSocket {
  static instances: MockWebSocket[] = [];
  url: string;
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  readyState: number = WebSocket.CONNECTING;

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
    // Simulate connection after a short delay
    setTimeout(() => {
      this.readyState = WebSocket.OPEN;
      if (this.onopen) {
        this.onopen(new Event('open'));
      }
    }, 10);
  }

  send() {
    // Mock send
  }

  close() {
    this.readyState = WebSocket.CLOSED;
    if (this.onclose) {
      this.onclose(new CloseEvent('close'));
    }
  }

  static reset() {
    MockWebSocket.instances = [];
  }
}

// Replace global WebSocket with mock
(globalThis as any).WebSocket = MockWebSocket;

describe('GenerationProgress', () => {
  beforeEach(() => {
    MockWebSocket.reset();
    vi.clearAllTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  it('should render initial state', () => {
    render(<GenerationProgress taskId="test-task-id" />);

    expect(screen.getByText('生成进度')).toBeInTheDocument();
    expect(screen.getByText('任务已创建，正在处理中...')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('should show connection status', async () => {
    render(<GenerationProgress taskId="test-task-id" />);

    // Initially not connected
    expect(screen.getByText('未连接')).toBeInTheDocument();

    // Wait for WebSocket to connect
    await waitFor(() => {
      expect(screen.getByText('已连接')).toBeInTheDocument();
    });
  });

  it('should display current step label', () => {
    render(<GenerationProgress taskId="test-task-id" />);

    expect(screen.getByText('正在生成故事文案...')).toBeInTheDocument();
  });

  it('should update progress on WebSocket message', async () => {
    render(<GenerationProgress taskId="test-task-id" />);

    // Wait for connection
    await waitFor(() => {
      expect(MockWebSocket.instances.length).toBe(1);
    });

    const ws = MockWebSocket.instances[0];

    // Simulate progress update
    const progressMessage = {
      type: 'progress',
      data: {
        taskId: 'test-task-id',
        status: 'image_generation',
        progress: {
          currentStep: 'image_generation',
          percentage: 50,
          currentImage: 10,
          totalImages: 20,
          message: '正在生成第10张图片...',
        },
        timestamp: Date.now(),
      },
    };

    if (ws.onmessage) {
      ws.onmessage(
        new MessageEvent('message', {
          data: JSON.stringify(progressMessage),
        })
      );
    }

    await waitFor(() => {
      expect(screen.getByText('50%')).toBeInTheDocument();
      expect(screen.getByText('正在生成图片...')).toBeInTheDocument();
      expect(screen.getByText('10 / 20 张')).toBeInTheDocument();
      expect(screen.getByText('正在生成第10张图片...')).toBeInTheDocument();
    });
  });

  it('should show image progress only during image generation', async () => {
    render(<GenerationProgress taskId="test-task-id" />);

    await waitFor(() => {
      expect(MockWebSocket.instances.length).toBe(1);
    });

    const ws = MockWebSocket.instances[0];

    // During story generation - no image progress
    const storyMessage = {
      type: 'progress',
      data: {
        taskId: 'test-task-id',
        status: 'story_generation',
        progress: {
          currentStep: 'story_generation',
          percentage: 20,
          message: '正在生成故事...',
        },
        timestamp: Date.now(),
      },
    };

    if (ws.onmessage) {
      ws.onmessage(
        new MessageEvent('message', {
          data: JSON.stringify(storyMessage),
        })
      );
    }

    await waitFor(() => {
      expect(screen.queryByText(/张/)).not.toBeInTheDocument();
    });

    // During image generation - show image progress
    const imageMessage = {
      type: 'progress',
      data: {
        taskId: 'test-task-id',
        status: 'image_generation',
        progress: {
          currentStep: 'image_generation',
          percentage: 60,
          currentImage: 12,
          totalImages: 20,
          message: '正在生成第12张图片...',
        },
        timestamp: Date.now(),
      },
    };

    if (ws.onmessage) {
      ws.onmessage(
        new MessageEvent('message', {
          data: JSON.stringify(imageMessage),
        })
      );
    }

    await waitFor(() => {
      expect(screen.getByText('12 / 20 张')).toBeInTheDocument();
    });
  });

  it('should call onComplete when task is completed', async () => {
    const onComplete = vi.fn();
    render(<GenerationProgress taskId="test-task-id" onComplete={onComplete} />);

    await waitFor(() => {
      expect(MockWebSocket.instances.length).toBe(1);
    });

    const ws = MockWebSocket.instances[0];

    const completedMessage = {
      type: 'task_completed',
      data: {
        taskId: 'test-task-id',
        images: [],
        timestamp: Date.now(),
      },
    };

    if (ws.onmessage) {
      ws.onmessage(
        new MessageEvent('message', {
          data: JSON.stringify(completedMessage),
        })
      );
    }

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalled();
      expect(screen.getByText('100%')).toBeInTheDocument();
      expect(screen.getByText('生成完成！')).toBeInTheDocument();
    });
  });

  it('should call onError when task fails', async () => {
    const onError = vi.fn();
    render(<GenerationProgress taskId="test-task-id" onError={onError} />);

    await waitFor(() => {
      expect(MockWebSocket.instances.length).toBe(1);
    });

    const ws = MockWebSocket.instances[0];

    const errorMessage = {
      type: 'task_error',
      data: {
        taskId: 'test-task-id',
        error: {
          message: '生成失败：API错误',
          code: 'API_ERROR',
        },
        timestamp: Date.now(),
      },
    };

    if (ws.onmessage) {
      ws.onmessage(
        new MessageEvent('message', {
          data: JSON.stringify(errorMessage),
        })
      );
    }

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith('生成失败：API错误');
      expect(screen.getByText('生成失败：API错误')).toBeInTheDocument();
    });
  });

  it('should show step indicators correctly', async () => {
    render(<GenerationProgress taskId="test-task-id" />);

    await waitFor(() => {
      expect(MockWebSocket.instances.length).toBe(1);
    });

    const ws = MockWebSocket.instances[0];

    // Test scene_splitting step
    const sceneMessage = {
      type: 'progress',
      data: {
        taskId: 'test-task-id',
        status: 'scene_splitting',
        progress: {
          currentStep: 'scene_splitting',
          percentage: 35,
          message: '正在拆解分镜...',
        },
        timestamp: Date.now(),
      },
    };

    if (ws.onmessage) {
      ws.onmessage(
        new MessageEvent('message', {
          data: JSON.stringify(sceneMessage),
        })
      );
    }

    await waitFor(() => {
      expect(screen.getByText('正在拆解分镜脚本...')).toBeInTheDocument();
      expect(screen.getByText('35%')).toBeInTheDocument();
    });
  });

  it('should construct WebSocket URL correctly', async () => {
    render(<GenerationProgress taskId="test-task-id-123" />);

    await waitFor(() => {
      expect(MockWebSocket.instances.length).toBe(1);
    });

    const ws = MockWebSocket.instances[0];
    expect(ws.url).toContain('taskId=test-task-id-123');
    expect(ws.url).toContain('/ws/progress');
  });

  it('should cleanup WebSocket on unmount', async () => {
    const { unmount } = render(<GenerationProgress taskId="test-task-id" />);

    await waitFor(() => {
      expect(MockWebSocket.instances.length).toBe(1);
    });

    const ws = MockWebSocket.instances[0];
    const closeSpy = vi.spyOn(ws, 'close');

    unmount();

    expect(closeSpy).toHaveBeenCalled();
  });
});
