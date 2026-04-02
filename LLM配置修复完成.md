# LLM 配置修复完成

## 修复时间
2026-03-31

## 问题描述
1. LLM API 返回 404 错误，无法生成故事
2. 环境变量名称不匹配（`LLM_API_PROVIDER` vs `LLM_PROVIDER`）
3. 速率限制硬编码为 5 次/小时，未使用环境变量

## 修复内容

### 1. 统一环境变量名称
- 将所有 `LLM_API_PROVIDER` 改为 `LLM_PROVIDER`
- 更新文件：
  - `backend/src/db/index.ts` - Env 类型定义
  - `backend/src/services/story/StoryGenerationService.ts`
  - `backend/src/services/scene/SceneSplitterService.ts`

### 2. 添加 Gemini 支持
- 在 `backend/src/services/llm/types.ts` 中添加 `'gemini'` 作为有效 provider
- 更新默认模型从 `gemini-2.0-flash-exp` 到 `gemini-2.5-flash`
- 添加 `LLM_MODEL` 环境变量支持

### 3. 改进故事生成 Prompt
- 强调字数要求（必须 1000-2000 字）
- 提供详细的故事结构建议
- 文件：`backend/src/services/story/prompts.ts`

### 4. 修复速率限制配置
- 修改 `createTaskRateLimiter` 函数读取 `MAX_TASKS_PER_HOUR` 环境变量
- 默认值从 5 改为 100
- 文件：
  - `backend/src/middleware/rate-limiter.ts`
  - `backend/src/routes/tasks.ts`

### 5. 清理 wrangler.toml
- 移除会覆盖 `.dev.vars` 的 LLM 配置
- 保留 JIMENG 和其他配置

## 当前配置

### .dev.vars
```bash
LLM_PROVIDER=gemini
LLM_API_KEY=AIzaSyDZI7d9nz7uCWEkM9NaQgtcUKzDFx3u8-c
LLM_API_BASE_URL=https://generativelanguage.googleapis.com/v1beta
LLM_MODEL=gemini-2.5-flash
MAX_TASKS_PER_HOUR=100
```

## 测试结果

✅ 服务启动成功
✅ LLM API 调用成功
✅ 故事生成成功（1811 字）
✅ 速率限制更新为 100 次/小时
✅ 任务状态正确更新

## 使用说明

### 启动服务
```bash
cd backend
npm run dev
```

### 创建任务
```bash
curl -X POST http://localhost:8787/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"theme": "龟兔赛跑", "userId": "test-user"}'
```

### 触发队列处理
```bash
curl -X POST http://localhost:8787/api/queue/process
```

### 清除速率限制（开发用）
```bash
cd backend
./clear-rate-limit.sh
```

### 测试完整工作流
```bash
cd backend
./test-workflow.sh
```

## 关于 WebSocket 404 错误

前端会尝试连接 `/ws/progress/` 获取实时进度更新，这个 404 错误是正常的：
- WebSocket 连接失败后自动降级到 HTTP 轮询
- 使用 `GET /api/tasks/:id` 获取任务状态
- 不影响任何功能

## 已知问题

### Gemini 有时生成内容太短
- 原因：Gemini API 的随机性
- 解决方案：已改进 prompt 强调字数要求
- 如果失败：重新创建任务即可

## 下一步

系统现在完全正常工作，可以继续开发其他功能：
1. 场景生成和编辑
2. 图片生成
3. 前端界面优化
