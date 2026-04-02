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

要求：
1. 场景数量：${sceneCount}个（15-30之间）
2. 每个场景需要包含：
   - 场景编号
   - 详细的场景描述（包含环境、人物、动作）
   - 角色动作和表情
   - 画面重点
   - 2-4句旁白文案（用于后续配音）

【重要】为了保持图片风格一致性，请特别注意：
3. characterDescription（角色描述）必须非常详细和具体：
   - 包含主角的年龄、性别、发型、发色、眼睛颜色、服装款式、服装颜色
   - 例如："一个7岁的小男孩，短棕色头发，大大的蓝色眼睛，穿着绿色T恤和蓝色短裤，白色运动鞋"
   - 这个描述会被添加到每一个场景的图片生成提示词中，确保主角外观一致

4. styleDescription（风格描述）必须包含：
   - 画面整体色调（如：温暖的黄色调、柔和的粉色调）
   - 线条风格（如：圆润的线条、简洁的轮廓）
   - 背景风格（如：简约的室内场景、温馨的家庭环境）
   - 光线效果（如：柔和的自然光、温暖的室内灯光）
   - 例如："温暖的黄色调，圆润柔和的线条，简约温馨的家庭室内场景，柔和的自然光线"

5. 场景描述要具体、生动，但要保持整体环境的一致性
   - 如果故事发生在同一个地点，每个场景都要提到这个地点的特征
   - 例如：如果是"爷爷的老房子"，每个场景都要提到"老房子的温馨客厅"或"老房子的厨房"等

6. 旁白文案要与画面内容紧密对应

请严格按照以下JSON格式输出，不要包含任何其他文字：
{
  "characterDescription": "主角的详细外观描述（年龄、性别、发型、发色、眼睛、服装等）",
  "styleDescription": "画面风格描述（色调、线条、背景风格、光线等）",
  "scenes": [
    {
      "sceneNumber": 1,
      "description": "场景详细描述",
      "characterAction": "角色动作和表情",
      "focus": "画面重点",
      "narrationText": "旁白文案（2-4句）"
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
