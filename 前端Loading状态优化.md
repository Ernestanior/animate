# 前端 Loading 状态优化

## 修改时间
2026-03-31

## 问题描述
用户在创建任务后，页面没有明确的 loading 状态，导致用户以为任务失败了。

## 解决方案

### 1. 添加明确的生成中状态显示

在 `TaskDetailPage.tsx` 中添加了 `isGenerating` 判断逻辑：

```typescript
const isGenerating = taskStatus.status === 'processing' || 
  (taskStatus.status === 'pending' && 
   taskStatus.progress?.currentStep === 'story_generation' && 
   !taskStatus.story?.content);
```

当任务正在生成时，显示：
- 大型旋转加载动画
- 明确的状态文字（"正在使用 AI 生成故事内容..."）
- 进度条（如果有进度信息）
- 预计时间提示

### 2. 自动触发队列处理

修改 `taskStore.ts`，在创建任务后自动调用队列处理 API：

```typescript
createNewTask: async (data: CreateTaskRequest) => {
  const response = await createTask(data);
  
  // 自动触发队列处理
  await triggerQueueProcessing();
  
  return response.taskId;
}
```

### 3. 添加轮询机制

在 `TaskDetailPage.tsx` 中添加每 3 秒轮询任务状态：

```typescript
const pollInterval = setInterval(() => {
  fetchTaskStatus(taskId);
}, 3000);
```

这确保即使 WebSocket 连接失败，任务状态也能实时更新。

### 4. 新增 API 方法

在 `frontend/src/api/tasks.ts` 中添加：

```typescript
export const triggerQueueProcessing = async () => {
  const response = await apiClient.post('/api/queue/process');
  return response.data;
};
```

## 用户体验改进

### 之前
1. 创建任务后跳转到详情页
2. 页面显示空白或静态内容
3. 用户不知道任务是否在处理
4. 需要手动刷新页面查看进度

### 现在
1. 创建任务后自动触发处理
2. 立即显示大型 loading 动画
3. 显示明确的状态文字和进度
4. 每 3 秒自动更新状态
5. 生成完成后自动显示结果

## 显示效果

### 故事生成中
```
┌─────────────────────────────────┐
│                                 │
│         🔄 (旋转动画)           │
│                                 │
│   正在使用 AI 生成故事内容...   │
│                                 │
│   这可能需要 10-30 秒...        │
│                                 │
│   进度: ████░░░░░░ 40%          │
│                                 │
└─────────────────────────────────┘
```

### 分镜生成中
```
┌─────────────────────────────────┐
│                                 │
│         🔄 (旋转动画)           │
│                                 │
│   正在分析故事并生成分镜脚本... │
│                                 │
│   进度: ██████░░░░ 60%          │
│                                 │
└─────────────────────────────────┘
```

### 图片生成中
```
┌─────────────────────────────────┐
│                                 │
│         🔄 (旋转动画)           │
│                                 │
│   正在生成图片，请耐心等待...   │
│                                 │
│   进度: ████████░░ 80%          │
│                                 │
└─────────────────────────────────┘
```

## 技术细节

### 状态判断逻辑
```typescript
// 判断是否正在生成
const isGenerating = 
  // 状态为 processing
  taskStatus.status === 'processing' || 
  // 或者状态为 pending 但还没有内容
  (taskStatus.status === 'pending' && 
   taskStatus.progress?.currentStep === 'story_generation' && 
   !taskStatus.story?.content);
```

### 条件渲染
```typescript
{/* 生成中 - 显示 loading */}
{isGenerating && <LoadingComponent />}

{/* 已完成 - 显示编辑器 */}
{!isGenerating && storyContent && <StoryEditor />}
```

## 文件修改清单

1. `frontend/src/pages/TaskDetailPage.tsx`
   - 添加 `isGenerating` 判断
   - 添加 loading 状态 UI
   - 添加轮询机制

2. `frontend/src/store/taskStore.ts`
   - 添加自动触发队列处理
   - 导入 `triggerQueueProcessing`

3. `frontend/src/api/tasks.ts`
   - 添加 `triggerQueueProcessing` 方法

## 测试建议

1. 创建新任务，观察是否立即显示 loading
2. 等待 10-30 秒，观察状态是否自动更新
3. 检查进度条是否正常显示
4. 确认生成完成后自动显示编辑器

## 注意事项

- 轮询间隔设置为 3 秒，平衡了实时性和服务器负载
- 自动触发队列处理失败不会影响任务创建
- WebSocket 连接失败会自动降级到轮询
- Loading 状态会根据 `workflowStage` 显示不同的提示文字
