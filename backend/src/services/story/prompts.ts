/**
 * Story Generation Prompt Templates
 */

export function buildStoryGenerationPrompt(theme: string, language: string = '中文'): string {
  const languageInstruction = getLanguageInstruction(language);
  
  return `你是一位专业的儿童故事作家。请根据以下主题创作一个适合3-8岁儿童的启蒙故事。

主题：${theme}

${languageInstruction}

重要要求：
1. 【必须】故事长度必须在1000-2000字之间，这是硬性要求，不能少于1000字
2. 语言简单易懂，使用短句和常见词汇
3. 情节完整，包含起因、经过、高潮、结局四个部分，每个部分都要充分展开
4. 包含明确的教育意义或道德寓意
5. 描述生动，富有画面感，便于后续拆解为分镜头
6. 适合3-8岁儿童理解和接受
7. 内容积极向上，不包含暴力、恐怖等不适宜内容

故事结构建议：
- 开头（200-300字）：介绍主角和背景
- 发展（300-500字）：展开情节，描述主角遇到的问题或挑战
- 高潮（300-500字）：问题达到顶点，主角做出关键决定
- 结局（200-400字）：问题解决，点明寓意

请直接输出完整的故事文案，确保字数达到1000字以上。不需要额外说明或标题。`;
}

function getLanguageInstruction(language: string): string {
  switch (language) {
    case 'English':
      return '【重要】Please write the story in English. Use simple English words suitable for children aged 3-8.';
    case '日本語':
      return '【重要】日本語で物語を書いてください。3-8歳の子供に適した簡単な日本語を使用してください。';
    case '한국어':
      return '【重要】한국어로 이야기를 작성해주세요. 3-8세 어린이에게 적합한 간단한 한국어를 사용해주세요.';
    case '中文':
    default:
      return '【重要】请用中文写作。使用适合3-8岁儿童的简单中文词汇。';
  }
}
