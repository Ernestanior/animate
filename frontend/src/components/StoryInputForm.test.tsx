import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import StoryInputForm from './StoryInputForm';

describe('StoryInputForm', () => {
  const mockOnSubmit = vi.fn();

  beforeEach(() => {
    mockOnSubmit.mockClear();
  });

  it('renders all form fields', () => {
    render(<StoryInputForm onSubmit={mockOnSubmit} isLoading={false} />);

    expect(screen.getByLabelText(/故事主题/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/场景数量/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/画面风格/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /开始生成/i })).toBeInTheDocument();
  });

  it('validates empty theme input', async () => {
    render(<StoryInputForm onSubmit={mockOnSubmit} isLoading={false} />);

    const submitButton = screen.getByRole('button', { name: /开始生成/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('主题不能为空')).toBeInTheDocument();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('validates theme length exceeds 200 characters', async () => {
    render(<StoryInputForm onSubmit={mockOnSubmit} isLoading={false} />);

    const themeInput = screen.getByLabelText(/故事主题/i);
    const longTheme = 'a'.repeat(201);
    fireEvent.change(themeInput, { target: { value: longTheme } });

    const submitButton = screen.getByRole('button', { name: /开始生成/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('主题长度不能超过200个字符')).toBeInTheDocument();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('submits form with valid data', async () => {
    render(<StoryInputForm onSubmit={mockOnSubmit} isLoading={false} />);

    const themeInput = screen.getByLabelText(/故事主题/i);
    fireEvent.change(themeInput, { target: { value: '拔苗助长的成语故事' } });

    const submitButton = screen.getByRole('button', { name: /开始生成/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith('拔苗助长的成语故事', {
        sceneCount: 20,
        style: '温馨卡通风格',
      });
    });
  });

  it('allows changing scene count', () => {
    render(<StoryInputForm onSubmit={mockOnSubmit} isLoading={false} />);

    const sceneCountInput = screen.getByLabelText(/场景数量/i);
    fireEvent.change(sceneCountInput, { target: { value: '25' } });

    expect(screen.getByText('25')).toBeInTheDocument();
  });

  it('allows changing style', () => {
    render(<StoryInputForm onSubmit={mockOnSubmit} isLoading={false} />);

    const styleSelect = screen.getByLabelText(/画面风格/i);
    fireEvent.change(styleSelect, { target: { value: '可爱Q版风格' } });

    expect(styleSelect).toHaveValue('可爱Q版风格');
  });

  it('disables form when loading', () => {
    render(<StoryInputForm onSubmit={mockOnSubmit} isLoading={true} />);

    const themeInput = screen.getByLabelText(/故事主题/i);
    const sceneCountInput = screen.getByLabelText(/场景数量/i);
    const styleSelect = screen.getByLabelText(/画面风格/i);
    const submitButton = screen.getByRole('button', { name: /生成中/i });

    expect(themeInput).toBeDisabled();
    expect(sceneCountInput).toBeDisabled();
    expect(styleSelect).toBeDisabled();
    expect(submitButton).toBeDisabled();
  });

  it('shows loading state on submit button', () => {
    render(<StoryInputForm onSubmit={mockOnSubmit} isLoading={true} />);

    expect(screen.getByText(/生成中/i)).toBeInTheDocument();
  });

  it('clears error when user types in theme field', async () => {
    render(<StoryInputForm onSubmit={mockOnSubmit} isLoading={false} />);

    const submitButton = screen.getByRole('button', { name: /开始生成/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('主题不能为空')).toBeInTheDocument();
    });

    const themeInput = screen.getByLabelText(/故事主题/i);
    fireEvent.change(themeInput, { target: { value: '新主题' } });

    await waitFor(() => {
      expect(screen.queryByText('主题不能为空')).not.toBeInTheDocument();
    });
  });

  it('displays character count', () => {
    render(<StoryInputForm onSubmit={mockOnSubmit} isLoading={false} />);

    const themeInput = screen.getByLabelText(/故事主题/i);
    fireEvent.change(themeInput, { target: { value: '测试主题' } });

    expect(screen.getByText('4/200 字符')).toBeInTheDocument();
  });

  it('has default values', () => {
    render(<StoryInputForm onSubmit={mockOnSubmit} isLoading={false} />);

    expect(screen.getByText('20')).toBeInTheDocument();
    expect(screen.getByLabelText(/画面风格/i)).toHaveValue('温馨卡通风格');
  });
});
