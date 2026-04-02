# 部署和测试指南

## 已完成的工作

✅ 数据库迁移已运行
✅ 队列处理器已更新支持分步骤工作流
✅ 图片生成服务已集成风格参考支持
✅ 前端组件已创建（StoryEditor, SceneEditor, WorkflowStepper）
✅ API端点已添加（故事和分镜的CRUD操作）

## 快速开始

### 1. 上传风格参考图片到 R2

```bash
cd backend

# 创建 R2 bucket（如果还没有）
npx wrangler r2 bucket create story-images

# 上传风格参考图片
./upload-style-reference.sh

# 或手动上传
npx wrangler r2 object put story-images/style-reference.jpeg --file=../frontend/public/style-reference.jpeg
```

### 2. 配置风格参考URL

#### 方案A: 使用 R2 Public Bucket（推荐）

1. 在 Cloudflare Dashboard 中配置 R2 bucket 的 public access
2. 获取公开URL，格式类似：`https://pub-xxxxx.r2.dev/style-reference.jpeg`
3. 更新 `backend/.dev.vars`：
```
STYLE_REFERENCE_URL=https://pub-xxxxx.r2.dev/style-reference.jpeg
```

#### 方案B: 使用 Custom Domain

1. 在 wrangler.toml 中配置 R2 custom domain
2. 使用自定义域名URL
3. 更新 `backend/.dev.vars`：
```
STYLE_REFERENCE_URL=https://your-domain.com/style-reference.jpeg
```

#### 方案C: 暂时跳过（测试用）

如果暂时不想配置，可以留空。图片生成仍会工作，但风格可能不一致。

### 3. 启动服务

#### 后端
```bash
cd backend
npm install  # 如果还没安装依赖
npm run dev
```

后端将运行在 `http://localhost:8787`

#### 前端
```bash
cd frontend
npm install  # 如果还没安装依赖
npm run dev
```

前端将运行在 `http://localhost:5173`

### 4. 测试新工作流

#### 步骤1: 创建任务并生成故事

1. 访问 `http://localhost:5173`
2. 输入主题："揠苗助长"
3. 点击"生成故事"
4. 等待跳转到任务详情页

#### 步骤2: 查看和编辑故事

1. 等待故事生成完成（约10-30秒）
2. 查看 WorkflowStepper，应该显示在"生成故事"步骤
3. 在 StoryEditor 中查看生成的故事
4. 可以编辑故事内容
5. 点击"确认故事，生成分镜"

#### 步骤3: 查看和编辑分镜

1. 等待分镜生成完成（约20-40秒）
2. WorkflowStepper 显示"生成分镜"步骤
3. 在 SceneEditor 中查看所有场景
4. 点击任意场景展开查看详情
5. 可以点击"编辑"修改场景描述和旁白
6. 点击"确认分镜，开始生成图片"

#### 步骤4: 查看生成的图片

1. 等待图片生成完成（约5-10分钟，取决于场景数量）
2. WorkflowStepper 显示"生成图片"步骤
3. 图片会逐个显示在 ImageGallery 中
4. 可以下载单张图片或打包下载所有图片

## API测试

### 使用 curl 测试完整流程

```bash
# 1. 创建任务
TASK_RESPONSE=$(curl -s -X POST http://localhost:8787/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"theme":"揠苗助长"}')

TASK_ID=$(echo $TASK_RESPONSE | jq -r '.taskId')
echo "Task ID: $TASK_ID"

# 2. 等待故事生成（约30秒）
sleep 30

# 3. 获取故事
curl http://localhost:8787/api/tasks/$TASK_ID/story | jq

# 4. 更新故事（可选）
curl -X PUT http://localhost:8787/api/tasks/$TASK_ID/story \
  -H "Content-Type: application/json" \
  -d '{"storyContent":"修改后的故事内容..."}'

# 5. 确认故事，触发分镜生成
curl -X POST http://localhost:8787/api/tasks/$TASK_ID/story/confirm

# 6. 等待分镜生成（约40秒）
sleep 40

# 7. 获取分镜列表
curl http://localhost:8787/api/tasks/$TASK_ID/scenes | jq

# 8. 更新某个分镜（可选）
curl -X PUT http://localhost:8787/api/tasks/$TASK_ID/scenes/1 \
  -H "Content-Type: application/json" \
  -d '{"description":"修改后的场景描述","narrationText":"修改后的旁白"}'

# 9. 确认分镜，触发图片生成
curl -X POST http://localhost:8787/api/tasks/$TASK_ID/scenes/confirm

# 10. 查看任务状态
curl http://localhost:8787/api/tasks/$TASK_ID | jq
```

## 调试技巧

### 查看后端日志

后端运行时会输出详细日志：
- 任务创建和队列添加
- 故事生成进度
- 分镜生成进度
- 图片生成进度
- 错误信息

### 查看数据库

