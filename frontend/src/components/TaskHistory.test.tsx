import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import axios from 'axios';
import TaskHistory from './TaskHistory';

vi.mock('axios');
const mockedAxios = vi.mocked(axios);

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const mockTaskHistoryResponse = {
  tasks: [
    {
      taskId: 'task-1',
      theme: '拔苗助长的成语故事',
      status: 'completed',
      createdAt: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
      imageCount: 20,
    },
    {
      taskId: 'task-2',
      theme: '守株待兔的故事',
      status: 'image_generation',
      createdAt: new Date(Date.now() - 7200000).toISOString(), // 2 hours ago
      imageCount: 0,
    },
    {
      taskId: 'task-3',
      theme: '小红帽的故事',
      status: 'failed',
      createdAt: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
      imageCount: 0,
    },
  ],
  total: 3,
  limit: 20,
  offset: 0,
};

describe('TaskHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should display loading state initially', () => {
    mockedAxios.get.mockImplementation(() => new Promise(() => {}));
    
    render(
      <BrowserRouter>
        <TaskHistory />
      </BrowserRouter>
    );

    const spinner = document.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
  });

  it('should fetch and display task history', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: mockTaskHistoryResponse });

    render(
      <BrowserRouter>
        <TaskHistory />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('拔苗助长的成语故事')).toBeInTheDocument();
    });

    expect(screen.getByText('守株待兔的故事')).toBeInTheDocument();
    expect(screen.getByText('小红帽的故事')).toBeInTheDocument();
  });

  it('should display task status correctly', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: mockTaskHistoryResponse });

    render(
      <BrowserRouter>
        <TaskHistory />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('已完成')).toBeInTheDocument();
    });

    expect(screen.getByText('生成图片中')).toBeInTheDocument();
    expect(screen.getByText('失败')).toBeInTheDocument();
  });

  it('should display image count for completed tasks', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: mockTaskHistoryResponse });

    render(
      <BrowserRouter>
        <TaskHistory />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('20 张图片')).toBeInTheDocument();
    });
  });

  it('should navigate to task detail page when clicking a task', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: mockTaskHistoryResponse });

    render(
      <BrowserRouter>
        <TaskHistory />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('拔苗助长的成语故事')).toBeInTheDocument();
    });

    const taskCard = screen.getByText('拔苗助长的成语故事').closest('div');
    fireEvent.click(taskCard!);

    expect(mockNavigate).toHaveBeenCalledWith('/tasks/task-1');
  });

  it('should display empty state when no tasks exist', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: { tasks: [], total: 0, limit: 20, offset: 0 },
    });

    render(
      <BrowserRouter>
        <TaskHistory />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('暂无历史记录')).toBeInTheDocument();
    });

    expect(screen.getByText('创建您的第一个故事任务吧！')).toBeInTheDocument();
  });

  it('should display error state when API call fails', async () => {
    mockedAxios.get.mockRejectedValueOnce(new Error('Network error'));

    render(
      <BrowserRouter>
        <TaskHistory />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('获取历史记录失败')).toBeInTheDocument();
    });

    expect(screen.getByText('重试')).toBeInTheDocument();
  });

  it('should retry fetching when clicking retry button', async () => {
    mockedAxios.get.mockRejectedValueOnce(new Error('Network error'));

    render(
      <BrowserRouter>
        <TaskHistory />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('获取历史记录失败')).toBeInTheDocument();
    });

    mockedAxios.get.mockResolvedValueOnce({ data: mockTaskHistoryResponse });

    const retryButton = screen.getByText('重试');
    fireEvent.click(retryButton);

    await waitFor(() => {
      expect(screen.getByText('拔苗助长的成语故事')).toBeInTheDocument();
    });
  });

  it('should display pagination controls when total pages > 1', async () => {
    const paginatedResponse = {
      ...mockTaskHistoryResponse,
      total: 50,
    };
    mockedAxios.get.mockResolvedValueOnce({ data: paginatedResponse });

    render(
      <BrowserRouter>
        <TaskHistory />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/共 50 条记录/)).toBeInTheDocument();
    });

    expect(screen.getByText('上一页')).toBeInTheDocument();
    expect(screen.getByText('下一页')).toBeInTheDocument();
  });

  it('should navigate to next page when clicking next button', async () => {
    const paginatedResponse = {
      ...mockTaskHistoryResponse,
      total: 50,
    };
    mockedAxios.get.mockResolvedValueOnce({ data: paginatedResponse });

    render(
      <BrowserRouter>
        <TaskHistory />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('下一页')).toBeInTheDocument();
    });

    mockedAxios.get.mockResolvedValueOnce({
      data: { ...paginatedResponse, offset: 20 },
    });

    const nextButton = screen.getByText('下一页');
    fireEvent.click(nextButton);

    await waitFor(() => {
      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          params: { limit: 20, offset: 20 },
        })
      );
    });
  });

  it('should disable previous button on first page', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: { ...mockTaskHistoryResponse, total: 50 },
    });

    render(
      <BrowserRouter>
        <TaskHistory />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('上一页')).toBeInTheDocument();
    });

    const prevButton = screen.getByText('上一页');
    expect(prevButton).toBeDisabled();
  });

  it('should disable next button on last page', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: { ...mockTaskHistoryResponse, total: 3, offset: 0, limit: 20 },
    });

    render(
      <BrowserRouter>
        <TaskHistory />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('拔苗助长的成语故事')).toBeInTheDocument();
    });

    // When total is 3 and limit is 20, there's only 1 page, so pagination should not be shown
    expect(screen.queryByText('下一页')).not.toBeInTheDocument();
  });
});
