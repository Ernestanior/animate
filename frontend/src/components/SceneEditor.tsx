import React, { useState } from 'react';
import { SceneData } from '../api/tasks';

interface SceneEditorProps {
  taskId: string;
  scenes: SceneData[];
  onUpdateScene: (sceneNumber: number, updates: Partial<SceneData>) => void;
  onConfirm: () => void;
  isLoading: boolean;
}

const SceneEditor: React.FC<SceneEditorProps> = ({
  taskId,
  scenes,
  onUpdateScene,
  onConfirm,
  isLoading,
}) => {
  const [expandedScene, setExpandedScene] = useState<number | null>(null);
  const [editingScene, setEditingScene] = useState<number | null>(null);
  const [editData, setEditData] = useState<Partial<SceneData>>({});

  const handleEdit = (scene: SceneData) => {
    setEditingScene(scene.sceneNumber);
    setEditData({
      description: scene.description,
      narrationText: scene.narrationText,
      characterAction: scene.characterAction,
      focus: scene.focus,
    });
  };

  const handleSave = (sceneNumber: number) => {
    onUpdateScene(sceneNumber, editData);
    setEditingScene(null);
    setEditData({});
  };

  const handleCancel = () => {
    setEditingScene(null);
    setEditData({});
  };

  const toggleExpand = (sceneNumber: number) => {
    setExpandedScene(expandedScene === sceneNumber ? null : sceneNumber);
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">分镜脚本</h2>
        <span className="text-sm text-gray-600">共 {scenes.length} 个场景</span>
      </div>

      <div className="space-y-3 max-h-[600px] overflow-y-auto">
        {scenes.map((scene) => (
          <div
            key={scene.sceneNumber}
            className="border border-gray-200 rounded-lg overflow-hidden"
          >
            <div
              className="flex items-center justify-between p-4 bg-gray-50 cursor-pointer hover:bg-gray-100"
              onClick={() => toggleExpand(scene.sceneNumber)}
            >
              <div className="flex items-center space-x-3">
                <span className="font-semibold text-gray-700">
                  场景 {scene.sceneNumber}
                </span>
                {scene.isEdited && (
                  <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded">
                    已编辑
                  </span>
                )}
              </div>
              <svg
                className={`w-5 h-5 text-gray-500 transition-transform ${
                  expandedScene === scene.sceneNumber ? 'transform rotate-180' : ''
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>

            {expandedScene === scene.sceneNumber && (
              <div className="p-4 space-y-3">
                {editingScene === scene.sceneNumber ? (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        场景描述
                      </label>
                      <textarea
                        value={editData.description || ''}
                        onChange={(e) =>
                          setEditData({ ...editData, description: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        rows={3}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        旁白文本
                      </label>
                      <textarea
                        value={editData.narrationText || ''}
                        onChange={(e) =>
                          setEditData({ ...editData, narrationText: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        rows={2}
                      />
                    </div>
                    <div className="flex justify-end space-x-2">
                      <button
                        onClick={handleCancel}
                        className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300"
                      >
                        取消
                      </button>
                      <button
                        onClick={() => handleSave(scene.sceneNumber)}
                        className="px-4 py-2 text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                      >
                        保存
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <p className="text-sm font-medium text-gray-700">场景描述:</p>
                      <p className="text-sm text-gray-600 mt-1">{scene.description}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-700">旁白:</p>
                      <p className="text-sm text-gray-600 mt-1">{scene.narrationText}</p>
                    </div>
                    <div className="flex justify-end">
                      <button
                        onClick={() => handleEdit(scene)}
                        className="px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                      >
                        编辑
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex justify-end pt-4">
        <button
          onClick={onConfirm}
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
              生成图片中...
            </span>
          ) : (
            '确认分镜，开始生成图片'
          )}
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          💡 提示：点击场景可展开查看详情，你可以编辑任何场景的内容。确认后将开始生成图片。
        </p>
      </div>
    </div>
  );
};

export default SceneEditor;
