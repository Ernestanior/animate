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

【关键原则】每个分镜=一个简单动作+一个简单画面

【重要规则】：

1. mainCharacter（主角描述）：
   - 只描述基本特征：物种/年龄、主要颜色、一个显著特征
   - 例如："小蜗牛，棕色壳，圆圆的眼睛"
   - 不要描述表情（如"大大的眼睛"会导致无法闭眼）
   - 不要描述动作状态

2. characterTransformations（角色形态变化）：
   - 如果主角在故事中会变化形态（如毛毛虫变蝴蝶），需要定义
   - 格式：{"形态名": "该形态的描述"}
   - 例如：{"毛毛虫": "青色皮肤小虫，10条腿，花瓣形花纹", "蝴蝶": "五彩斑斓翅膀，金色光芒"}
   - 如果没有形态变化，设为空对象 {}

3. supportingCharacters（配角描述）：
   - 为每个配角提供固定描述，确保前后一致
   - 格式：{"角色名": "简短描述"}
   - 例如：{"妈妈": "成年鹿，温柔，棕色毛发，双脚站立", "小鸟": "蓝色小鸟，黄色嘴巴"}
   - 配角描述要包含关键姿态特征（如"双脚站立"、"四脚着地"）

4. styleDescription（风格描述）：
   - 只需要：色调、线条风格
   - 例如："温暖色调，简洁线条，卡通风格"

5. 每个场景的描述（description）：
   - 【必须】一个场景只能有一个动作
   - 【必须】综合描述：环境+角色+动作+焦点，全部写在一起
   - 【禁止】包含任何对话或引号
   - 【禁止】多个动作（如"尝试...发现...决定..."要拆成3个场景）
   - 好的例子："小蜗牛在石头前停下，看着挡路的大石头"
   - 坏的例子："小蜗牛尝试从左边绕过石头，发现不行，又试试右边"（太多动作）

6. hasMainCharacter（是否有主角）：
   - true: 该场景包含主角
   - false: 该场景不包含主角（如纯景物、其他角色的场景）

7. mainCharacterForm（主角形态）：
   - 如果主角有形态变化，标记该场景中主角的形态
   - 例如："毛毛虫" 或 "蝴蝶"
   - 如果没有形态变化，可以省略或设为null

8. supportingCharacters（场景中的配角）：
   - 列出该场景中出现的配角名字
   - 例如：["妈妈", "小鸟"]
   - 如果没有配角，设为空数组 []

9. narrationText（旁白）：
   - 1-2句简短旁白
   - 不要包含对话

10. 场景数量：${sceneCount}个

【拆分示例】：
坏的拆分："小蜗牛尝试从左边绕过，发现不行，又试试右边，最后决定从下面钻过去"
好的拆分：
- 场景1："小蜗牛尝试从石头左边绕过"
- 场景2:"小蜗牛发现左边走不通，停下来思考"
- 场景3："小蜗牛尝试从石头右边绕过"
- 场景4："小蜗牛发现右边也不行"
- 场景5："小蜗牛发现石头下方有缝隙"
- 场景6："小蜗牛从石头下方的缝隙钻过去"

请严格按照以下JSON格式输出，不要包含任何其他文字：
{
  "mainCharacter": "主角简短描述（不含表情和动作）",
  "characterTransformations": {
    "形态名1": "该形态的详细描述",
    "形态名2": "该形态的详细描述"
  },
  "supportingCharacters": {
    "角色名1": "固定描述（含姿态特征）",
    "角色名2": "固定描述（含姿态特征）"
  },
  "styleDescription": "简洁的风格描述",
  "scenes": [
    {
      "sceneNumber": 1,
      "description": "综合描述：环境+角色+单一动作+焦点",
      "hasMainCharacter": true,
      "mainCharacterForm": "形态名（如果有形态变化）",
      "supportingCharacters": ["角色名1"],
      "narrationText": "简短旁白"
    }
  ]
}

【形态变化示例】：
如果故事是"毛毛虫小绿变成蝴蝶"：
- mainCharacter: "小绿"
- characterTransformations: {
    "毛毛虫": "青色皮肤小虫，10条腿，花瓣形花纹",
    "蝴蝶": "五彩斑斓翅膀，金色光芒"
  }
- 前半部分场景: mainCharacterForm: "毛毛虫"
- 变化场景: description描述变化过程
- 后半部分场景: mainCharacterForm: "蝴蝶"`;
}

function getLanguageInstruction(language: string): string {
  switch (language) {
    case 'English':
      return '【IMPORTANT】Generate ALL text fields in English. Use simple English suitable for children aged 3-8.';
    case '日本語':
      return '【重要】すべてのテキストフィールドを日本語で生成してください。3-8歳の子供に適した簡単な日本語を使用してください。';
    case '한국어':
      return '【중요】모든 텍스트 필드를 한국어로 생성해주세요. 3-8세 어린이에게 적합한 간단한 한국어를 사용해주세요。';
    case '中文':
    default:
      return '【重要】所有文本字段都必须用中文生成。使用适合3-8岁儿童的简单中文词汇。';
  }
}
