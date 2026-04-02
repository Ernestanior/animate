import React, { useState } from 'react';

interface Scene {
  sceneNumber: number;
  description: string;
  narrationText: string;
  characterAction?: string;
  focus?: string;
}

interface ScenesUploadFormProps {
  onSubmit: (theme: string, storyContent: string, scenes: Scene[]) => void;
  isLoading: boolean;
}

const ScenesUploadForm: React.FC<ScenesUploadFormProps> = ({ onSubmit, isLoading }) => {
  const [theme, setTheme] = useState('');
  const [storyContent, setStoryContent] = useState('');
  const [scenesText, setScenesText] = useState('');
  const [errors, setErrors] = useState<{ theme?: string; scenes?: string }>({});

  const parseScenes = (text: string): Scene[] => {
    const scenes: Scene[] = [];
    const lines = text.split('\n').filter(line => line.trim());
    
    let currentScene: Partial<Scene> | null = null;
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      // 场景编号
      if (trimmed.match(/^场景\s*(\d+)|^(\d+)\./)) {
        if (currentScene && currentScene.sceneNumber && currentScene.description && currentScene.narrationText) {
          scenes.push(currentScene as Scene);
        }
        const match = trimmed.match(/(\d+)/);
        currentScene = {
          sceneNumber: match ? parseInt(match[1]) : scenes.length + 1,
          description: '',
          narrationText: '',
        };
      }
      // 描述
      else if (trimmed.startsWith('描述:') || trimmed.startsWith('场景描述:')) {
        if (currentScene) {
          currentScene.description = trimmed.replace(/^(描述|场景描述):\s*/, '');
        }
      }
      // 旁白
      else if (trimmed.startsWith('旁白:') || trimmed.startsWith('narration:')) {
        if (currentScene) {
          currentScene.narrationText = trimmed.replace(/^(旁白|narration):\s*/i, '');
        }
      }
      // 如果没有标签，尝试智能识别
      else if (currentScene && !currentScene.description) {
        currentScene.description = trimmed;
      } else if (currentScene && !currentScene.narrationText) {
        currentScene.narrationText = trimmed;
      }
    }
    
    // 添加最后一个场景
    if (currentScene && currentScene.sceneNumber && currentScene.description && currentScene.narrationText) {
      scenes.push(currentScene as Scene);
    }
    
    return scenes;
  };

  const validateForm = (): boolean => {
    const newErrors: { theme?: string; scenes?: string } = {};

    if (!theme.trim()) {
      newErrors.theme = '主题不能为空';
    }

    if (!scenesText.trim()) {
      newErrors.scenes = '分镜内容不能为空';
    } else {
      const parsed = parseScenes(scenesText);
      if (parsed.length === 0) {
        newErrors.scenes = '无法解析分镜内容，请检查格式';
      } else if (parsed.length < 5) {
        newErrors.scenes = '分镜数量太少，至少需要5个场景';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    
    const scenes = parseScenes(scenesText);
    onSubmit(theme.trim(), storyContent.trim() || '用户提供的分镜', scenes);
  };

  const exampleFormat = `场景1
描述: 农夫在田地里查看禾苗
旁白: 从前有个农夫，他种了一片禾苗

场景2
描述: 农夫焦急地看着禾苗
旁白: 他每天都去看，但禾苗长得很慢`;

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
          故事内容（可选）
        </label>
        <textarea
          id="story"
          value={storyContent}
          onChange={(e) => setStoryContent(e.target.value)}
          placeholder="如果有完整故事，可以在这里输入..."
          rows={4}
          disabled={isLoading}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"
        />
      </div>

      <div>
        <label htmlFor="scenes" className="block text-sm font-medium text-gray-700 mb-2">
          分镜脚本 <span className="text-red-500">*</span>
        </label>
        <textarea
          id="scenes"
          value={scenesText}
          onChange={(e) => setScenesText(e.target.value)}
          placeholder={exampleFormat}
          rows={12}
          disabled={isLoading}
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 resize-none font-mono text-sm ${
            errors.scenes ? 'border-red-500' : 'border-gray-300'
          }`}
        />
        {errors.scenes && <p className="mt-1 text-sm text-red-600">{errors.scenes}</p>}
        <p className="mt-1 text-sm text-gray-500">
          支持格式：每个场景包含"场景X"、"描述:"和"旁白:"
        </p>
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
        {isLoading ? '生成图片中...' : '上传分镜并生成图片'}
      </button>
    </form>
  );
};

export default ScenesUploadForm;
