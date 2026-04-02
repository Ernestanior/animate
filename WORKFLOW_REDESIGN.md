# 工作流重新设计

## 需求概述
将一键生成改为分步骤确认的工作流：
1. 输入主题（如"揠苗助长"）
2. 生成故事内容（可编辑）
3. 确认故事后生成分镜（可编辑）
4. 确认分镜后生成图片
5. 使用固定风格参考图片（style-reference.jpeg）

## 数据库Schema变更

### generation_tasks 表新增字段
- `workflow_stage`: 'story' | 'scenes' | 'images' | 'completed'
- `story_confirmed`: boolean
- `scenes_confirmed`: boolean

### scenes 表新增字段
- `is_edited`: boolean (标记用户是否编辑过)

## API变更

### 新增端点
1. `POST /api/tasks` - 创建任务（仅输入主题）
2. `GET /api/tasks/:taskId/story` - 获取生成的故事
3. `PUT /api/tasks/:taskId/story` - 更新故事内容
4. `POST /api/tasks/:taskId/story/confirm` - 确认故事，触发分镜生成
5. `GET /api/tasks/:taskId/scenes` - 获取分镜列表
6. `PUT /api/tasks/:taskId/scenes/:sceneNumber` - 更新单个分镜
7. `POST /api/tasks/:taskId/scenes/confirm` - 确认分镜，触发图片生成

### 修改端点
- `GET /api/tasks/:taskId` - 返回当前workflow_stage和对应数据

## 前端UI变更

### 新增页面/组件
1. StoryEditor - 故事编辑器
2. SceneEditor - 分镜编辑器
3. WorkflowStepper - 步骤指示器

### 修改组件
- StoryInputForm - 简化为只输入主题
- TaskDetailPage - 根据workflow_stage显示不同内容

## 风格参考图片
- 位置: `frontend/public/style-reference.jpeg`
- 在图片生成时作为风格参考传递给API
