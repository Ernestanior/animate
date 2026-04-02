# 如何使用风格参考图片

## 图片位置
- 原始位置: `/Users/ern/Desktop/code/animate/type.jpeg`
- 项目位置: `frontend/public/style-reference.jpeg`
- 文件大小: 169KB
- 尺寸: 1024x1024
- 格式: JPEG

## 查看图片
你可以通过以下方式查看风格图片：
1. 在 Finder 中打开 `frontend/public/style-reference.jpeg`
2. 或在浏览器中访问 `http://localhost:5173/style-reference.jpeg`（前端运行时）

## 风格分析步骤

请查看图片后，确定以下信息：

### 1. 画面风格
- [ ] 卡通风格
- [ ] 写实风格
- [ ] 水彩风格
- [ ] 扁平插画
- [ ] 3D渲染
- [ ] 其他: ___________

### 2. 人物特征
- 年龄: ___________
- 性别: ___________
- 服装风格: ___________
- 发型: ___________
- 表情特点: ___________

### 3. 色彩特征
- 主色调: ___________
- 色彩饱和度: 高/中/低
- 对比度: 强/中/弱
- 整体氛围: 明亮/柔和/温暖/冷色调

### 4. 构图特点
- 背景复杂度: 简洁/适中/复杂
- 人物占比: ___________
- 视角: 正面/侧面/俯视/仰视

## 集成到图片生成

### 方案1: 上传到 Cloudflare R2（推荐）

```bash
# 使用 wrangler 上传到 R2
cd backend
npx wrangler r2 object put story-images/style-reference.jpeg --file ../frontend/public/style-reference.jpeg
```

然后在代码中使用公开URL：
```typescript
const STYLE_REFERENCE_URL = 'https://your-r2-domain.com/style-reference.jpeg';
```

### 方案2: 转换为 Base64

在图片生成服务中：

```typescript
import fs from 'fs';
import path from 'path';

class ImageGenerationService {
  private styleReferenceBase64: string;

  constructor() {
    // 读取风格参考图片并转换为 base64
    const imagePath = path.join(__dirname, '../../../frontend/public/style-reference.jpeg');
    const imageBuffer = fs.readFileSync(imagePath);
    this.styleReferenceBase64 = imageBuffer.toString('base64');
  }

  async generateImage(prompt: string) {
    // 在生成图片时包含风格参考
    return await this.jimengClient.generate({
      prompt,
      styleReference: this.styleReferenceBase64,
      // 或者
      styleReferenceUrl: STYLE_REFERENCE_URL,
    });
  }
}
```

### 方案3: 在 Cloudflare Workers 中使用

由于 Cloudflare Workers 不支持文件系统，推荐：

1. 将图片上传到 R2
2. 在环境变量中配置 URL
3. 在 wrangler.toml 中添加：

```toml
[vars]
STYLE_REFERENCE_URL = "https://your-r2-domain.com/style-reference.jpeg"
```

## 修改图片生成提示词

根据风格图片的特征，需要在生成提示词时添加风格描述。

示例（需要根据实际图片调整）：

```typescript
// 在 SceneSplitterService 或 ImageGenerationService 中
const styleDescription = `
画面风格：[根据图片填写]
人物特征：[根据图片填写]
色彩风格：[根据图片填写]
保持与参考图片一致的风格
`;

const fullPrompt = `${sceneDescription}\n\n${styleDescription}`;
```

## 下一步操作

1. ✅ 图片已复制到项目中
2. ⏳ 查看图片并分析风格特征
3. ⏳ 决定使用哪种方案（推荐方案1: R2）
4. ⏳ 修改图片生成服务以包含风格参考
5. ⏳ 更新提示词模板
6. ⏳ 测试图片生成效果

## 注意事项

1. 确保所有场景使用相同的风格参考
2. 风格参考图片应该清晰展示主角特征
3. 如果使用 URL 方式，确保图片可公开访问
4. 考虑图片加载性能，169KB 的大小是合适的
5. 保持原始图片备份，以便需要时重新处理
