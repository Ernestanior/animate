import React, { useState } from 'react';

interface StoryUploadFormProps {
  onSubmit: (theme: string, storyContent: string) => void;
  isLoading: boolean;
}

const StoryUploadForm: React.FC<StoryUploadFormProps> = ({ onSubmit, isLoading }) => {
  const [theme, setTheme] = useState('');
  const [storyContent, setStoryContent] = useState('');
  const [errors, setErrors] = useState<{ theme?: string; story?: string }>({});

  const validateForm = (): boolean => {
    const newErrors: { theme?: string; story?: string } = {};

    if (!theme.trim()) {
      newErrors.theme = '主题不能为空';
    } else if (theme.length > 200) {
      newErrors.theme = '主题长度不能超过200个字符';
    }

    if (!storyContent.trim()) {
      newErrors.story = '故事内容不能为空';
    } else if (storyContent.length < 100) {
      newErrors.story = '故事内容太短，至少需要100个字符';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    onSubmit(theme.trim(), storyContent.trim());
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="theme" className="block text-sm font-medium text-gray-700 mb-2">
          故事主题 <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          id="theme"
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
          placeholder="例如：揠苗助长"
          disabled={isLoading}
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
            errors.theme ? 'border-red-500' : 'border-gray-300'
          }`}
        />
        {errors.theme && <p className="mt-1 text-sm text-red-600">{errors.theme}</p>}
      </div>

      <div>
        <label htmlFor="story" className="block text-sm font-medium text-gray-700 mb-2">
          故事内容 <span className="text-red-500">*</span>
        </label>
        <textarea
          id="story"
          value={storyContent}
          onChange={(e) => setStoryContent(e.target.value)}
          placeholder="粘贴或输入你的故事内容..."
          rows={12}
          disabled={isLoading}
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 resize-none ${
            errors.story ? 'border-red-500' : 'border-gray-300'
          }`}
        />
        {errors.story && <p className="mt-1 text-sm text-red-600">{errors.story}</p>}
        <p className="mt-1 text-sm text-gray-500">字数: {storyContent.length}</p>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className={`w-full py-3 px-4 rounded-lg font-medium text-white transition-colors ${
          isLoading
            ? 'bg-gray-400 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-700'
        }`}
      >
        {isLoading ? '生成分镜中...' : '上传故事并生成分镜'}
      </button>
    </form>
  );
};

export default StoryUploadForm;
