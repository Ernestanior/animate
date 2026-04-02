/**
 * Scene Splitter Service Types
 */

export interface Scene {
  sceneNumber: number;
  description: string;
  characterAction: string;
  focus: string;
  narrationText: string;
}

export interface SceneScript {
  characterDescription: string;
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
