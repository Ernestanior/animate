/**
 * Scene Splitter Prompt Templates
 */

export function buildSceneSplitterPrompt(
  storyContent: string,
  sceneCount: number,
  language: string = '中文'
): string {
  const languageInstruction = getLanguageInstruction(language);
  
  return `你是一位专业的分镜师。请将以下儿童故事拆解为${sceneCount}个分镜场景。

故事内容：
${storyContent}

${languageInstruction}

【重要】分镜描述要简洁明了，避免过于复杂的细节：

1. characterDescription（角色描述）- 简洁描述主角外观：
   - 只需要：年龄、性别、主要特征（发型/发色、服装颜色）
   - 例如："7岁小男孩，短棕发，蓝色T恤"
   - 不要过度描述细节

2. styleDescription（风格描述）- 简洁描述画面风格：
   - 只需要：色调、线条风格、整体氛围
   - 例如："温暖色调，简洁线条，卡通风格"
   - 不要过度描述光线和背景细节

3. 每个场景的描述要简短清晰：
   - description: 用1-2句话描述场景（环境+人物位置）
   - characterAction: 用1句话描述角色在做什么
   - focus: 用3-5个词描述画面重点
   - narrationText: 2-3句旁白

4. 场景数量：${sceneCount}个（建议10-20个）

请严格按照以下JSON格式输出，不要包含任何其他文字：
{
  "characterDescription": "简洁的角色描述",
  "styleDescription": "简洁的风格描述",
  "scenes": [
    {
      "sceneNumber": 1,
      "description": "简短的场景描述",
      "characterAction": "简短的动作描述",
      "focus": "画面焦点关键词",
      "narrationText": "旁白文案"
    }
  ]
}`;
}

function getLanguageInstruction(language: string): string {
  switch (language) {
    case 'English':
      return '【IMPORTANT】Generate ALL text fields (description, characterAction, focus, narrationText) in English. Use simple English suitable for children aged 3-8.';
    case '日本語':
      return '【重要】すべてのテキストフィールド（description、characterAction、focus、narrationText）を日本語で生成してください。3-8歳の子供に適した簡単な日本語を使用してください。';
    case '한국어':
      return '【중요】모든 텍스트 필드(description, characterAction, focus, narrationText)를 한국어로 생성해주세요. 3-8세 어린이에게 적합한 간단한 한국어를 사용해주세요.';
    case '中文':
    default:
      return '【重要】所有文本字段（description、characterAction、focus、narrationText）都必须用中文生成。使用适合3-8岁儿童的简单中文词汇。';
  }
}
