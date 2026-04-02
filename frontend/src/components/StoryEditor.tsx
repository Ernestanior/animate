import React, { useState, useEffect } from 'react';

interface StoryEditorProps {
  taskId: string;
  initialStory: string;
  onConfirm: (story: string) => void;
  isLoading: boolean;
}

const StoryEditor: React.FC<StoryEditorProps> = ({
  taskId,
  initialStory,
  onConfirm,
  isLoading,
}) => {
  const [story, setStory] = useState(initialStory);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    setStory(initialStory);
  }, [initialStory]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setStory(e.target.value);
    setHasChanges(e.target.value !== initialStory);
  };

  const handleConfirm = () => {
    onConfirm(story);
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">故事内容</h2>
        {hasChanges && (
          <span className="text-sm text-orange-600">未保存的修改</span>
        )}
      </div>

      <div>
        <textarea
          value={story}
          onChange={handleChange}
          disabled={isLoading}
          className="w-full h-96 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none font-sans"
          placeholder="故事内容将在这里显示..."
        />
        <p className="mt-2 text-sm text-gray-500">
          字数: {story.length}
        </p>
      </div>

      <div className="flex justify-end space-x-4">
        <button
          onClick={handleConfirm}
          disabled={isLoading}
          className={`px-6 py-3 rounded-lg font-medium text-white transition-colors ${
            isLoading
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-green-600 hover:bg-green-700 active:bg-green-800'
          }`}
        >
          {isLoading ? (
            <span className="flex items-center">
              <svg
                className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              生成分镜中...
            </span>
          ) : (
            '确认故事，生成分镜'
          )}
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          💡 提示：你可以编辑故事内容。确认后将根据故事生成分镜脚本。
        </p>
      </div>
    </div>
  );
};

export default StoryEditor;
