import { io, Socket } from 'socket.io-client';

const WS_BASE_URL = import.meta.env.VITE_WS_BASE_URL || 'ws://localhost:8787';

export interface ProgressUpdate {
  taskId: string;
  status: string;
  progress: {
    currentStep: string;
    currentImage?: number;
    totalImages?: number;
    percentage: number;
    message: string;
  };
}

export interface TaskCompleted {
  taskId: string;
  status: 'completed';
  imageCount: number;
}

export interface TaskError {
  taskId: string;
  status: 'failed' | 'timeout';
  error: string;
}

export type ProgressCallback = (data: ProgressUpdate) => void;
export type CompletedCallback = (data: TaskCompleted) => void;
export type ErrorCallback = (data: TaskError) => void;

class WebSocketClient {
  private socket: Socket | null = null;
  private taskId: string | null = null;

  connect(taskId: string): void {
    if (this.socket && this.taskId === taskId) {
      // Already connected to this task
      return;
    }

    // Disconnect existing connection
    this.disconnect();

    this.taskId = taskId;
    this.socket = io(WS_BASE_URL, {
      path: '/ws/progress',
      query: { taskId },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    this.socket.on('connect', () => {
      console.log('WebSocket connected for task:', taskId);
    });

    this.socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
    });

    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.taskId = null;
    }
  }

  onProgress(callback: ProgressCallback): void {
    if (!this.socket) {
      console.warn('WebSocket not connected');
      return;
    }

    this.socket.on('progress', callback);
  }

  onCompleted(callback: CompletedCallback): void {
    if (!this.socket) {
      console.warn('WebSocket not connected');
      return;
    }

    this.socket.on('completed', callback);
  }

  onError(callback: ErrorCallback): void {
    if (!this.socket) {
      console.warn('WebSocket not connected');
      return;
    }

    this.socket.on('error', callback);
  }

  offProgress(callback: ProgressCallback): void {
    if (this.socket) {
      this.socket.off('progress', callback);
    }
  }

  offCompleted(callback: CompletedCallback): void {
    if (this.socket) {
      this.socket.off('completed', callback);
    }
  }

  offError(callback: ErrorCallback): void {
    if (this.socket) {
      this.socket.off('error', callback);
    }
  }

  isConnected(): boolean {
    return this.socket !== null && this.socket.connected;
  }
}

// Export singleton instance
export const wsClient = new WebSocketClient();
