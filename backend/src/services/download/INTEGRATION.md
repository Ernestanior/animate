# Download Service Integration Guide

本文档说明如何将下载服务集成到 API 路由中。

## 前置条件

1. 任务必须处于 `completed` 状态
2. 至少有一个场景的图片生成成功
3. 数据库中有完整的任务和场景数据

## API 路由集成

### 1. 在 Hono 应用中集成

```typescript
import { Hono } from 'hono';
import { drizzle } from 'drizzle-orm/d1';
import { DownloadService, DownloadError } from './services/download';

const app = new Hono<{ Bindings: Env }>();

// 下载 ZIP 文件
app.get('/api/tasks/:taskId/download', async (c) => {
  const taskId = c.req.param('taskId');
  const db = drizzle(c.env.DB);
  const downloadService = new DownloadService(db);

  try {
    const zipData = await downloadService.createZipArchive(taskId);
    
    return new Response(zipData, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="story_images_${taskId}.zip"`,
        'Content-Length': zipData.length.toString(),
        'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
      },
    });
  } catch (error) {
    if (error instanceof DownloadError) {
      return c.json(
        {
          error: error.code,
          message: error.message,
          retryable: error.retryable,
        },
        error.statusCode
      );
    }
    
    console.error('Unexpected error in download:', error);
    return c.json(
      {
        error: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
      },
      500
    );
  }
});

