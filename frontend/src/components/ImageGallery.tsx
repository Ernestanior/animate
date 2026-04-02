import React, { useState } from 'react';

interface ImageGalleryProps {
  scenes: SceneWithImage[];
  onDownload?: (type: 'single' | 'all', sceneNumber?: number) => void;
}

interface SceneWithImage {
  sceneNumber: number;
  description: string;
  narrationText: string;
  imageUrl: string | null;
  generationStatus: 'pending' | 'generating' | 'completed' | 'failed';
}

const ImageGallery: React.FC<ImageGalleryProps> = ({ scenes, onDownload }) => {
  const [selectedScene, setSelectedScene] = useState<SceneWithImage | null>(null);

  // Sort scenes by scene number
  const sortedScenes = [...scenes].sort((a, b) => a.sceneNumber - b.sceneNumber);

  const handleImageClick = (scene: SceneWithImage) => {
    if (scene.imageUrl && scene.generationStatus === 'completed') {
      setSelectedScene(scene);
    }
  };

  const handleCloseModal = () => {
    setSelectedScene(null);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center px-2 py-1 text-xs font-medium text-green-700 bg-green-100 rounded">
            已完成
          </span>
        );
      case 'generating':
        return (
          <span className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-700 bg-blue-100 rounded">
            生成中
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center px-2 py-1 text-xs font-medium text-red-700 bg-red-100 rounded">
            失败
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-1 text-xs font-medium text-gray-700 bg-gray-100 rounded">
            等待中
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-800">图片序列</h3>
        {onDownload && (
          <button
            onClick={() => onDownload('all')}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
          >
            下载全部
          </button>
        )}
      </div>

      {/* Grid layout for image thumbnails */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 max-h-[600px] overflow-y-auto">
        {sortedScenes.map((scene) => (
          <div
            key={scene.sceneNumber}
            className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow"
          >
            {/* Image thumbnail */}
            <div
              className={`relative aspect-[4/3] bg-gray-100 ${
                scene.imageUrl && scene.generationStatus === 'completed'
                  ? 'cursor-pointer'
                  : ''
              }`}
              onClick={() => handleImageClick(scene)}
            >
              {scene.imageUrl && scene.generationStatus === 'completed' ? (
                <img
                  src={scene.imageUrl}
                  alt={`场景 ${scene.sceneNumber}`}
                  className="w-full h-full object-cover"
                />
              ) : scene.generationStatus === 'generating' ? (
                <div className="flex items-center justify-center h-full">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : scene.generationStatus === 'failed' ? (
                <div className="flex items-center justify-center h-full text-red-500">
                  <svg
                    className="w-12 h-12"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-400">
                  <svg
                    className="w-12 h-12"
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
                </div>
              )}

              {/* Scene number badge */}
              <div className="absolute top-2 left-2 bg-black bg-opacity-60 text-white px-2 py-1 rounded text-xs font-medium">
                场景 {scene.sceneNumber}
              </div>

              {/* Status badge */}
              <div className="absolute top-2 right-2">
                {getStatusBadge(scene.generationStatus)}
              </div>
            </div>

            {/* Scene info */}
            <div className="p-3">
              <p className="text-sm font-medium text-gray-800 mb-1 line-clamp-2">
                {scene.description}
              </p>
              <p className="text-xs text-gray-600 line-clamp-2">
                {scene.narrationText}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Full-size image modal */}
      {selectedScene && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75 p-4"
          onClick={handleCloseModal}
        >
          <div
            className="relative max-w-5xl max-h-[90vh] bg-white rounded-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={handleCloseModal}
              className="absolute top-4 right-4 z-10 p-2 bg-white rounded-full shadow-lg hover:bg-gray-100 transition-colors"
            >
              <svg
                className="w-6 h-6 text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>

            {/* Image */}
            <div className="max-h-[70vh] overflow-auto">
              <img
                src={selectedScene.imageUrl!}
                alt={`场景 ${selectedScene.sceneNumber}`}
                className="w-full h-auto"
              />
            </div>

            {/* Scene details */}
            <div className="p-6 border-t border-gray-200">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-lg font-semibold text-gray-800">
                  场景 {selectedScene.sceneNumber}
                </h4>
                {onDownload && (
                  <button
                    onClick={() => onDownload('single', selectedScene.sceneNumber)}
                    className="px-3 py-1 text-sm font-medium text-blue-600 border border-blue-600 rounded hover:bg-blue-50 transition-colors"
                  >
                    下载
                  </button>
                )}
              </div>
              <div className="space-y-2">
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-1">场景描述</p>
                  <p className="text-sm text-gray-600">{selectedScene.description}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-1">旁白文案</p>
                  <p className="text-sm text-gray-600">{selectedScene.narrationText}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageGallery;
