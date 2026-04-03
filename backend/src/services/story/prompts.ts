/**
 * Story Generation Prompt Templates
 */

export function buildStoryGenerationPrompt(theme: string, wordCount: string = '500-1000', language: string = '中文'): string {
  const languageInstruction = getLanguageInstruction(language);
  const wordCountInstruction = getWordCountInstruction(wordCount);
  
  return `你是一位专业的儿童故事作家。请根据以下主题创作一个适合3-8岁儿童的启蒙故事。

主题：${theme}

${languageInstruction}

${wordCountInstruction}

重要要求：
1. 语言简单易懂，使用短句和常见词汇
2. 情节完整，包含起因、经过、高潮、结局
3. 包含明确的教育意义或道德寓意
4. 描述生动，富有画面感，便于后续拆解为分镜头
5. 适合3-8岁儿童理解和接受
6. 内容积极向上，不包含暴力、恐怖等不适宜内容

请直接输出完整的故事文案。不需要额外说明或标题。`;
}

function getWordCountInstruction(wordCount: string): string {
  switch (wordCount) {
    case '200':
      return '【字数要求】故事必须在200字以内完成，要简洁精炼，直接讲述核心情节。';
    case '200-500':
      return '【字数要求】故事必须在200-500字之间，控制在500字以内，情节紧凑完整。';
    case '500-1000':
      return '【字数要求】故事必须在500-1000字之间，控制在1000字以内，情节适度展开。';
    case '1000-1500':
      return '【字数要求】故事必须在1000-1500字之间，控制在1500字以内，情节充分展开。';
    case '1500-2000':
      return '【字数要求】故事必须在1500-2000字之间，控制在2000字以内，情节详细丰富。';
    default:
      return '【字数要求】故事必须在500-1000字之间，控制在1000字以内。';
  }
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
