import React, { useState } from 'react';

interface StoryInputFormProps {
  onSubmit: (theme: string) => void;
  isLoading: boolean;
}

interface ValidationErrors {
  theme?: string;
}

const StoryInputForm: React.FC<StoryInputFormProps> = ({ onSubmit, isLoading }) => {
  const [theme, setTheme] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});

  const validateForm = (): boolean => {
    const newErrors: ValidationErrors = {};

    // 验证主题不为空
    if (!theme.trim()) {
      newErrors.theme = '主题不能为空';
    } else if (theme.length > 200) {
      newErrors.theme = '主题长度不能超过200个字符';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    onSubmit(theme);
  };

  const handleThemeChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setTheme(e.target.value);
    // 清除错误提示
    if (errors.theme) {
      setErrors({ ...errors, theme: undefined });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 主题输入 */}
      <div>
        <label htmlFor="theme" className="block text-sm font-medium text-gray-700 mb-2">
          故事主题 <span className="text-red-500">*</span>
        </label>
        <textarea
          id="theme"
          value={theme}
          onChange={handleThemeChange}
          placeholder="例如：揠苗助长"
          rows={3}
          disabled={isLoading}
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none ${
            errors.theme ? 'border-red-500' : 'border-gray-300'
          } ${isLoading ? 'bg-gray-100 cursor-not-allowed' : ''}`}
        />
        {errors.theme && (
          <p className="mt-1 text-sm text-red-600">{errors.theme}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          {theme.length}/200 字符
        </p>
      </div>

      {/* 提交按钮 */}
      <div>
        <button
          type="submit"
          disabled={isLoading}
          className={`w-full py-3 px-4 rounded-lg font-medium text-white transition-colors ${
            isLoading
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800'
          }`}
        >
          {isLoading ? (
            <span className="flex items-center justify-center">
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
              生成故事中...
            </span>
          ) : (
            '生成故事'
          )}
        </button>
      </div>
    </form>
  );
};

export default StoryInputForm;
