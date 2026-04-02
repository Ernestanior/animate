# 新工作流快速开始指南

## 概述

新的工作流将一键生成改为三步确认流程：
1. 输入主题 → 生成故事（可编辑）
2. 确认故事 → 生成分镜（可编辑）
3. 确认分镜 → 生成图片

## 前置准备

### 1. 运行数据库迁移

```bash
cd backend
npm run db:migrate
```

如果没有 db:migrate 命令，手动执行：

```bash
# 使用 wrangler 执行迁移
npx wrangler d1 execute DB --file=./migrations/0002_workflow_stages.sql --local
```

### 2. 查看风格参考图片

打开 `frontend/public/style-reference.jpeg` 查看风格图片，并记录：
- 画面风格特征
- 人物特征
- 色彩特点

## 启动服务

### 1. 启动后端

```bash
cd backend
npm run dev
```

后端将运行在 `http://localhost:8787`

### 2. 启动前端

```bash
cd frontend
npm run dev
```

前端将运行在 `http://localhost:5173`

## 测试新工作流

### 步骤1: 创建任务

1. 访问 `http://localhost:5173`
2. 在表单中输入主题，例如："揠苗助长"
3. 点击"生成故事"按钮
4. 系统会跳转到任务详情页

### 步骤2: 编辑和确认故事

1. 等待故事生成完成（查看 WorkflowStepper 显示当前在"生成故事"步骤）
2. 故事生成后会显示在 StoryEditor 中
3. 你可以编辑故事内容
4. 满意后点击"确认故事，生成分镜"按钮

### 步骤3: 编辑和确认分镜

1. 等待分镜生成完成（WorkflowStepper 显示"生成分镜"步骤）
2. 分镜列表会显示在 SceneEditor 中
3. 点击任意场景可以展开查看详情
4. 点击"编辑"按钮可以修改场景描述和旁白
5. 满意后点击"确认分镜，开始生成图片"按钮

### 步骤4: 查看生成的图片

1. 等待图片生成完成（WorkflowStepper 显示"生成图片"步骤）
2. 图片会逐个显示在 ImageGallery 中
3. 可以下载单张图片或打包下载所有图片

## API 测试

### 使用 curl 测试

```bash
# 1. 创建任务
curl -X POST http://localhost:8787/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"theme":"揠苗助长"}'

# 记录返回的 taskId

# 2. 获取故事
curl http://localhost:8787/api/tasks/{taskId}/story

# 3. 更新故事（可选）
curl -X PUT http://localhost:8787/api/tasks/{taskId}/story \
  -H "Content-Type: application/json" \
  -d '{"storyContent":"修改后的故事内容..."}'

# 4. 确认故事，触发分镜生成
curl -X POST http://localhost:8787/api/tasks/{taskId}/story/confirm

# 5. 获取分镜列表
curl http://localhost:8787/api/tasks/{taskId}/scenes

# 6. 更新某个分镜（可选）
curl -X PUT http://localhost:8787/api/tasks/{taskId}/scenes/1 \
  -H "Content-Type: application/json" \
  -d '{"description":"修改后的场景描述","narrationText":"修改后的旁白"}'

# 7. 确认分镜，触发图片生成
curl -X POST http://localhost:8787/api/tasks/{taskId}/scenes/confirm

# 8. 查看任务状态
curl http://localhost:8787/api/tasks/{taskId}
```

## 调试技巧

### 1. 查看后端日志

后端运行时会输出详细日志，包括：
- 任务创建
- 队列处理
- API 调用
- 错误信息

### 2. 查看浏览器控制台

前端会输出：
- API 请求和响应
- WebSocket 连接状态
- 组件状态变化

### 3. 检查数据库

```bash
cd backend
npx wrangler d1 execute DB --command="SELECT * FROM generation_tasks ORDER BY created_at DESC LIMIT 5" --local
npx wrangler d1 execute DB --command="SELECT * FROM scenes WHERE task_id='your-task-id'" --local
```

### 4. 查看 WebSocket 消息

在浏览器控制台中：
```javascript
// 查看 WebSocket 连接
console.log(wsClient);

// 手动连接
wsClient.connect('your-task-id');
```

## 常见问题

### Q: 故事生成后没有显示
A: 检查：
1. 后端队列处理器是否正常运行
2. 数据库中 story_content 字段是否有值
3. workflowStage 是否为 'story'

### Q: 确认故事后没有生成分镜
A: 检查：
1. 确认请求是否成功（查看网络请求）
2. workflowStage 是否更新为 'scenes'
3. 队列中是否有新的任务（action='generate_scenes'）

### Q: 编辑后的内容没有保存
A: 检查：
1. 更新请求是否成功
2. 数据库中的值是否已更新
3. 前端状态是否正确更新

### Q: 图片生成失败
A: 检查：
1. 图片生成 API 配置是否正确
2. 风格参考图片是否可访问
3. 提示词是否符合 API 要求

## 待完成的集成工作

### 1. 队列处理器更新

需要修改 `backend/src/queue/queue-processor.ts`：

```typescript
// 识别不同的 action
if (job.action === 'generate_scenes') {
  // 只生成分镜，不生成图片
  await this.generateScenes(job.taskId);
} else if (job.action === 'generate_images') {
  // 只生成图片
  await this.generateImages(job.taskId);
} else {
  // 默认：生成故事
  await this.generateStory(job.taskId);
}
```

### 2. 风格参考图片集成

选择一种方案并实现：
- 方案1: 上传到 R2（推荐）
- 方案2: 转换为 Base64
- 方案3: 使用环境变量配置 URL

参考 `HOW_TO_USE_STYLE_IMAGE.md` 了解详情。

### 3. 提示词优化

根据风格图片的实际内容，优化：
- `backend/src/services/scene/prompts.ts`
- `backend/src/services/story/prompts.ts`

添加风格描述，确保生成的内容符合风格要求。

## 下一步

1. ✅ 数据库迁移
2. ✅ 启动服务
3. ⏳ 测试完整工作流
4. ⏳ 更新队列处理器
5. ⏳ 集成风格参考图片
6. ⏳ 优化提示词
7. ⏳ 完整测试和调试

## 反馈和改进

如果遇到问题或有改进建议，请记录：
- 问题描述
- 复现步骤
- 期望行为
- 实际行为
- 错误日志
