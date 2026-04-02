# Download Service

下载服务模块，负责处理图片打包和下载功能。

## 功能特性

- ✅ 创建包含所有图片的 ZIP 压缩包
- ✅ 生成结构化旁白文案文本文件
- ✅ 生成场景描述 JSON 文件
- ✅ 支持单张图片下载
- ✅ 图片按 `scene_XX.png` 格式命名
- ✅ 兼容 Cloudflare Workers 环境

## 使用方法

### 初始化服务

```typescript
import { DownloadService } from './services/download';
import { drizzle } from 'drizzle-orm/d1';

const db = drizzle(env.DB);
const downloadService = new DownloadService(db);
```

### 创建 ZIP 压缩包

```typescript
try {
  const zipData = await downloadService.createZipArchive(taskId);
  
  // 返回 ZIP 文件
  return new Response(zipData, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="story_images_${taskId}.zip"`,
    },
  });
} catch (error) {
  if (error instanceof DownloadError) {
    return new Response(error.message, { status: error.statusCode });
  }
  throw error;
}
```

### 下载单张图片

```typescript
try {
  const imageData = await downloadService.getSingleImage(taskId, sceneNumber);
  
  return new Response(imageData, {
    headers: {
      'Content-Type': 'image/png',
      'Content-Disposition': `attachment; filename="scene_${sceneNumber}.png"`,
    },
  });
} catch (error) {
  if (error instanceof DownloadError) {
    return new Response(error.message, { status: error.statusCode });
  }
  throw error;
}
```

## ZIP 文件结构

生成的 ZIP 文件包含以下内容：

```
story_images.zip
├── scene_01.png          # 场景 1 图片
├── scene_02.png          # 场景 2 图片
├── ...
├── scene_20.png          # 场景 20 图片
├── narration.txt         # 旁白文案文本文件
└── scenes.json           # 场景描述 JSON 文件
```

### narration.txt 格式

```markdown
# 旁白文案

适用于剪映配音

---

## 场景 1

很久很久以前，有一个农夫种了一些禾苗。
他每天都去田里看禾苗长高了没有。

---

## 场景 2

...
```

### scenes.json 格式

```json
[
  {
    "sceneNumber": 1,
    "description": "农田场景，一个农夫站在田边...",
    "characterAction": "农夫弯腰查看禾苗",
    "focus": "农夫的焦急表情",
    "narrationText": "很久很久以前，有一个农夫种了一些禾苗...",
    "imageUrl": "https://..."
  }
]
```

## 错误处理

服务会抛出 `DownloadError` 异常，包含以下错误类型：

- `TASK_NOT_FOUND` (404): 任务不存在
- `TASK_NOT_COMPLETED` (400): 任务尚未完成
- `NO_IMAGES` (404): 没有可用的图片
- `IMAGE_FETCH_FAILED` (500): 图片下载失败
- `ZIP_CREATION_FAILED` (500): ZIP 创建失败
- `SCENE_NOT_FOUND` (404): 场景不存在

## 技术实现

### ZIP 文件生成

使用自定义的 ZIP 工具 (`zip-utils.ts`)，完全兼容 Cloudflare Workers 环境：

- 不依赖 Node.js 的 `fs` 或 `stream` 模块
- 使用 Web 标准 API（`Uint8Array`, `DataView`）
- 实现 ZIP 文件格式规范
- 支持 CRC32 校验和计算

### 图片获取

使用 `fetch` API 下载图片：

```typescript
const response = await fetch(imageUrl);
const arrayBuffer = await response.arrayBuffer();
const imageData = new Uint8Array(arrayBuffer);
```

## 性能考虑

- 图片按需下载，不预先缓存
- 单个图片下载失败不影响其他图片
- ZIP 文件在内存中生成，适合中小型文件
- 对于大量图片，建议分批处理

## 需求映射

- **需求 8.2**: 批量下载所有图片
- **需求 8.3**: ZIP 文件包含所有图片
- **需求 8.4**: 生成旁白文案文本文件
- **需求 8.5**: 生成场景描述 JSON 文件
- **需求 8.6**: 图片按 scene_XX.png 格式命名，支持单张下载
