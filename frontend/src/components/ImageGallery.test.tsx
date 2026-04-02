import { describe, test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ImageGallery from './ImageGallery';

describe('ImageGallery', () => {
  const mockScenes = [
    {
      sceneNumber: 1,
      description: '场景1描述',
      narrationText: '场景1旁白',
      imageUrl: 'https://example.com/image1.png',
      generationStatus: 'completed' as const,
    },
    {
      sceneNumber: 2,
      description: '场景2描述',
      narrationText: '场景2旁白',
      imageUrl: 'https://example.com/image2.png',
      generationStatus: 'completed' as const,
    },
    {
      sceneNumber: 3,
      description: '场景3描述',
      narrationText: '场景3旁白',
      imageUrl: null,
      generationStatus: 'generating' as const,
    },
    {
      sceneNumber: 4,
      description: '场景4描述',
      narrationText: '场景4旁白',
      imageUrl: null,
      generationStatus: 'failed' as const,
    },
  ];

  test('renders image gallery with title', () => {
    render(<ImageGallery scenes={mockScenes} />);
    expect(screen.getByText('图片序列')).toBeInTheDocument();
  });

  test('displays all scenes in grid layout', () => {
    render(<ImageGallery scenes={mockScenes} />);
    
    expect(screen.getByText('场景 1')).toBeInTheDocument();
    expect(screen.getByText('场景 2')).toBeInTheDocument();
    expect(screen.getByText('场景 3')).toBeInTheDocument();
    expect(screen.getByText('场景 4')).toBeInTheDocument();
  });

  test('displays scene descriptions and narration text', () => {
    render(<ImageGallery scenes={mockScenes} />);
    
    expect(screen.getByText('场景1描述')).toBeInTheDocument();
    expect(screen.getByText('场景1旁白')).toBeInTheDocument();
    expect(screen.getByText('场景2描述')).toBeInTheDocument();
    expect(screen.getByText('场景2旁白')).toBeInTheDocument();
  });

  test('sorts scenes by scene number', () => {
    const unsortedScenes = [
      { ...mockScenes[2], sceneNumber: 3 },
      { ...mockScenes[0], sceneNumber: 1 },
      { ...mockScenes[1], sceneNumber: 2 },
    ];

    render(<ImageGallery scenes={unsortedScenes} />);
    
    const sceneElements = screen.getAllByText(/场景 \d+/);
    expect(sceneElements[0]).toHaveTextContent('场景 1');
    expect(sceneElements[1]).toHaveTextContent('场景 2');
    expect(sceneElements[2]).toHaveTextContent('场景 3');
  });

  test('displays correct status badges', () => {
    render(<ImageGallery scenes={mockScenes} />);
    
    expect(screen.getAllByText('已完成')).toHaveLength(2);
    expect(screen.getByText('生成中')).toBeInTheDocument();
    expect(screen.getByText('失败')).toBeInTheDocument();
  });

  test('shows completed images', () => {
    render(<ImageGallery scenes={mockScenes} />);
    
    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(2);
    expect(images[0]).toHaveAttribute('src', 'https://example.com/image1.png');
    expect(images[1]).toHaveAttribute('src', 'https://example.com/image2.png');
  });

  test('shows loading spinner for generating images', () => {
    render(<ImageGallery scenes={mockScenes} />);
    
    const spinners = document.querySelectorAll('.animate-spin');
    expect(spinners).toHaveLength(1);
  });

  test('opens modal when clicking on completed image', () => {
    render(<ImageGallery scenes={mockScenes} />);
    
    const images = screen.getAllByRole('img');
    fireEvent.click(images[0]);
    
    // Modal should be visible with larger image
    const allImages = screen.getAllByRole('img', { name: '场景 1' });
    expect(allImages).toHaveLength(2); // Thumbnail + modal
    expect(allImages[1]).toHaveClass('w-full h-auto'); // Modal image
  });

  test('displays scene details in modal', () => {
    render(<ImageGallery scenes={mockScenes} />);
    
    const images = screen.getAllByRole('img');
    fireEvent.click(images[0]);
    
    // Check modal content
    expect(screen.getByText('场景描述')).toBeInTheDocument();
    expect(screen.getByText('旁白文案')).toBeInTheDocument();
  });

  test('closes modal when clicking close button', () => {
    render(<ImageGallery scenes={mockScenes} />);
    
    const images = screen.getAllByRole('img');
    fireEvent.click(images[0]);
    
    // Modal should be visible
    const allImages = screen.getAllByRole('img', { name: '场景 1' });
    expect(allImages).toHaveLength(2); // Thumbnail + modal
    
    // Click close button
    const closeButton = screen.getByRole('button', { name: '' });
    fireEvent.click(closeButton);
    
    // Modal should be closed (only thumbnail images remain)
    const remainingImages = screen.getAllByRole('img');
    expect(remainingImages).toHaveLength(2);
  });

  test('closes modal when clicking backdrop', () => {
    render(<ImageGallery scenes={mockScenes} />);
    
    const images = screen.getAllByRole('img');
    fireEvent.click(images[0]);
    
    // Click backdrop
    const backdrop = document.querySelector('.fixed.inset-0');
    fireEvent.click(backdrop!);
    
    // Modal should be closed
    const remainingImages = screen.getAllByRole('img');
    expect(remainingImages).toHaveLength(2);
  });

  test('does not open modal for non-completed images', () => {
    render(<ImageGallery scenes={mockScenes} />);
    
    // Try to click on generating image
    const generatingDiv = screen.getByText('场景 3').closest('div');
    fireEvent.click(generatingDiv!);
    
    // Modal should not open
    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(2); // Only thumbnails
  });

  test('renders download all button when onDownload provided', () => {
    const onDownload = vi.fn();
    render(<ImageGallery scenes={mockScenes} onDownload={onDownload} />);
    
    const downloadButton = screen.getByText('下载全部');
    expect(downloadButton).toBeInTheDocument();
  });

  test('calls onDownload with "all" when clicking download all button', () => {
    const onDownload = vi.fn();
    render(<ImageGallery scenes={mockScenes} onDownload={onDownload} />);
    
    const downloadButton = screen.getByText('下载全部');
    fireEvent.click(downloadButton);
    
    expect(onDownload).toHaveBeenCalledWith('all');
  });

  test('renders single download button in modal when onDownload provided', () => {
    const onDownload = vi.fn();
    render(<ImageGallery scenes={mockScenes} onDownload={onDownload} />);
    
    const images = screen.getAllByRole('img');
    fireEvent.click(images[0]);
    
    const downloadButton = screen.getByText('下载');
    expect(downloadButton).toBeInTheDocument();
  });

  test('calls onDownload with "single" and scene number when clicking single download', () => {
    const onDownload = vi.fn();
    render(<ImageGallery scenes={mockScenes} onDownload={onDownload} />);
    
    const images = screen.getAllByRole('img');
    fireEvent.click(images[0]);
    
    const downloadButton = screen.getByText('下载');
    fireEvent.click(downloadButton);
    
    expect(onDownload).toHaveBeenCalledWith('single', 1);
  });

  test('does not render download buttons when onDownload not provided', () => {
    render(<ImageGallery scenes={mockScenes} />);
    
    expect(screen.queryByText('下载全部')).not.toBeInTheDocument();
  });

  test('handles empty scenes array', () => {
    render(<ImageGallery scenes={[]} />);
    
    expect(screen.getByText('图片序列')).toBeInTheDocument();
    expect(screen.queryByText(/场景 \d+/)).not.toBeInTheDocument();
  });

  test('displays pending status correctly', () => {
    const pendingScenes = [
      {
        sceneNumber: 1,
        description: '场景1描述',
        narrationText: '场景1旁白',
        imageUrl: null,
        generationStatus: 'pending' as const,
      },
    ];

    render(<ImageGallery scenes={pendingScenes} />);
    
    expect(screen.getByText('等待中')).toBeInTheDocument();
  });

  test('supports scrolling for many images', () => {
    const manyScenes = Array.from({ length: 30 }, (_, i) => ({
      sceneNumber: i + 1,
      description: `场景${i + 1}描述`,
      narrationText: `场景${i + 1}旁白`,
      imageUrl: `https://example.com/image${i + 1}.png`,
      generationStatus: 'completed' as const,
    }));

    render(<ImageGallery scenes={manyScenes} />);
    
    // Check that container has overflow-y-auto class
    const container = document.querySelector('.overflow-y-auto');
    expect(container).toBeInTheDocument();
    expect(container).toHaveClass('max-h-[600px]');
  });

  test('truncates long descriptions and narration text', () => {
    const longTextScenes = [
      {
        sceneNumber: 1,
        description: '这是一个非常非常非常非常非常非常非常非常非常非常长的场景描述',
        narrationText: '这是一个非常非常非常非常非常非常非常非常非常非常长的旁白文案',
        imageUrl: 'https://example.com/image1.png',
        generationStatus: 'completed' as const,
      },
    ];

    render(<ImageGallery scenes={longTextScenes} />);
    
    // Check that text has line-clamp classes
    const description = screen.getByText(/这是一个非常非常非常非常非常非常非常非常非常非常长的场景描述/);
    expect(description).toHaveClass('line-clamp-2');
  });
});
