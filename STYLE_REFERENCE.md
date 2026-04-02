# 风格参考图片说明

## 图片位置
`frontend/public/style-reference.jpeg`

## 图片分析
根据提供的图片 `/Users/ern/Desktop/code/animate/type.jpeg`，这是一张 1024x1024 的 JPEG 图片。

## 风格描述
需要查看图片内容来确定具体风格。建议的风格描述方式：

1. 画面风格：卡通/写实/水彩/扁平等
2. 人物特征：年龄、服装、表情等
3. 色彩风格：明亮/柔和/对比强烈等
4. 构图特点：简洁/复杂/对称等

## 使用方式

### 后端集成
在图片生成服务中，需要：

1. 读取风格参考图片
2. 将其作为风格参考传递给图片生成API
3. 确保所有生成的图片都遵循这个风格

### 修改位置
需要修改以下文件：

1. `backend/src/services/image/ImageGenerationService.ts` - 添加风格参考图片的处理
2. `backend/src/services/image/JimengAPIClient.ts` - 在API调用中包含风格参考

### 实现建议

```typescript
// 在 ImageGenerationService 中
async generateImage(prompt: string, styleReference?: string) {
  // 使用固定的风格参考图片
  const styleImageUrl = 'https://your-domain.com/style-reference.jpeg';
  
  // 或者从本地读取并上传
  const styleImageBase64 = await this.loadStyleReference();
  
  // 传递给 API
  return await this.jimengClient.generateWithStyle(prompt, styleImageBase64);
}
```

## 注意事项

1. 风格参考图片应该上传到可公开访问的位置（如 R2 存储）
2. 或者在每次调用时将图片转换为 base64 传递
3. 确保图片大小适合 API 要求（通常 1024x1024 是标准尺寸）
4. 所有场景的图片生成都应使用同一个风格参考，保持一致性
