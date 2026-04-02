/**
 * Character Matcher Service
 * 根据场景描述中的角色名字，匹配对应的参考图片和角色描述
 */

export interface CharacterMatch {
  name: string;
  imageUrl: string;
  description: string;
}

export class CharacterMatcher {
  private characterImages: Map<string, string>;
  private characterDescriptions: Map<string, string>;
  private baseUrl: string;

  constructor(baseUrl: string = 'http://localhost:5174') {
    this.baseUrl = baseUrl;
    
    // 初始化角色图片映射（文件名 -> URL）
    this.characterImages = new Map([
      ['beep', `${baseUrl}/characters/Beep.jpeg`],
      ['jeep', `${baseUrl}/characters/Jeep.jpeg`],
      ['joy', `${baseUrl}/characters/Joy.jpeg`],
      ['max', `${baseUrl}/characters/Max.jpeg`],
      ['zac', `${baseUrl}/characters/zac.jpeg`],
      ['family', `${baseUrl}/characters/family.jpeg`],
      ['town', `${baseUrl}/characters/town.jpeg`],
    ]);

    // 角色外观描述（根据你的图片，你可以修改这些描述）
    this.characterDescriptions = new Map([
      ['beep', 'Beep是一个可爱的机器人角色'],
      ['jeep', 'Jeep是一辆卡通吉普车'],
      ['joy', 'Joy是一个开朗的小女孩'],
      ['max', 'Max是一个戴眼镜的工程师角色'],
      ['zac', 'Zac是一个活泼的小男孩'],
      ['family', '温馨的家庭场景'],
      ['town', '可爱的卡通小镇'],
    ]);
  }

  /**
   * 从场景描述中提取角色名字并返回角色信息
   */
  matchCharacters(sceneDescription: string, characterAction?: string): CharacterMatch[] {
    const text = `${sceneDescription} ${characterAction || ''}`.toLowerCase();
    const matches: CharacterMatch[] = [];

    // 检查每个角色名字是否出现在文本中
    for (const [name, url] of this.characterImages.entries()) {
      if (text.includes(name)) {
        matches.push({
          name,
          imageUrl: url,
          description: this.characterDescriptions.get(name) || '',
        });
      }
    }

    return matches;
  }

  /**
   * 获取所有可用的角色列表
   */
  getAvailableCharacters(): string[] {
    return Array.from(this.characterImages.keys());
  }
}