```bash
cd backend

# 查看最近的任务
npx wrangler d1 execute DB --command="SELECT id, theme, workflow_stage, status, story_confirmed, scenes_confirmed FROM generation_tasks ORDER BY created_at DESC LIMIT 5" --local

# 查看特定任务的分镜
npx wrangler d1 execute DB --command="SELECT scene_number, description, narration_text, is_edited FROM scenes WHERE task_id='your-task-id' ORDER BY scene_number" --local

# 查看任务的故事内容
npx wrangler d1 execute DB --command="SELECT id, theme, story_content, story_word_count FROM generation_tasks WHERE id='your-task-id'" --local
```

### 查看浏览器控制台

前端会输出：
- API 请求和响应
- WebSocket 连接状态
- 组件状态变化
- 错误信息

### 检查 WebSocket 连接

在浏览器控制台：
```javascript
// 查看 WebSocket 状态
console.log(wsClient);

// 手动连接
wsClient.connect('your-task-id');

// 查看消息
wsClient.onProgress((data) => console.log('Progress:', data));
```

## 常见问题排查

### 问题1: 故事生成后没有显示

检查：
1. 后端日志是否显示故事生成成功
2. 数据库中 `story_content` 字段是否有值
3. `workflow_stage` 是否为 'story'
4. 前端是否正确获取了任务状态

解决：
```bash
# 查看任务状态
curl http://localhost:8787/api/tasks/$TASK_ID | jq '.story'
```

### 问题2: 确认故事后没有生成分镜

检查：
1. 确认请求是否成功（查看网络请求）
2. `workflow_stage` 是否更新为 'scenes'
3. 队列中是否有新的任务
4. 后端日志是否显示分镜生成开始

解决：
```bash
# 查看任务状态
curl http://localhost:8787/api/tasks/$TASK_ID | jq '.workflowStage'

# 查看队列状态
curl http://localhost:8787/api/tasks/$TASK_ID | jq
```

### 问题3: 编辑后的内容没有保存

检查：
1. 更新请求是否成功（查看网络请求）
2. 数据库中的值是否已更新
3. 前端状态是否正确更新

解决：
```bash
# 查看分镜是否标记为已编辑
npx wrangler d1 execute DB --command="SELECT scene_number, is_edited FROM scenes WHERE task_id='your-task-id'" --local
```

### 问题4: 图片生成失败

检查：
1. 图片生成 API 配置是否正确
2. 风格参考图片URL是否可访问
3. 提示词是否符合 API 要求
4. API 密钥是否有效

解决：
```bash
# 测试风格参考URL
curl -I $STYLE_REFERENCE_URL

# 查看API日志
npx wrangler d1 execute DB --command="SELECT * FROM api_logs WHERE task_id='your-task-id' ORDER BY created_at DESC" --local
```

### 问题5: WebSocket 连接失败

检查：
1. 后端是否正确启动
2. PROGRESS_BROADCASTER Durable Object 是否配置
3. 浏览器控制台是否有错误

解决：
- 重启后端服务
- 检查 wrangler.toml 配置
- 清除浏览器缓存

## 性能优化建议

### 1. 故事生成优化
- 调整 LLM 模型参数
- 优化提示词长度
- 使用缓存避免重复生成

### 2. 分镜生成优化
- 批量处理场景
- 优化场景数量（推荐15-25个）
- 使用更快的 LLM 模型

### 3. 图片生成优化
- 并发生成多张图片（需要API支持）
- 使用更小的图片尺寸（如果可接受）
- 实现图片预加载

### 4. 前端优化
- 使用虚拟滚动显示大量场景
- 实现图片懒加载
- 优化 WebSocket 重连逻辑

## 生产环境部署

### 1. 设置环境变量

```bash
cd backend

# 设置风格参考URL
npx wrangler secret put STYLE_REFERENCE_URL
# 输入: https://your-r2-domain.com/style-reference.jpeg

# 验证其他环境变量
npx wrangler secret list
```

### 2. 部署后端

```bash
cd backend
npm run deploy
```

### 3. 部署前端

```bash
cd frontend

# 更新 API 基础URL（在 .env.production 中）
echo "VITE_API_BASE_URL=https://your-workers-domain.workers.dev" > .env.production

# 构建
npm run build

# 部署到 Cloudflare Pages 或其他平台
npx wrangler pages deploy dist
```

### 4. 运行数据库迁移（生产环境）

```bash
cd backend
npx wrangler d1 execute DB --file=./migrations/0002_workflow_stages.sql --remote
```

## 监控和维护

### 1. 监控任务状态

定期检查：
- 失败任务数量
- 平均处理时间
- 队列积压情况

### 2. 日志分析

使用 Cloudflare Workers 日志：
- 查看错误率
- 分析性能瓶颈
- 追踪用户行为

### 3. 数据库维护

定期清理：
- 旧的任务记录
- 失败的图片记录
- API 日志

## 下一步改进

1. 添加用户认证和授权
2. 实现任务历史记录
3. 添加批量操作功能
4. 优化移动端体验
5. 添加更多风格选项
6. 实现图片编辑功能
7. 添加导出为视频功能

## 支持

如有问题，请查看：
1. 本文档的常见问题部分
2. 后端和前端日志
3. 数据库中的实际数据
4. API 响应内容

祝使用愉快！🎉
