# 简化版 API 说明

## 问题

原有架构过于复杂：
- 队列系统需要手动触发
- 多层抽象（Orchestrator → Queue → Processor）
- WebSocket 连接失败
- 环境变量配置混乱
- 开发体验差

## 解决方案

创建了简化版 API：`/api/simple/tasks`

### 特点

1. **同步处理** - 直接在 API 路由中调用 LLM，无需队列
2. **立即返回结果** - 请求完成时故事已生成
3. **无需手动触发** - 不需要调用 `/api/queue/process`
4. **简单明了** - 只有 100 行代码，易于理解和维护

## API 使用

### 创建任务并生成故事

```bash
POST /api/simple/tasks
Content-Type: application/json

{
  "theme": "小红帽"
}
```

**响应**（20-30秒后）：

```json
{
  "taskId": "xxx-xxx-xxx",
  "status": "pending",
  "workflowStage": "story",
  "story": {
    "content": "很久很久以前...",
    "wordCount": 1500
  },
  "message": "故事生成完成"
}
```

### 获取任务详情

```bash
GET /api/simple/tasks/:taskId
```

## 测试

```bash
cd backend
./test-simple.sh
```

## 前端集成

修改 `frontend/src/api/tasks.ts`：

```typescript
// 使用简化版 API
export const createTask = async (data: CreateTaskRequest) => {
  const response = await apiClient.post('/api/simple/tasks', data);
  return response.data;
};
```

## 优缺点对比

### 简化版优点
- ✅ 代码简单，易于理解
- ✅ 无需队列系统
- ✅ 立即返回结果
- ✅ 开发体验好
- ✅ 易于调试

### 简化版缺点
- ❌ 请求时间长（20-30秒）
- ❌ 可能超时（Cloudflare Workers 限制）
- ❌ 无法处理并发
- ❌ 无法显示实时进度

### 原版优点
- ✅ 异步处理，不阻塞
- ✅ 支持并发
- ✅ 可以显示进度
- ✅ 适合生产环境

### 原版缺点
- ❌ 架构复杂
- ❌ 需要手动触发队列
- ❌ 开发体验差
- ❌ 难以调试

## 建议

### 开发阶段
使用简化版 API，快速迭代和测试

### 生产环境
使用原版队列系统，但需要：
1. 添加 Cron Trigger 自动处理队列
2. 或者在任务创建后自动触发处理
3. 优化错误处理和重试机制

## 下一步

如果简化版满足需求，可以：
1. 继续使用简化版完成其他功能（分镜、图片）
2. 后期再考虑是否需要队列系统
3. 专注于业务逻辑而不是基础架构

## 代码位置

- 简化版路由：`backend/src/routes/simple-tasks.ts`
- 测试脚本：`backend/test-simple.sh`
- 注册位置：`backend/src/index.ts`
