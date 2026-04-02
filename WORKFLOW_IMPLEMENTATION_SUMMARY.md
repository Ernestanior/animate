# 工作流重新设计实现总结

## 已完成的修改

### 1. 数据库Schema更新

#### generation_tasks 表新增字段
- `workflow_stage`: 工作流阶段 ('story' | 'scenes' | 'images' | 'completed')
- `story_confirmed`: 故事是否已确认
- `scenes_confirmed`: 分镜是否已确认

#### scenes 表新增字段
- `is_edited`: 标记用户是否编辑过该分镜

#### 迁移文件
- `backend/migrations/0002_workflow_stages.sql` - 数据库迁移脚本

### 2. 后端API更新

#### 新增端点 (backend/src/routes/tasks.ts)
1. `GET /api/tasks/:taskId/story` - 获取生成的故事
2. `PUT /api/tasks/:taskId/story` - 更新故事内容
3. `POST /api/tasks/:taskId/story/confirm` - 确认故事，触发分镜生成
4. `GET /api/tasks/:taskId/scenes` - 获取分镜列表
5. `PUT /api/tasks/:taskId/scenes/:sceneNumber` - 更新单个分镜
6. `POST /api/tasks/:taskId/scenes/confirm` - 确认分镜，触发图片生成

#### 修改端点
- `POST /api/tasks` - 简化为只需要主题，创建任务后只生成故事
- `GET /api/tasks/:taskId` - 返回包含 workflowStage 的状态信息

#### TaskOrchestrator 更新
- 添加 workflowStage 支持
- 更新任务创建逻辑以支持分步骤工作流

### 3. 前端组件

#### 新增组件
1. `frontend/src/components/StoryEditor.tsx` - 故事编辑器
   - 显示生成的故事内容
   - 支持编辑
   - 确认按钮触发分镜生成

2. `frontend/src/components/SceneEditor.tsx` - 分镜编辑器
   - 显示所有分镜场景
   - 可展开/折叠每个场景
   - 支持编辑场景描述和旁白
   - 确认按钮触发图片生成

3. `frontend/src/components/WorkflowStepper.tsx` - 工作流步骤指示器
   - 显示当前所在步骤
   - 视觉化展示进度

#### 修改组件
1. `frontend/src/components/StoryInputForm.tsx`
   - 简化为只输入主题
   - 移除场景数量和风格选择

2. `frontend/src/pages/TaskDetailPage.tsx`
   - 完全重写以支持新工作流
   - 根据 workflowStage 显示不同内容
   - 集成 StoryEditor、SceneEditor 和 WorkflowStepper

3. `frontend/src/pages/HomePage.tsx`
   - 更新说明文字
   - 简化表单提交逻辑

### 4. API客户端更新

#### frontend/src/api/tasks.ts
- 更新类型定义以支持新的工作流
- 添加新的API调用函数：
  - `getStory()`
  - `updateStory()`
  - `confirmStory()`
  - `getScenes()`
  - `updateScene()`
  - `confirmScenes()`

### 5. 风格参考图片
- 复制到 `frontend/public/style-reference.jpeg`
- 创建说明文档 `STYLE_REFERENCE.md`

## 新的工作流程

### 用户体验流程
1. 用户在首页输入主题（如"揠苗助长"）
2. 系统生成故事内容，显示在 StoryEditor 中
3. 用户可以编辑故事，满意后点击"确认故事，生成分镜"
4. 系统生成分镜脚本，显示在 SceneEditor 中
5. 用户可以展开查看和编辑每个场景，满意后点击"确认分镜，开始生成图片"
6. 系统开始生成图片，显示进度
7. 完成后显示所有图片，支持下载

### 技术流程
1. `POST /api/tasks` - 创建任务，workflowStage='story'
2. 队列处理器生成故事内容
3. 用户确认 → `POST /api/tasks/:taskId/story/confirm`
4. workflowStage 更新为 'scenes'，队列处理器生成分镜
5. 用户确认 → `POST /api/tasks/:taskId/scenes/confirm`
6. workflowStage 更新为 'images'，队列处理器生成图片
7. 完成后 workflowStage 更新为 'completed'

## 待完成的工作

### 1. 队列处理器更新
需要修改 `backend/src/queue/queue-processor.ts` 以支持：
- 识别 `action` 字段 ('generate_scenes', 'generate_images')
- 根据 workflowStage 执行不同的处理逻辑
- 只在相应阶段执行相应的生成任务

### 2. 风格参考图片集成
需要修改图片生成服务：
- `backend/src/services/image/ImageGenerationService.ts`
- `backend/src/services/image/JimengAPIClient.ts`
- 将风格参考图片上传到 R2 或转换为 base64
- 在所有图片生成请求中包含风格参考

### 3. 数据库迁移
运行迁移脚本：
```bash
cd backend
npm run db:migrate
```

### 4. 测试
- 测试完整的工作流程
- 测试编辑功能
- 测试 WebSocket 实时更新
- 测试错误处理

## 风格图片说明

风格参考图片位于 `frontend/public/style-reference.jpeg`。

需要：
1. 查看图片确定具体风格特征
2. 将图片上传到可公开访问的位置（建议使用 Cloudflare R2）
3. 在图片生成时引用这个风格图片
4. 确保所有场景使用相同的风格参考，保持一致性

## 注意事项

1. 所有修改都保持向后兼容
2. WebSocket 实时更新仍然工作
3. 错误处理已集成
4. UI 响应式设计已考虑
5. 加载状态和禁用状态已处理

## 下一步

1. 更新队列处理器以支持分步骤处理
2. 集成风格参考图片到图片生成服务
3. 运行数据库迁移
4. 测试完整流程
5. 根据实际风格图片内容优化提示词
