# Scene Splitter Service

场景拆解服务，负责将故事文案拆解为结构化的分镜脚本。

## 功能特性

- 使用 LLM API 将故事内容智能拆解为 15-30 个场景
- 生成结构化的 JSON 格式分镜脚本
- 包含角色描述和风格描述，用于保持图片生成的一致性
- 每个场景包含详细的场景描述、角色动作、画面重点和旁白文案
- 完整的错误处理和重试机制
- API 调用日志记录

## 使用方法

### 基本用法

```typescript
import { SceneSplitterService } from './services/scene';
import type { Env } from './db';

// 初始化服务
const sceneSplitterService = new SceneSplitterService(env);

// 拆解故事
const sceneScript = await sceneSplitterService.splitIntoScenes({
  storyContent: '很久很久以前...',
  targetSceneCount: 20,
}, taskId);

console.log(`生成了 ${sceneScript.scenes.length} 个场景`);
console.log(`角色描述: ${sceneScript.characterDescription}`);
console.log(`风格描述: ${sceneScript.styleDescription}`);
```

### 场景脚本结构

```typescript
interface SceneScript {
  characterDescription: string;  // 主角外观描述
  styleDescription: string;      // 画面风格描述
  scenes: Scene[];               // 场景数组
}

interface Scene {
  sceneNumber: number;           // 场景编号
  description: string;           // 场景详细描述
  characterAction: string;       // 角色动作和表情
  focus: string;                 // 画面重点
  narrationText: string;         // 旁白文案（2-4句）
}
```

### 错误处理

```typescript
import { SceneSplitterError } from './services/scene';

try {
  const sceneScript = await sceneSplitterService.splitIntoScenes({
    storyContent: story,
    targetSceneCount: 20,
  });
} catch (error) {
  if (error instanceof SceneSplitterError) {
    console.error(`场景拆解失败: ${error.code}`);
    console.error(`错误信息: ${error.message}`);
    console.error(`可重试: ${error.retryable}`);
  }
}
```

## 错误类型

- `SCENE_COUNT_INVALID`: 生成的场景数量不在 15-30 范围内
- `INVALID_JSON`: LLM 返回的内容不是有效的 JSON 格式
- `MISSING_FIELDS`: 场景脚本缺少必需字段
- `SPLITTING_FAILED`: 场景拆解失败（通用错误）

## 验证规则

### 场景脚本验证

- ✅ 必须包含 `characterDescription` 字段
- ✅ 必须包含 `styleDescription` 字段
- ✅ `scenes` 必须是数组
- ✅ 场景数量必须在 15-30 之间

### 单个场景验证

- ✅ 必须包含所有必需字段：`sceneNumber`, `description`, `characterAction`, `focus`, `narrationText`
- ✅ `sceneNumber` 必须是正整数
- ✅ 所有字符串字段不能为空

## 配置要求

服务需要以下环境变量：

```bash
LLM_API_PROVIDER=openai  # 或 tongyi
LLM_API_KEY=your-api-key
LLM_API_BASE_URL=https://api.openai.com/v1
```

## 性能特性

- **超时控制**: 30 秒 API 超时
- **自动重试**: 最多重试 3 次
- **日志记录**: 所有 API 调用记录到数据库
- **错误恢复**: 支持重试机制

## 示例输出

```json
{
  "characterDescription": "一个穿着蓝色衣服的小农夫，戴着草帽，脸上总是带着笑容",
  "styleDescription": "温馨卡通风格，色彩明亮柔和，适合儿童观看",
  "scenes": [
    {
      "sceneNumber": 1,
      "description": "在一片绿油油的田野里，小农夫正在播种禾苗",
      "characterAction": "小农夫弯着腰，小心翼翼地把种子放进土里",
      "focus": "小农夫认真播种的动作和表情",
      "narrationText": "很久很久以前，有一个勤劳的小农夫。他在田里种下了许多禾苗的种子。"
    }
  ]
}
```

## 相关需求

本服务实现以下需求：

- **需求 3.1**: 将故事内容拆解为场景脚本
- **需求 3.2**: 生成 15-30 个场景
- **需求 3.3**: 包含角色描述
- **需求 3.4**: 包含风格描述
- **需求 3.5**: 每个场景包含所有必需字段
- **需求 3.6**: 旁白文案包含 2-4 句
- **需求 3.8**: 以 JSON 格式输出

## 测试

参考 `example.ts` 文件查看使用示例。

## 注意事项

1. 故事内容应该在 1000-2000 字之间，以确保能够拆解为足够的场景
2. 目标场景数量应该在 15-30 之间
3. LLM 可能返回 Markdown 格式的 JSON，服务会自动提取
4. 所有 API 调用都会记录到 `api_logs` 表中