// 下载单张图片
app.get('/api/tasks/:taskId/images/:sceneNumber', async (c) => {
  const taskId = c.req.param('taskId');
  const sceneNumber = parseInt(c.req.param('sceneNumber'), 10);
  
  if (isNaN(sceneNumber) || sceneNumber < 1) {
    return c.json(
      {
        error: 'INVALID_SCENE_NUMBER',
        message: 'Scene number must be a positive integer',
      },
      400
    );
  }

  const db = drizzle(c.env.DB);
  const downloadService = new DownloadService(db);

  try {
    const imageData = await downloadService.getSingleImage(taskId, sceneNumber);
    
    return new Response(imageData, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="scene_${String(sceneNumber).padStart(2, '0')}.png"`,
        'Content-Length': imageData.length.toString(),
        'Cache-Control': 'public, max-age=31536000', // Cache for 1 year
      },
    });
  } catch (error) {
    if (error instanceof DownloadError) {
      return c.json(
        {
          error: error.code,
          message: error.message,
          retryable: error.retryable,
        },
        error.statusCode
      );
    }
    
    console.error('Unexpected error in image download:', error);
    return c.json(
      {
        error: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
      },
      500
    );
  }
});
```

### 2. 添加中间件（可选）

#### 速率限制中间件

```typescript
import { Context, Next } from 'hono';

async function rateLimitMiddleware(c: Context, next: Next) {
  const userId = c.get('userId'); // 假设已通过认证中间件设置
  const key = `download:${userId}:${Date.now() / 60000 | 0}`; // 每分钟
  
  const count = await c.env.CACHE.get(key);
  if (count && parseInt(count) >= 10) {
    return c.json(
      {
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many download requests. Please try again later.',
      },
      429
    );
  }
  
  await c.env.CACHE.put(key, String((parseInt(count || '0') + 1)), {
    expirationTtl: 60,
  });
  
  await next();
}

// 应用中间件
app.get('/api/tasks/:taskId/download', rateLimitMiddleware, async (c) => {
  // ... 下载逻辑
});
```

#### 认证中间件

```typescript
async function authMiddleware(c: Context, next: Next) {
  const token = c.req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return c.json(
      {
        error: 'UNAUTHORIZED',
        message: 'Authentication required',
      },
      401
    );
  }
  
  // 验证 token 并获取用户信息
  const userId = await verifyToken(token);
  if (!userId) {
    return c.json(
      {
        error: 'INVALID_TOKEN',
        message: 'Invalid or expired token',
      },
      401
    );
  }
  
  c.set('userId', userId);
  await next();
}
```

#### 任务所有权验证中间件

```typescript
async function verifyTaskOwnership(c: Context, next: Next) {
  const taskId = c.req.param('taskId');
  const userId = c.get('userId');
  const db = drizzle(c.env.DB);
  
  const task = await db
    .select()
    .from(generationTasks)
    .where(eq(generationTasks.id, taskId))
    .get();
  
  if (!task) {
    return c.json(
      {
        error: 'TASK_NOT_FOUND',
        message: 'Task not found',
      },
      404
    );
  }
  
  if (task.userId !== userId) {
    return c.json(
      {
        error: 'FORBIDDEN',
        message: 'You do not have permission to access this task',
      },
      403
    );
  }
  
  await next();
}
```

### 3. 完整的路由配置

```typescript
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';

const app = new Hono<{ Bindings: Env }>();

// 全局中间件
app.use('*', logger());
app.use('*', cors());

// 下载路由（带认证和权限验证）
app.get(
  '/api/tasks/:taskId/download',
  authMiddleware,
  verifyTaskOwnership,
  rateLimitMiddleware,
  async (c) => {
    // 下载逻辑
  }
);

app.get(
  '/api/tasks/:taskId/images/:sceneNumber',
  authMiddleware,
  verifyTaskOwnership,
  rateLimitMiddleware,
  async (c) => {
    // 单张图片下载逻辑
  }
);

export default app;
```

## 错误处理

### 错误代码说明

| 错误代码 | HTTP 状态码 | 描述 | 可重试 |
|---------|------------|------|--------|
| `TASK_NOT_FOUND` | 404 | 任务不存在 | ❌ |
| `TASK_NOT_COMPLETED` | 400 | 任务尚未完成 | ✅ |
| `NO_IMAGES` | 404 | 没有可用的图片 | ❌ |
| `IMAGE_FETCH_FAILED` | 500 | 图片下载失败 | ✅ |
| `ZIP_CREATION_FAILED` | 500 | ZIP 创建失败 | ❌ |
| `SCENE_NOT_FOUND` | 404 | 场景不存在 | ❌ |

### 客户端错误处理示例

```typescript
async function downloadStoryImages(taskId: string) {
  try {
    const response = await fetch(`/api/tasks/${taskId}/download`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    
    if (!response.ok) {
      const error = await response.json();
      
      if (error.retryable) {
        // 可重试的错误，显示重试按钮
        console.log('Download failed, but can retry:', error.message);
        return { success: false, retryable: true, error };
      } else {
        // 不可重试的错误，显示错误信息
        console.error('Download failed:', error.message);
        return { success: false, retryable: false, error };
      }
    }
    
    // 下载成功，保存文件
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `story_images_${taskId}.zip`;
    a.click();
    URL.revokeObjectURL(url);
    
    return { success: true };
  } catch (error) {
    console.error('Network error:', error);
    return { success: false, retryable: true, error };
  }
}
```

## 性能优化

### 1. 缓存策略

```typescript
// 为已完成的任务设置长期缓存
if (task.status === 'completed') {
  headers['Cache-Control'] = 'public, max-age=31536000'; // 1 year
} else {
  headers['Cache-Control'] = 'no-cache';
}
```

### 2. 条件请求支持

```typescript
// 支持 ETag
const etag = `"${taskId}-${task.updatedAt.getTime()}"`;
const ifNoneMatch = c.req.header('If-None-Match');

if (ifNoneMatch === etag) {
  return new Response(null, { status: 304 });
}

headers['ETag'] = etag;
```

### 3. 范围请求支持（可选）

```typescript
// 支持部分下载（Range requests）
const range = c.req.header('Range');
if (range) {
  // 实现范围请求逻辑
  // 返回 206 Partial Content
}
```

## 监控和日志

### 记录下载统计

```typescript
// 在下载成功后记录统计信息
await db.insert(downloadLogs).values({
  taskId,
  userId,
  downloadType: 'zip', // or 'single_image'
  fileSize: zipData.length,
  downloadedAt: new Date(),
});
```

### 错误监控

```typescript
// 记录下载错误
if (error instanceof DownloadError) {
  await db.insert(errorLogs).values({
    taskId,
    errorCode: error.code,
    errorMessage: error.message,
    stackTrace: error.stack,
    occurredAt: new Date(),
  });
}
```

## 测试

### 单元测试示例

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { DownloadService } from './DownloadService';

describe('DownloadService', () => {
  let service: DownloadService;
  
  beforeEach(() => {
    // 设置测试数据库
    service = new DownloadService(testDb);
  });
  
  it('should create ZIP archive for completed task', async () => {
    const zipData = await service.createZipArchive('test-task-id');
    expect(zipData).toBeInstanceOf(Uint8Array);
    expect(zipData.length).toBeGreaterThan(0);
    // 验证 ZIP 签名
    expect(zipData[0]).toBe(0x50); // 'P'
    expect(zipData[1]).toBe(0x4b); // 'K'
  });
  
  it('should throw error for non-existent task', async () => {
    await expect(
      service.createZipArchive('non-existent-id')
    ).rejects.toThrow('Task not found');
  });
});
```

## 部署注意事项

1. **内存限制**：Cloudflare Workers 有 128MB 内存限制，确保 ZIP 文件不超过此限制
2. **执行时间**：Workers 有 30 秒 CPU 时间限制，大量图片可能需要优化
3. **并发限制**：注意 Workers 的并发请求限制
4. **存储成本**：考虑使用 R2 存储预生成的 ZIP 文件以减少重复生成

## 总结

下载服务已完全集成到 Cloudflare Workers 环境中，提供：
- ✅ ZIP 文件批量下载
- ✅ 单张图片下载
- ✅ 完善的错误处理
- ✅ 可扩展的中间件支持
- ✅ 性能优化建议

按照本指南即可将下载服务集成到您的 API 路由中。
