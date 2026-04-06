/**
 * Scene Splitter Service Types
 */

export interface Scene {
  sceneNumber: number;
  description: string; // 综合描述：场景+角色+动作+焦点
  narrationText: string;
  hasMainCharacter: boolean; // 新增：该场景是否包含主角
  mainCharacterForm?: string; // 新增：主角形态（如果有形态变化）
  supportingCharacters?: string[]; // 新增：配角列表（如果有）
}

export interface SceneScript {
  mainCharacter: string; // 主角简短描述
  characterTransformations?: Record<string, string>; // 新增：角色形态变化 {形态名: 描述}
  supportingCharacters?: Record<string, string>; // 配角描述映射 {名字: 描述}
  styleDescription: string;
  scenes: Scene[];
}

export interface SceneSplitterOptions {
  storyContent: string;
  targetSceneCount: number;
  language?: string;
}

export class SceneSplitterError extends Error {
  constructor(
    message: string,
    public code:
      | 'SCENE_COUNT_INVALID'
      | 'INVALID_JSON'
      | 'MISSING_FIELDS'
      | 'SPLITTING_FAILED',
    public retryable: boolean = false
  ) {
    super(message);
    this.name = 'SceneSplitterError';
  }
}
