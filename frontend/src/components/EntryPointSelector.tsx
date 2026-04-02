import React, { useState } from 'react';

interface EntryPointSelectorProps {
  onSelect: (entryPoint: 'theme' | 'story' | 'scenes') => void;
}

const EntryPointSelector: React.FC<EntryPointSelectorProps> = ({ onSelect }) => {
  const [selected, setSelected] = useState<'theme' | 'story' | 'scenes' | null>(null);

  const handleSelect = (type: 'theme' | 'story' | 'scenes') => {
    setSelected(type);
    onSelect(type);
  };

  const options = [
    {
      type: 'theme' as const,
      icon: '💡',
      title: '从主题开始',
      description: '输入故事主题，AI帮你生成完整故事和分镜',
      steps: '主题 → 生成故事 → 生成分镜 → 生成图片',
    },
    {
      type: 'story' as const,
      icon: '📝',
      title: '从故事开始',
      description: '已有故事内容，直接生成分镜和图片',
      steps: '上传故事 → 生成分镜 → 生成图片',
    },
    {
      type: 'scenes' as const,
      icon: '🎬',
      title: '从分镜开始',
      description: '已有分镜脚本，直接生成图片',
      steps: '上传分镜 → 生成图片',
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">选择创作方式</h2>
        <p className="text-gray-600">根据你已有的内容，选择合适的起点</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {options.map((option) => (
          <button
            key={option.type}
            onClick={() => handleSelect(option.type)}
            className={`p-6 rounded-lg border-2 transition-all text-left ${
              selected === option.type
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
            }`}
          >
            <div className="text-4xl mb-3">{option.icon}</div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              {option.title}
            </h3>
            <p className="text-sm text-gray-600 mb-3">{option.description}</p>
            <div className="text-xs text-gray-500 bg-gray-100 rounded px-2 py-1">
              {option.steps}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default EntryPointSelector;
