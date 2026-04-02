import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

interface TaskHistoryItem {
  taskId: string;
  theme: string;
  status: string;
  createdAt: string;
  imageCount: number;
}

interface TaskHistoryResponse {
  tasks: TaskHistoryItem[];
  total: number;
  limit: number;
  offset: number;
}

interface TaskHistoryProps {
  limit?: number;
}

const STATUS_LABELS: Record<string, string> = {
  pending: '等待中',
  story_generation: '生成文案中',
  scene_splitting: '拆解分镜中',
  image_generation: '生成图片中',
  completed: '已完成',
  failed: '失败',
  timeout: '超时',
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-gray-100 text-gray-800',
  story_generation: 'bg-blue-100 text-blue-800',
  scene_splitting: 'bg-blue-100 text-blue-800',
  image_generation: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  timeout: 'bg-yellow-100 text-yellow-800',
};

const TaskHistory: React.FC<TaskHistoryProps> = ({ limit = 20 }) => {
  const [tasks, setTasks] = useState<TaskHistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';

  useEffect(() => {
    fetchTaskHistory();
  }, [offset]);

  const fetchTaskHistory = async () => {
    try {
      setLoading(true);
      const response = await axios.get<TaskHistoryResponse>(
        `${API_BASE_URL}/api/tasks`,
        {
          params: { limit, offset },
        }
      );
      setTasks(response.data.tasks);
      setTotal(response.data.total);
      setError(null);
    } catch (err) {
      setError('获取历史记录失败');
      console.error('Error fetching task history:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTaskClick = (taskId: string) => {
    navigate(`/tasks/${taskId}`);
  };

  const handlePreviousPage = () => {
    if (offset > 0) {
      setOffset(Math.max(0, offset - limit));
    }
  };

  const handleNextPage = () => {
    if (offset + limit < total) {
      setOffset(offset + limit);
    }
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) {
      return '刚刚';
    } else if (diffMins < 60) {
      return `${diffMins}分钟前`;
    } else if (diffHours < 24) {
      return `${diffHours}小时前`;
    } else if (diffDays < 7) {
      return `${diffDays}天前`;
    } else {
      return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
    }
  };

  const getStatusLabel = (status: string): string => {
    return STATUS_LABELS[status] || status;
  };

  const getStatusColor = (status: string): string => {
    return STATUS_COLORS[status] || 'bg-gray-100 text-gray-800';
  };

  const currentPage = Math.floor(offset / limit) + 1;
  const totalPages = Math.ceil(total / limit);

  if (loading && tasks.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 mb-4">{error}</p>
        <button
          onClick={fetchTaskHistory}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          重试
        </button>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="text-center py-12">
        <svg
          className="mx-auto h-12 w-12 text-gray-400 mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <p className="text-gray-500 text-lg">暂无历史记录</p>
        <p className="text-gray-400 text-sm mt-2">创建您的第一个故事任务吧！</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Task List */}
      <div className="space-y-3">
        {tasks.map((task) => (
          <div
            key={task.taskId}
            onClick={() => handleTaskClick(task.taskId)}
            className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md hover:border-blue-300 transition-all cursor-pointer"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-semibold text-gray-800 truncate mb-2">
                  {task.theme}
                </h3>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <span>{formatDate(task.createdAt)}</span>
                  </div>
                  {task.status === 'completed' && (
                    <div className="flex items-center gap-1">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                      <span>{task.imageCount} 张图片</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="ml-4">
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                    task.status
                  )}`}
                >
                  {getStatusLabel(task.status)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <div className="text-sm text-gray-600">
            共 {total} 条记录，第 {currentPage} / {totalPages} 页
          </div>
          <div className="flex gap-2">
            <button
              onClick={handlePreviousPage}
              disabled={offset === 0}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                offset === 0
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              上一页
            </button>
            <button
              onClick={handleNextPage}
              disabled={offset + limit >= total}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                offset + limit >= total
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              下一页
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskHistory;
