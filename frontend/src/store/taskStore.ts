import { create } from 'zustand';
import {
  createTask,
  getTaskStatus,
  getTaskHistory,
  retryFailedScenes,
  CreateTaskRequest,
  TaskStatusResponse,
  TaskHistoryItem,
} from '../api';

interface TaskStore {
  // Current task
  currentTask: TaskStatusResponse | null;
  currentTaskLoading: boolean;
  currentTaskError: string | null;

  // Task history
  taskHistory: TaskHistoryItem[];
  taskHistoryTotal: number;
  taskHistoryLoading: boolean;
  taskHistoryError: string | null;

  // Actions
  createNewTask: (data: CreateTaskRequest) => Promise<string>;
  fetchTaskStatus: (taskId: string) => Promise<void>;
  fetchTaskHistory: (limit?: number, offset?: number) => Promise<void>;
  retryTask: (taskId: string) => Promise<void>;
  clearCurrentTask: () => void;
  updateTaskProgress: (taskId: string, progress: any) => void;
}

export const useTaskStore = create<TaskStore>((set, get) => ({
  // Initial state
  currentTask: null,
  currentTaskLoading: false,
  currentTaskError: null,

  taskHistory: [],
  taskHistoryTotal: 0,
  taskHistoryLoading: false,
  taskHistoryError: null,

  // Create new task (简化版直接返回结果)
  createNewTask: async (data: CreateTaskRequest) => {
    try {
      const response = await createTask(data);
      return response.taskId;
    } catch (error) {
      const message = error instanceof Error ? error.message : '创建任务失败';
      throw new Error(message);
    }
  },

  // Fetch task status
  fetchTaskStatus: async (taskId: string) => {
    set({ currentTaskLoading: true, currentTaskError: null });
    try {
      const task = await getTaskStatus(taskId);
      set({ currentTask: task, currentTaskLoading: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取任务状态失败';
      set({ currentTaskError: message, currentTaskLoading: false });
    }
  },

  // Fetch task history
  fetchTaskHistory: async (limit = 20, offset = 0) => {
    set({ taskHistoryLoading: true, taskHistoryError: null });
    try {
      const response = await getTaskHistory(limit, offset);
      set({
        taskHistory: response.tasks,
        taskHistoryTotal: response.total,
        taskHistoryLoading: false,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取历史记录失败';
      set({ taskHistoryError: message, taskHistoryLoading: false });
    }
  },

  // Retry failed task
  retryTask: async (taskId: string) => {
    try {
      await retryFailedScenes(taskId);
      // Refresh task status after retry
      await get().fetchTaskStatus(taskId);
    } catch (error) {
      const message = error instanceof Error ? error.message : '重试失败';
      throw new Error(message);
    }
  },

  // Clear current task
  clearCurrentTask: () => {
    set({ currentTask: null, currentTaskError: null });
  },

  // Update task progress (called by WebSocket)
  updateTaskProgress: (taskId: string, progress: any) => {
    const { currentTask } = get();
    if (currentTask && currentTask.taskId === taskId) {
      set({
        currentTask: {
          ...currentTask,
          ...progress,
        },
      });
    }
  },
}));
