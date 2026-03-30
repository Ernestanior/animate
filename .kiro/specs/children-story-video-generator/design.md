# 技术设计文档 - 儿童启蒙故事长视频生成系统

## Overview

儿童启蒙故事长视频生成系统是一个基于Web的自动化内容生成平台，通过集成大语言模型（LLM）和即梦AI图片生成服务，实现从故事主题到图片序列的端到端自动化生成流程。

### 系统目标

- 为用户提供简单易用的故事主题输入界面
- 自动生成适合3-8岁儿童的启蒙故事文案（1000-2000字）
- 将故事智能拆解为15-30个分镜场景
- 生成风格一致、角色一致的卡通图片序列
- 支持图片预览和批量下载，便于后续视频制作

### 核心技术挑战

1. **角色一致性保持**：在多张图片生成过程中保持主角外观特征的一致性
2. **风格统一性**：确保所有图片具有统一的视觉风格和色调
3. **异步任务处理**：处理长时间运行的生成任务，提供实时进度反馈
4. **错误恢复机制**：在API调用失败时实现智能重试和部分恢复
5. **性能优化**：支持多用户并发访问和任务队列管理

## Architecture

### 系统架构图

```
┌─────────────────────────────────────────────────────────────┐
│                         前端层 (Frontend)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ 主题输入界面  │  │ 进度追踪界面  │  │ 图片展示界面  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│           React + TypeScript + Tailwind CSS                 │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ REST API / WebSocket
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      API网关层 (API Gateway)                 │
│              Express.js / FastAPI                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  路由管理     │  │  认证授权     │  │  限流控制     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      业务逻辑层 (Business Logic)             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              任务编排服务 (Task Orchestrator)         │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ 故事生成服务  │  │ 分镜拆解服务  │  │ 图片生成服务  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      任务队列层 (Task Queue)                 │
│              Bull + Redis                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  任务调度     │  │  优先级管理   │  │  失败重试     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      外部服务层 (External Services)          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   LLM API    │  │  即梦AI API   │  │  对象存储     │      │
│  │ (OpenAI/通义) │  │  (Jimeng)    │  │  (OSS/S3)    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      数据持久层 (Data Persistence)           │
│  ┌──────────────┐  ┌──────────────┐                        │
│  │  PostgreSQL  │  │     Redis    │                        │
│  │  (主数据库)   │  │  (缓存/队列)  │                        │
│  └──────────────┘  └──────────────┘                        │
└─────────────────────────────────────────────────────────────┘
```

### 架构设计原则

1. **分层架构**：清晰的职责分离，便于维护和扩展
2. **异步处理**：使用任务队列处理长时间运行的生成任务
3. **服务解耦**：各业务模块独立，通过接口通信
4. **可扩展性**：支持水平扩展以应对高并发场景
5. **容错设计**：实现重试机制和优雅降级

### 技术栈选型

#### 前端技术栈
- **框架**：React 18+ with TypeScript
- **UI库**：Tailwind CSS + Headless UI
- **状态管理**：Zustand（轻量级状态管理）
- **HTTP客户端**：Axios
- **实时通信**：Socket.IO Client（用于进度推送）
- **文件处理**：JSZip（用于批量下载）

#### 后端技术栈
- **运行时**：Node.js 18+ with TypeScript
- **Web框架**：Express.js
- **任务队列**：Bull（基于Redis的任务队列）
- **实时通信**：Socket.IO
- **HTTP客户端**：Axios
- **文件处理**：Archiver（ZIP打包）

#### 数据库和缓存
- **关系数据库**：PostgreSQL 14+
- **ORM**：Prisma
- **缓存/队列**：Redis 7+
- **对象存储**：阿里云OSS / AWS S3

#### 外部服务
- **LLM服务**：OpenAI GPT-4 / 阿里通义千问 / 百度文心一言
- **图片生成**：即梦AI API
- **CDN**：阿里云CDN / Cloudflare

## Components and Interfaces

### 前端组件架构

#### 1. StoryInputForm 组件
**职责**：接收用户输入的故事主题

```typescript
interface StoryInputFormProps {
  onSubmit: (theme: string, options: GenerationOptions) => void;
  isLoading: boolean;
}

interface GenerationOptions {
  sceneCount?: number;  // 15-30，默认20
  style?: string;       // 默认"温馨卡通风格"
}
```

#### 2. GenerationProgress 组件
**职责**：实时显示生成进度

```typescript
interface GenerationProgressProps {
  taskId: string;
  status: TaskStatus;
  progress: ProgressInfo;
}

interface ProgressInfo {
  currentStep: 'story_generation' | 'scene_splitting' | 'image_generation';
  currentImage?: number;
  totalImages?: number;
  percentage: number;
  message: string;
}
```

#### 3. ImageGallery 组件
**职责**：展示生成的图片序列

```typescript
interface ImageGalleryProps {
  scenes: SceneWithImage[];
  onImageClick: (scene: SceneWithImage) => void;
  onDownload: (type: 'single' | 'all', sceneNumber?: number) => void;
}

interface SceneWithImage {
  sceneNumber: number;
  description: string;
  narrationText: string;
  imageUrl: string;
  status: 'pending' | 'generating' | 'completed' | 'failed';
}
```

#### 4. TaskHistory 组件
**职责**：显示历史生成记录

```typescript
interface TaskHistoryProps {
  tasks: TaskSummary[];
  onTaskClick: (taskId: string) => void;
}

interface TaskSummary {
  taskId: string;
  theme: string;
  createdAt: Date;
  status: TaskStatus;
  imageCount: number;
}
```

### 后端服务接口

#### 1. StoryGenerationService
**职责**：调用LLM API生成故事文案

```typescript
interface StoryGenerationService {
  generateStory(theme: string): Promise<StoryContent>;
}

interface StoryContent {
  content: string;        // 1000-2000字的故事文案
  wordCount: number;
  generatedAt: Date;
}
```

**实现要点**：
- 使用结构化的prompt模板确保输出质量
- 实现超时控制（30秒）
- 支持多个LLM提供商的切换
- 内容安全过滤

#### 2. SceneSplitterService
**职责**：将故事文案拆解为分镜脚本

```typescript
interface SceneSplitterService {
  splitIntoScenes(
    storyContent: string,
    targetSceneCount: number
  ): Promise<SceneScript>;
}

interface SceneScript {
  characterDescription: string;  // 主角外观描述
  styleDescription: string;      // 画面风格描述
  scenes: Scene[];
}

interface Scene {
  sceneNumber: number;
  description: string;           // 场景详细描述
  characterAction: string;       // 角色动作
  focus: string;                 // 画面重点
  narrationText: string;         // 2-4句旁白文案
}
```

**实现要点**：
- 使用JSON模式确保结构化输出
- 验证场景数量在15-30之间
- 确保每个场景的旁白文案长度适中

#### 3. ImageGenerationService
**职责**：调用即梦AI生成图片

```typescript
interface ImageGenerationService {
  generateImage(
    scene: Scene,
    context: GenerationContext
  ): Promise<GeneratedImage>;
  
  generateImageSequence(
    sceneScript: SceneScript,
    onProgress: (progress: number) => void
  ): Promise<GeneratedImage[]>;
}

interface GenerationContext {
  characterDescription: string;
  styleDescription: string;
  referenceImageUrl?: string;    // 第一张图片作为参考
  referenceStrength?: number;    // 0.5-0.7
}

interface GeneratedImage {
  sceneNumber: number;
  imageUrl: string;
  jimengTaskId: string;
  generatedAt: Date;
}
```

**实现要点**：
- 第一张图片使用纯文本生成
- 后续图片使用第一张作为参考图
- 实现失败重试机制（最多3次）
- 参考强度设置为0.5-0.7
- 负面提示词包含"角色外观不一致、模糊、低质量、变形"

#### 4. TaskOrchestrator
**职责**：编排整个生成流程

```typescript
interface TaskOrchestrator {
  createTask(request: TaskRequest): Promise<TaskResponse>;
  getTaskStatus(taskId: string): Promise<TaskStatusResponse>;
  retryFailedScenes(taskId: string, sceneNumbers: number[]): Promise<void>;
}

interface TaskRequest {
  userId: string;
  theme: string;
  sceneCount?: number;
  style?: string;
}

interface TaskResponse {
  taskId: string;
  status: TaskStatus;
  message: string;
}

interface TaskStatusResponse {
  taskId: string;
  status: TaskStatus;
  progress: ProgressInfo;
  story?: StoryContent;
  sceneScript?: SceneScript;
  images?: GeneratedImage[];
  error?: ErrorInfo;
}

type TaskStatus = 
  | 'pending' 
  | 'story_generation' 
  | 'scene_splitting' 
  | 'image_generation' 
  | 'completed' 
  | 'failed' 
  | 'timeout';
```

**实现要点**：
- 使用Bull队列异步处理任务
- 实时更新任务状态到数据库
- 通过WebSocket推送进度更新
- 实现任务超时控制（20分钟）

#### 5. DownloadService
**职责**：处理图片下载

```typescript
interface DownloadService {
  createZipArchive(taskId: string): Promise<Buffer>;
  getSingleImage(taskId: string, sceneNumber: number): Promise<Buffer>;
}
```

**实现要点**：
- ZIP文件包含所有图片和旁白文案文本文件
- 图片按场景编号命名（如：scene_01.png）
- 旁白文案以结构化格式输出

### API接口定义

#### 1. 创建生成任务
```
POST /api/tasks
Content-Type: application/json

Request:
{
  "theme": "拔苗助长的成语故事",
  "sceneCount": 20,
  "style": "温馨卡通风格"
}

Response (201 Created):
{
  "taskId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "pending",
  "message": "任务已创建，正在处理中"
}
```

#### 2. 查询任务状态
```
GET /api/tasks/:taskId

Response (200 OK):
{
  "taskId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "image_generation",
  "progress": {
    "currentStep": "image_generation",
    "currentImage": 8,
    "totalImages": 20,
    "percentage": 40,
    "message": "正在生成第8张图片..."
  },
  "story": {
    "content": "很久很久以前...",
    "wordCount": 1523
  },
  "sceneScript": {
    "characterDescription": "一个穿着蓝色衣服的小农夫...",
    "styleDescription": "温馨卡通风格，色彩明亮柔和",
    "scenes": [...]
  },
  "images": [
    {
      "sceneNumber": 1,
      "imageUrl": "https://cdn.example.com/images/...",
      "generatedAt": "2024-01-15T10:30:00Z"
    }
  ]
}
```

#### 3. 下载图片包
```
GET /api/tasks/:taskId/download

Response (200 OK):
Content-Type: application/zip
Content-Disposition: attachment; filename="story_images.zip"

[ZIP文件流]
```

#### 4. 重试失败场景
```
POST /api/tasks/:taskId/retry
Content-Type: application/json

Request:
{
  "sceneNumbers": [5, 12]
}

Response (200 OK):
{
  "message": "重试任务已创建",
  "retryingScenes": [5, 12]
}
```

#### 5. 获取历史记录
```
GET /api/tasks/history?limit=20&offset=0

Response (200 OK):
{
  "tasks": [
    {
      "taskId": "...",
      "theme": "拔苗助长的成语故事",
      "status": "completed",
      "createdAt": "2024-01-15T10:00:00Z",
      "imageCount": 20
    }
  ],
  "total": 45,
  "limit": 20,
  "offset": 0
}
```

### WebSocket事件

#### 客户端订阅任务进度
```typescript
// 客户端连接
socket.emit('subscribe', { taskId: '550e8400-...' });

// 服务端推送进度更新
socket.on('progress', (data: ProgressUpdate) => {
  // data: { taskId, progress, status }
});

// 服务端推送任务完成
socket.on('task_completed', (data: TaskCompletedEvent) => {
  // data: { taskId, images }
});

// 服务端推送错误
socket.on('task_error', (data: TaskErrorEvent) => {
  // data: { taskId, error }
});
```

## Data Models

### 数据库Schema设计

#### 1. Users表
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  daily_quota INTEGER DEFAULT 5,
  total_tasks_created INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
```

#### 2. GenerationTasks表
```sql
CREATE TABLE generation_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  theme VARCHAR(200) NOT NULL,
  scene_count INTEGER NOT NULL DEFAULT 20,
  style VARCHAR(100) DEFAULT '温馨卡通风格',
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  progress_percentage INTEGER DEFAULT 0,
  current_step VARCHAR(50),
  story_content TEXT,
  story_word_count INTEGER,
  character_description TEXT,
  style_description TEXT,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP,
  
  CONSTRAINT chk_scene_count CHECK (scene_count BETWEEN 15 AND 30),
  CONSTRAINT chk_progress CHECK (progress_percentage BETWEEN 0 AND 100)
);

CREATE INDEX idx_tasks_user_id ON generation_tasks(user_id);
CREATE INDEX idx_tasks_status ON generation_tasks(status);
CREATE INDEX idx_tasks_created_at ON generation_tasks(created_at DESC);
```

#### 3. Scenes表
```sql
CREATE TABLE scenes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES generation_tasks(id) ON DELETE CASCADE,
  scene_number INTEGER NOT NULL,
  description TEXT NOT NULL,
  character_action TEXT,
  focus TEXT,
  narration_text TEXT NOT NULL,
  image_url TEXT,
  jimeng_task_id VARCHAR(255),
  generation_status VARCHAR(50) DEFAULT 'pending',
  retry_count INTEGER DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE(task_id, scene_number),
  CONSTRAINT chk_scene_number CHECK (scene_number > 0)
);

CREATE INDEX idx_scenes_task_id ON scenes(task_id);
CREATE INDEX idx_scenes_status ON scenes(generation_status);
```

#### 4. ApiLogs表（用于监控和调试）
```sql
CREATE TABLE api_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID REFERENCES generation_tasks(id) ON DELETE SET NULL,
  service_name VARCHAR(50) NOT NULL,  -- 'llm', 'jimeng'
  request_payload JSONB,
  response_payload JSONB,
  status_code INTEGER,
  error_message TEXT,
  duration_ms INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_api_logs_task_id ON api_logs(task_id);
CREATE INDEX idx_api_logs_service ON api_logs(service_name);
CREATE INDEX idx_api_logs_created_at ON api_logs(created_at DESC);
```

### Prisma Schema定义

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id                String            @id @default(uuid())
  username          String            @unique @db.VarChar(50)
  email             String            @unique @db.VarChar(255)
  passwordHash      String            @map("password_hash") @db.VarChar(255)
  dailyQuota        Int               @default(5) @map("daily_quota")
  totalTasksCreated Int               @default(0) @map("total_tasks_created")
  createdAt         DateTime          @default(now()) @map("created_at")
  updatedAt         DateTime          @updatedAt @map("updated_at")
  
  tasks             GenerationTask[]
  
  @@map("users")
}

model GenerationTask {
  id                   String    @id @default(uuid())
  userId               String    @map("user_id")
  theme                String    @db.VarChar(200)
  sceneCount           Int       @default(20) @map("scene_count")
  style                String    @default("温馨卡通风格") @db.VarChar(100)
  status               String    @default("pending") @db.VarChar(50)
  progressPercentage   Int       @default(0) @map("progress_percentage")
  currentStep          String?   @map("current_step") @db.VarChar(50)
  storyContent         String?   @map("story_content") @db.Text
  storyWordCount       Int?      @map("story_word_count")
  characterDescription String?   @map("character_description") @db.Text
  styleDescription     String?   @map("style_description") @db.Text
  errorMessage         String?   @map("error_message") @db.Text
  createdAt            DateTime  @default(now()) @map("created_at")
  updatedAt            DateTime  @updatedAt @map("updated_at")
  completedAt          DateTime? @map("completed_at")
  
  user                 User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  scenes               Scene[]
  apiLogs              ApiLog[]
  
  @@index([userId])
  @@index([status])
  @@index([createdAt(sort: Desc)])
  @@map("generation_tasks")
}

model Scene {
  id               String    @id @default(uuid())
  taskId           String    @map("task_id")
  sceneNumber      Int       @map("scene_number")
  description      String    @db.Text
  characterAction  String?   @map("character_action") @db.Text
  focus            String?   @db.Text
  narrationText    String    @map("narration_text") @db.Text
  imageUrl         String?   @map("image_url") @db.Text
  jimengTaskId     String?   @map("jimeng_task_id") @db.VarChar(255)
  generationStatus String    @default("pending") @map("generation_status") @db.VarChar(50)
  retryCount       Int       @default(0) @map("retry_count")
  errorMessage     String?   @map("error_message") @db.Text
  createdAt        DateTime  @default(now()) @map("created_at")
  updatedAt        DateTime  @updatedAt @map("updated_at")
  
  task             GenerationTask @relation(fields: [taskId], references: [id], onDelete: Cascade)
  
  @@unique([taskId, sceneNumber])
  @@index([taskId])
  @@index([generationStatus])
  @@map("scenes")
}

model ApiLog {
  id              String    @id @default(uuid())
  taskId          String?   @map("task_id")
  serviceName     String    @map("service_name") @db.VarChar(50)
  requestPayload  Json?     @map("request_payload")
  responsePayload Json?     @map("response_payload")
  statusCode      Int?      @map("status_code")
  errorMessage    String?   @map("error_message") @db.Text
  durationMs      Int?      @map("duration_ms")
  createdAt       DateTime  @default(now()) @map("created_at")
  
  task            GenerationTask? @relation(fields: [taskId], references: [id], onDelete: SetNull)
  
  @@index([taskId])
  @@index([serviceName])
  @@index([createdAt(sort: Desc)])
  @@map("api_logs")
}
```

### Redis数据结构

#### 1. 任务队列
```
Queue: story-generation-queue
- Job数据结构：
{
  taskId: string,
  userId: string,
  theme: string,
  sceneCount: number,
  style: string
}
```

#### 2. 任务状态缓存
```
Key: task:status:{taskId}
Value: JSON字符串
TTL: 1小时

{
  status: string,
  progress: number,
  currentStep: string,
  updatedAt: timestamp
}
```

#### 3. 用户限流
```
Key: rate-limit:user:{userId}:daily
Value: 任务创建次数
TTL: 24小时（每日重置）
```

#### 4. 图片URL缓存
```
Key: task:images:{taskId}
Value: JSON数组
TTL: 7天

[
  {
    sceneNumber: number,
    imageUrl: string,
    generatedAt: timestamp
  }
]
```


### 核心算法和流程

#### 任务编排流程

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant Queue
    participant Orchestrator
    participant LLM
    participant Jimeng
    participant DB

    User->>Frontend: 输入故事主题
    Frontend->>API: POST /api/tasks
    API->>DB: 创建任务记录
    API->>Queue: 添加任务到队列
    API-->>Frontend: 返回taskId
    Frontend->>Frontend: 订阅WebSocket进度
    
    Queue->>Orchestrator: 处理任务
    
    Orchestrator->>DB: 更新状态: story_generation
    Orchestrator->>LLM: 生成故事文案
    LLM-->>Orchestrator: 返回故事内容
    Orchestrator->>DB: 保存故事内容
    
    Orchestrator->>DB: 更新状态: scene_splitting
    Orchestrator->>LLM: 拆解分镜脚本
    LLM-->>Orchestrator: 返回分镜脚本
    Orchestrator->>DB: 保存分镜脚本
    
    Orchestrator->>DB: 更新状态: image_generation
    
    loop 每个场景
        Orchestrator->>Jimeng: 生成图片
        Jimeng-->>Orchestrator: 返回图片URL
        Orchestrator->>DB: 保存图片URL
        Orchestrator->>Frontend: WebSocket推送进度
    end
    
    Orchestrator->>DB: 更新状态: completed
    Orchestrator->>Frontend: WebSocket推送完成事件
    Frontend->>User: 显示图片序列
```

#### 图片生成一致性算法

```typescript
async function generateConsistentImageSequence(
  sceneScript: SceneScript,
  onProgress: (progress: number) => void
): Promise<GeneratedImage[]> {
  const images: GeneratedImage[] = [];
  let referenceImageUrl: string | undefined;
  
  for (let i = 0; i < sceneScript.scenes.length; i++) {
    const scene = sceneScript.scenes[i];
    
    // 构建提示词
    const prompt = buildPrompt(
      sceneScript.characterDescription,
      sceneScript.styleDescription,
      scene
    );
    
    // 构建负面提示词
    const negativePrompt = [
      "模糊", "低质量", "变形", "扭曲",
      "角色外观不一致", "风格不统一",
      "暴力", "恐怖", "不适宜儿童"
    ].join(", ");
    
    // 生成图片
    const imageParams: JimengImageParams = {
      prompt,
      negativePrompt,
      width: 1024,
      height: 768,
      style: "cartoon",
      ...(referenceImageUrl && {
        referenceImage: referenceImageUrl,
        referenceStrength: 0.6  // 0.5-0.7之间
      })
    };
    
    try {
      const image = await generateImageWithRetry(scene.sceneNumber, imageParams);
      images.push(image);
      
      // 第一张图片作为后续参考
      if (i === 0) {
        referenceImageUrl = image.imageUrl;
      }
      
      // 更新进度
      const progress = ((i + 1) / sceneScript.scenes.length) * 100;
      onProgress(progress);
      
    } catch (error) {
      // 记录失败但继续生成其他图片
      images.push({
        sceneNumber: scene.sceneNumber,
        imageUrl: '',
        status: 'failed',
        error: error.message
      });
    }
  }
  
  return images;
}

function buildPrompt(
  character: string,
  style: string,
  scene: Scene
): string {
  return [
    character,
    style,
    scene.description,
    scene.characterAction,
    `画面重点：${scene.focus}`
  ].filter(Boolean).join(", ");
}

async function generateImageWithRetry(
  sceneNumber: number,
  params: JimengImageParams,
  maxRetries: number = 3
): Promise<GeneratedImage> {
  let lastError: Error;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await jimengAPI.generate(params);
      return {
        sceneNumber,
        imageUrl: result.url,
        jimengTaskId: result.taskId,
        generatedAt: new Date()
      };
    } catch (error) {
      lastError = error;
      
      // 指数退避
      if (attempt < maxRetries) {
        await sleep(Math.pow(2, attempt) * 1000);
      }
    }
  }
  
  throw new Error(
    `场景${sceneNumber}生成失败，已重试${maxRetries}次: ${lastError.message}`
  );
}
```

#### 故事文案生成Prompt模板

```typescript
const STORY_GENERATION_PROMPT = `
你是一位专业的儿童故事作家。请根据以下主题创作一个适合3-8岁儿童的启蒙故事。

主题：{theme}

要求：
1. 故事长度：1000-2000字
2. 语言简单易懂，使用短句和常见词汇
3. 情节完整，包含起因、经过、高潮、结局
4. 包含明确的教育意义或道德寓意
5. 描述生动，富有画面感，便于后续拆解为分镜头
6. 适合3-8岁儿童理解和接受
7. 内容积极向上，不包含暴力、恐怖等不适宜内容

请直接输出故事文案，不需要额外说明。
`;

const SCENE_SPLITTING_PROMPT = `
你是一位专业的分镜师。请将以下儿童故事拆解为{sceneCount}个分镜场景。

故事内容：
{storyContent}

要求：
1. 场景数量：{sceneCount}个（15-30之间）
2. 每个场景需要包含：
   - 场景编号
   - 详细的场景描述（包含环境、人物、动作）
   - 角色动作和表情
   - 画面重点
   - 2-4句旁白文案（用于后续配音）
3. 首先定义主角的详细外观特征（用于保持角色一致性）
4. 定义整体画面风格（如：温馨卡通风格，色彩明亮柔和）
5. 场景描述要具体、生动，便于AI图片生成
6. 旁白文案要与画面内容紧密对应

请严格按照以下JSON格式输出：
{
  "characterDescription": "主角的详细外观描述",
  "styleDescription": "画面风格描述",
  "scenes": [
    {
      "sceneNumber": 1,
      "description": "场景详细描述",
      "characterAction": "角色动作和表情",
      "focus": "画面重点",
      "narrationText": "旁白文案（2-4句）"
    }
  ]
}
`;
```

#### 即梦AI集成实现

```typescript
interface JimengAPIClient {
  generateImage(params: JimengImageParams): Promise<JimengResponse>;
  checkTaskStatus(taskId: string): Promise<JimengTaskStatus>;
}

interface JimengImageParams {
  prompt: string;
  negativePrompt: string;
  width: number;
  height: number;
  style: string;
  referenceImage?: string;
  referenceStrength?: number;  // 0.0-1.0
  seed?: number;
}

interface JimengResponse {
  taskId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  imageUrl?: string;
  error?: string;
}

class JimengService implements JimengAPIClient {
  private apiKey: string;
  private baseUrl: string;
  
  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.baseUrl = 'https://api.jimeng.ai/v1';  // 示例URL
  }
  
  async generateImage(params: JimengImageParams): Promise<JimengResponse> {
    const response = await axios.post(
      `${this.baseUrl}/generate`,
      {
        prompt: params.prompt,
        negative_prompt: params.negativePrompt,
        width: params.width,
        height: params.height,
        style: params.style,
        reference_image: params.referenceImage,
        reference_strength: params.referenceStrength,
        seed: params.seed
      },
      {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 60000  // 60秒超时
      }
    );
    
    return response.data;
  }
  
  async checkTaskStatus(taskId: string): Promise<JimengTaskStatus> {
    const response = await axios.get(
      `${this.baseUrl}/tasks/${taskId}`,
      {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        }
      }
    );
    
    return response.data;
  }
  
  // 轮询等待图片生成完成
  async waitForCompletion(
    taskId: string,
    maxWaitTime: number = 120000  // 2分钟
  ): Promise<string> {
    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWaitTime) {
      const status = await this.checkTaskStatus(taskId);
      
      if (status.status === 'completed' && status.imageUrl) {
        return status.imageUrl;
      }
      
      if (status.status === 'failed') {
        throw new Error(`图片生成失败: ${status.error}`);
      }
      
      // 等待5秒后重试
      await sleep(5000);
    }
    
    throw new Error('图片生成超时');
  }
}
```

#### 任务队列处理器

```typescript
import Bull from 'bull';

interface StoryGenerationJob {
  taskId: string;
  userId: string;
  theme: string;
  sceneCount: number;
  style: string;
}

class TaskQueueProcessor {
  private queue: Bull.Queue<StoryGenerationJob>;
  
  constructor(redisConfig: Bull.QueueOptions) {
    this.queue = new Bull('story-generation', redisConfig);
    this.setupProcessor();
  }
  
  setupProcessor() {
    this.queue.process(10, async (job) => {  // 最多10个并发任务
      const { taskId, userId, theme, sceneCount, style } = job.data;
      
      try {
        // 步骤1：生成故事文案
        await this.updateTaskStatus(taskId, 'story_generation', 10);
        const storyContent = await storyGenerationService.generateStory(theme);
        await this.saveStoryContent(taskId, storyContent);
        
        // 步骤2：拆解分镜脚本
        await this.updateTaskStatus(taskId, 'scene_splitting', 30);
        const sceneScript = await sceneSplitterService.splitIntoScenes(
          storyContent.content,
          sceneCount
        );
        await this.saveSceneScript(taskId, sceneScript);
        
        // 步骤3：生成图片序列
        await this.updateTaskStatus(taskId, 'image_generation', 40);
        const images = await imageGenerationService.generateImageSequence(
          sceneScript,
          (imageProgress) => {
            // 40% + 60% * imageProgress
            const totalProgress = 40 + Math.floor(60 * imageProgress / 100);
            this.updateTaskStatus(taskId, 'image_generation', totalProgress);
          }
        );
        
        // 步骤4：完成
        await this.updateTaskStatus(taskId, 'completed', 100);
        await this.markTaskCompleted(taskId);
        
        // 推送完成事件
        this.notifyTaskCompleted(taskId, images);
        
      } catch (error) {
        await this.handleTaskError(taskId, error);
        throw error;
      }
    });
  }
  
  async addTask(request: TaskRequest): Promise<string> {
    const taskId = uuidv4();
    
    // 检查用户限流
    const dailyCount = await this.getUserDailyTaskCount(request.userId);
    if (dailyCount >= 5) {
      throw new Error('已达到每日生成次数限制（5次）');
    }
    
    // 添加到队列
    await this.queue.add({
      taskId,
      userId: request.userId,
      theme: request.theme,
      sceneCount: request.sceneCount || 20,
      style: request.style || '温馨卡通风格'
    }, {
      attempts: 1,  // 整体任务不重试，内部步骤单独重试
      timeout: 1200000  // 20分钟超时
    });
    
    return taskId;
  }
}
```

#### 下载服务实现

```typescript
import archiver from 'archiver';
import { Readable } from 'stream';

class DownloadService {
  async createZipArchive(taskId: string): Promise<Buffer> {
    // 获取任务数据
    const task = await prisma.generationTask.findUnique({
      where: { id: taskId },
      include: { scenes: { orderBy: { sceneNumber: 'asc' } } }
    });
    
    if (!task) {
      throw new Error('任务不存在');
    }
    
    // 创建ZIP归档
    const archive = archiver('zip', { zlib: { level: 9 } });
    const chunks: Buffer[] = [];
    
    archive.on('data', (chunk) => chunks.push(chunk));
    
    // 添加图片文件
    for (const scene of task.scenes) {
      if (scene.imageUrl) {
        const imageBuffer = await this.downloadImage(scene.imageUrl);
        const filename = `scene_${String(scene.sceneNumber).padStart(2, '0')}.png`;
        archive.append(imageBuffer, { name: filename });
      }
    }
    
    // 添加旁白文案文件
    const narrationText = this.generateNarrationFile(task.scenes);
    archive.append(narrationText, { name: 'narration.txt' });
    
    // 添加场景描述文件
    const sceneDescriptions = this.generateSceneDescriptionFile(task.scenes);
    archive.append(sceneDescriptions, { name: 'scenes.json' });
    
    // 完成归档
    await archive.finalize();
    
    return Buffer.concat(chunks);
  }
  
  private generateNarrationFile(scenes: Scene[]): string {
    let content = '# 旁白文案\n\n';
    content += '适用于剪映配音\n\n';
    content += '---\n\n';
    
    for (const scene of scenes) {
      content += `## 场景 ${scene.sceneNumber}\n\n`;
      content += `${scene.narrationText}\n\n`;
      content += '---\n\n';
    }
    
    return content;
  }
  
  private generateSceneDescriptionFile(scenes: Scene[]): string {
    const data = scenes.map(scene => ({
      sceneNumber: scene.sceneNumber,
      description: scene.description,
      characterAction: scene.characterAction,
      focus: scene.focus,
      narrationText: scene.narrationText,
      imageUrl: scene.imageUrl
    }));
    
    return JSON.stringify(data, null, 2);
  }
  
  private async downloadImage(url: string): Promise<Buffer> {
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 30000
    });
    return Buffer.from(response.data);
  }
}
```

### 错误处理策略

#### 错误分类

1. **用户输入错误**：主题为空、长度超限
2. **LLM API错误**：超时、限流、内容过滤
3. **即梦AI错误**：生成失败、URL无效、限流
4. **系统错误**：数据库连接失败、队列故障

#### 错误处理实现

```typescript
class ErrorHandler {
  static handle(error: Error, context: ErrorContext): ErrorResponse {
    // 用户输入错误
    if (error instanceof ValidationError) {
      return {
        code: 'VALIDATION_ERROR',
        message: error.message,
        statusCode: 400,
        retryable: false
      };
    }
    
    // LLM API错误
    if (error instanceof LLMAPIError) {
      if (error.code === 'TIMEOUT') {
        return {
          code: 'LLM_TIMEOUT',
          message: 'LLM服务响应超时，请重试',
          statusCode: 504,
          retryable: true
        };
      }
      
      if (error.code === 'RATE_LIMIT') {
        return {
          code: 'LLM_RATE_LIMIT',
          message: 'LLM服务请求过于频繁，请稍后重试',
          statusCode: 429,
          retryable: true
        };
      }
    }
    
    // 即梦AI错误
    if (error instanceof JimengAPIError) {
      return {
        code: 'IMAGE_GENERATION_ERROR',
        message: `图片生成失败: ${error.message}`,
        statusCode: 502,
        retryable: true,
        maxRetries: 3
      };
    }
    
    // 系统错误
    return {
      code: 'INTERNAL_ERROR',
      message: '系统内部错误，请联系管理员',
      statusCode: 500,
      retryable: false
    };
  }
}
```

### 性能优化策略

#### 1. 数据库查询优化
- 使用索引加速常见查询
- 实现连接池管理
- 使用Redis缓存热点数据

#### 2. 图片加载优化
- 生成缩略图（200x150）用于网格展示
- 使用CDN加速图片访问
- 实现懒加载和虚拟滚动

#### 3. 并发控制
- 使用Bull队列限制并发任务数（10个）
- 实现用户级别的限流（每小时5次）
- 队列优先级管理（付费用户优先）

#### 4. 缓存策略
```typescript
// 缓存层次
const CACHE_STRATEGY = {
  // L1: 内存缓存（热点数据）
  memory: {
    taskStatus: { ttl: 60 },      // 1分钟
    userQuota: { ttl: 300 }       // 5分钟
  },
  
  // L2: Redis缓存
  redis: {
    taskStatus: { ttl: 3600 },    // 1小时
    images: { ttl: 604800 },      // 7天
    storyContent: { ttl: 2592000 } // 30天
  }
};
```

### 监控和日志

#### 关键指标监控

```typescript
interface SystemMetrics {
  // 任务指标
  tasksCreated: number;
  tasksCompleted: number;
  tasksFailed: number;
  averageCompletionTime: number;
  
  // API调用指标
  llmApiCalls: number;
  llmApiErrors: number;
  llmApiLatency: number;
  jimengApiCalls: number;
  jimengApiErrors: number;
  jimengApiLatency: number;
  
  // 系统指标
  queueLength: number;
  activeWorkers: number;
  memoryUsage: number;
  cpuUsage: number;
}
```

#### 日志记录

```typescript
// 结构化日志
logger.info('Task created', {
  taskId,
  userId,
  theme,
  sceneCount
});

logger.error('Image generation failed', {
  taskId,
  sceneNumber,
  error: error.message,
  retryCount,
  jimengTaskId
});

// API调用日志（存入数据库）
await prisma.apiLog.create({
  data: {
    taskId,
    serviceName: 'jimeng',
    requestPayload: params,
    responsePayload: response,
    statusCode: response.status,
    durationMs: duration
  }
});
```


## Correctness Properties

*属性是一个特征或行为，应该在系统的所有有效执行中保持为真——本质上是关于系统应该做什么的形式化陈述。属性作为人类可读规范和机器可验证正确性保证之间的桥梁。*

### 属性反思

在分析了所有验收标准后，我识别出以下可以合并或消除的冗余属性：

1. **任务ID唯一性**（需求6.1和10.1）：这两个要求相同，合并为一个属性
2. **数据持久化**（需求10.2和13.1-13.3）：这些都是关于数据存储和检索的round-trip属性，可以合并
3. **参考图使用**（需求4.4和11.3）：重复要求，合并为一个属性
4. **API请求参数完整性**（需求4.2、4.3、11.2）：可以合并为一个综合属性，验证所有必需参数
5. **负面提示词内容**（需求4.7、5.2、15.3）：可以合并为一个属性，验证负面提示词包含所有必需关键词
6. **重试机制**（需求4.8和9.2）：重复要求，合并为一个属性

### 属性列表

#### 输入验证属性

### Property 1: 空主题拒绝

*对于任何*空值输入（空字符串、null、undefined、纯空格），系统应该拒绝主题输入并返回验证错误

**Validates: Requirements 1.2**

### Property 2: 主题长度限制

*对于任何*超过200字符的主题输入，系统应该拒绝输入并返回长度限制错误

**Validates: Requirements 1.4**

### Property 3: 中文字符支持

*对于任何*包含中文字符的有效主题输入，系统应该正确处理并创建任务

**Validates: Requirements 1.5**

#### 故事生成属性

### Property 4: 故事生成完整性

*对于任何*有效的故事主题，故事生成服务应该返回非空的故事内容

**Validates: Requirements 2.1**

### Property 5: 故事长度约束

*对于任何*生成的故事内容，其字数应该在1000到2000之间

**Validates: Requirements 2.2**

### Property 6: 故事支持分镜拆解

*对于任何*生成的故事内容，应该能够成功拆解为15到30个场景

**Validates: Requirements 2.6**

#### 分镜脚本属性

### Property 7: 分镜脚本生成完整性

*对于任何*有效的故事内容，分镜拆解服务应该返回结构化的场景脚本

**Validates: Requirements 3.1**

### Property 8: 场景数量约束

*对于任何*生成的场景脚本，其场景数量应该在15到30之间

**Validates: Requirements 3.2**

### Property 9: 场景脚本结构完整性

*对于任何*生成的场景脚本，应该包含characterDescription、styleDescription和scenes数组字段

**Validates: Requirements 3.3, 3.4**

### Property 10: 场景字段完整性

*对于任何*场景脚本中的每个场景，应该包含sceneNumber、description、characterAction、focus和narrationText字段

**Validates: Requirements 3.5**

### Property 11: 旁白句子数量

*对于任何*场景的旁白文案，其句子数量应该在2到4句之间（基于句号、问号、感叹号分割）

**Validates: Requirements 3.6**

### Property 12: JSON格式round-trip

*对于任何*生成的场景脚本，序列化为JSON后再反序列化应该得到等价的数据结构

**Validates: Requirements 3.8**


#### 图片生成属性

### Property 13: 图片生成完整性

*对于任何*有效的场景脚本，图片生成服务应该为每个场景生成图片（成功或标记为失败）

**Validates: Requirements 4.1**

### Property 14: 图片生成请求参数完整性

*对于任何*场景的图片生成请求，应该包含prompt（含角色描述和风格描述）、negativePrompt、width、height和style参数

**Validates: Requirements 4.2, 4.3, 11.2**

### Property 15: 参考图使用规则

*对于任何*场景序列，第一张图片请求不应包含referenceImage参数，第二张及后续图片请求应该包含referenceImage参数

**Validates: Requirements 4.4, 11.3**

### Property 16: 参考强度范围

*对于任何*使用参考图的图片生成请求，referenceStrength参数应该在0.5到0.7之间

**Validates: Requirements 4.5**

### Property 17: 卡通风格设置

*对于任何*图片生成请求，style参数应该设置为"cartoon"或等价的卡通风格值

**Validates: Requirements 4.6**

### Property 18: 负面提示词完整性

*对于任何*图片生成请求，negativePrompt应该包含"角色外观不一致"、"模糊"、"低质量"、"变形"、"暴力"、"恐怖"和"不适宜儿童"等关键词

**Validates: Requirements 4.7, 5.2, 15.3**

### Property 19: 失败重试机制

*对于任何*图片生成失败的场景，系统应该自动重试最多3次

**Validates: Requirements 4.8, 9.2**

### Property 20: 风格描述一致性

*对于任何*场景序列的所有图片生成请求，应该使用相同的styleDescription

**Validates: Requirements 5.1**

### Property 21: 图片尺寸一致性

*对于任何*场景序列的所有图片生成请求，应该使用相同的width和height参数

**Validates: Requirements 5.3**

### Property 22: 图片尺寸规格

*对于任何*图片生成请求，width应该为1024，height应该为768

**Validates: Requirements 5.4**

### Property 23: 部分失败容错

*对于任何*场景序列，即使某个场景的图片生成失败，系统应该继续生成其他场景的图片

**Validates: Requirements 9.3**

#### 任务管理属性

### Property 24: 任务ID唯一性

*对于任何*创建的生成任务，系统应该返回唯一的任务标识符，且不同任务的ID不应重复

**Validates: Requirements 6.1, 10.1**

### Property 25: 任务状态查询可用性

*对于任何*处于处理状态的任务，状态查询接口应该返回当前状态信息

**Validates: Requirements 6.2**

### Property 26: 进度信息完整性

*对于任何*任务状态查询响应，应该包含currentStep、percentage等进度信息

**Validates: Requirements 6.3, 6.4, 6.5**

### Property 27: 任务状态转换正确性

*对于任何*完成的任务，其状态应该更新为"completed"；对于任何失败的任务，其状态应该更新为"failed"并记录错误信息

**Validates: Requirements 6.6, 6.7**

### Property 28: 数据持久化round-trip

*对于任何*创建的任务，存储到数据库后再检索应该得到相同的theme、storyContent、sceneScript和imageUrls

**Validates: Requirements 10.2, 13.1, 13.2, 13.3**

### Property 29: 历史记录查询限制

*对于任何*历史记录查询请求，返回的任务数量应该不超过指定的limit（默认20）

**Validates: Requirements 10.4**

### Property 30: 历史记录数据完整性

*对于任何*历史记录中的任务，应该包含createdAt、theme和status字段

**Validates: Requirements 10.5**


#### 下载功能属性

### Property 31: ZIP文件有效性

*对于任何*完成的任务，批量下载应该返回有效的ZIP文件格式

**Validates: Requirements 8.2**

### Property 32: ZIP文件命名规则

*对于任何*ZIP文件中的图片，文件名应该按照"scene_XX.png"格式命名，其中XX是两位数的场景编号

**Validates: Requirements 8.3**

### Property 33: ZIP文件内容完整性

*对于任何*ZIP文件，应该包含所有场景的图片文件和一个包含旁白文案的文本文件

**Validates: Requirements 8.4, 8.5**

### Property 34: 单张图片下载可用性

*对于任何*完成的场景，单张图片下载接口应该返回该场景的图片数据

**Validates: Requirements 8.6**

#### 错误处理属性

### Property 35: LLM API超时控制

*对于任何*LLM API调用，如果响应时间超过30秒，系统应该终止请求并返回超时错误

**Validates: Requirements 9.1**

### Property 36: 部分失败标记

*对于任何*部分失败的任务，失败的场景应该被标记为"failed"状态，并记录错误信息

**Validates: Requirements 9.4**

### Property 37: 错误日志记录

*对于任何*发生的错误，系统应该在api_logs表中记录错误信息

**Validates: Requirements 9.5**

### Property 38: 进度保存和恢复

*对于任何*中断的任务，系统应该保存已完成的步骤和数据，允许后续恢复

**Validates: Requirements 9.6**

#### API集成属性

### Property 39: API认证

*对于任何*即梦AI请求，应该在请求头中包含有效的API密钥

**Validates: Requirements 11.1**

### Property 40: 图片URL验证

*对于任何*即梦AI返回的图片URL，系统应该验证URL可访问（返回200状态码）

**Validates: Requirements 11.5**

### Property 41: API错误解析

*对于任何*即梦API返回的错误响应，系统应该解析错误码和错误信息并记录到日志

**Validates: Requirements 11.6**

### Property 42: API速率限制遵守

*对于任何*连续的即梦API请求，请求间隔应该满足API的速率限制要求

**Validates: Requirements 11.7**

#### 并发和性能属性

### Property 43: 任务队列使用

*对于任何*创建的任务，应该被添加到任务队列中进行异步处理

**Validates: Requirements 12.1**

### Property 44: 并发任务支持

*对于任何*时刻，系统应该能够同时处理至少10个任务

**Validates: Requirements 12.2**

### Property 45: 任务超时控制

*对于任何*运行超过20分钟的任务，系统应该标记为超时并释放资源

**Validates: Requirements 12.5**

### Property 46: 用户限流

*对于任何*用户，在一小时内创建的任务数量不应超过5个

**Validates: Requirements 12.6**

#### 数据关联属性

### Property 47: 用户任务关联

*对于任何*用户创建的任务，应该正确关联到该用户，且可以通过用户ID查询到所有任务

**Validates: Requirements 13.5**

### Property 48: 图片URL更新

*对于任何*生成完成的场景，数据库中的imageUrl字段应该被更新为实际的图片URL

**Validates: Requirements 13.6**

### Property 49: 时间戳记录

*对于任何*任务，应该记录createdAt时间戳；对于完成的任务，应该记录completedAt时间戳

**Validates: Requirements 13.4**

#### 展示和排序属性

### Property 50: 图片数据关联

*对于任何*返回的图片，应该包含对应的sceneNumber、description和narrationText

**Validates: Requirements 7.3**

### Property 51: 图片排序正确性

*对于任何*返回的图片列表，应该按照sceneNumber升序排列

**Validates: Requirements 7.5**

### Property 52: 图片状态信息

*对于任何*返回的图片，应该包含generationStatus字段（pending/generating/completed/failed）

**Validates: Requirements 7.6**

#### 内容安全属性

### Property 53: 儿童适宜性提示词

*对于任何*故事生成请求，prompt应该包含"适合3-8岁儿童"和"教育意义"等关键词

**Validates: Requirements 15.1, 15.2**

### Property 54: 默认风格设置

*对于任何*未指定风格的任务，应该使用"温馨卡通风格"作为默认styleDescription

**Validates: Requirements 15.4**

### Property 55: 内容安全过滤

*对于任何*生成的故事内容，应该通过内容安全检查，不包含不适宜儿童的词汇（如暴力、恐怖相关词汇）

**Validates: Requirements 15.5**

#### 优化功能属性

### Property 56: 缩略图生成

*对于任何*生成的图片，系统应该生成对应的缩略图（200x150像素）用于快速加载

**Validates: Requirements 14.5**


## Error Handling

### 错误分类体系

系统采用分层错误处理策略，将错误分为以下类别：

#### 1. 客户端错误（4xx）

**ValidationError (400 Bad Request)**
- 触发条件：用户输入不符合验证规则
- 示例：主题为空、主题超过200字符
- 处理策略：立即返回错误，提示用户修正输入
- 可重试：否

**AuthenticationError (401 Unauthorized)**
- 触发条件：API密钥无效或过期
- 处理策略：返回认证失败错误
- 可重试：否

**RateLimitError (429 Too Many Requests)**
- 触发条件：用户超过每小时5次的创建限制
- 处理策略：返回限流错误，提示用户等待
- 可重试：是（等待后）

#### 2. 服务端错误（5xx）

**LLMServiceError (502 Bad Gateway)**
- 触发条件：LLM API调用失败
- 子类型：
  - LLMTimeoutError：API响应超过30秒
  - LLMRateLimitError：LLM服务限流
  - LLMContentFilterError：内容被安全过滤拦截
- 处理策略：记录错误日志，返回友好错误信息
- 可重试：是（除ContentFilterError外）

**ImageGenerationError (502 Bad Gateway)**
- 触发条件：即梦AI调用失败
- 处理策略：自动重试最多3次，失败后标记场景为失败状态
- 可重试：是

**DatabaseError (500 Internal Server Error)**
- 触发条件：数据库连接失败、查询超时
- 处理策略：记录错误日志，返回通用错误信息
- 可重试：是

**QueueError (503 Service Unavailable)**
- 触发条件：任务队列已满或Redis连接失败
- 处理策略：返回"系统繁忙"提示
- 可重试：是

**TaskTimeoutError (504 Gateway Timeout)**
- 触发条件：任务执行超过20分钟
- 处理策略：标记任务为超时，释放资源
- 可重试：是

### 错误处理实现

```typescript
// 统一错误处理中间件
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  const errorResponse = ErrorHandler.handle(error, {
    requestId: req.id,
    userId: req.user?.id,
    path: req.path
  });
  
  // 记录错误日志
  logger.error('Request error', {
    ...errorResponse,
    stack: error.stack
  });
  
  // 返回错误响应
  res.status(errorResponse.statusCode).json({
    error: {
      code: errorResponse.code,
      message: errorResponse.message,
      retryable: errorResponse.retryable,
      requestId: req.id
    }
  });
});
```

### 重试策略

#### 指数退避算法

```typescript
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // 不可重试的错误直接抛出
      if (!isRetryableError(error)) {
        throw error;
      }
      
      // 最后一次尝试失败后不再等待
      if (attempt < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, attempt);
        const jitter = Math.random() * 1000;  // 添加随机抖动
        await sleep(delay + jitter);
      }
    }
  }
  
  throw new MaxRetriesExceededError(
    `操作失败，已重试${maxRetries}次`,
    lastError
  );
}
```

### 部分失败处理

对于图片生成任务，系统采用"尽力而为"策略：

```typescript
async function generateImagesWithPartialFailure(
  scenes: Scene[]
): Promise<ImageGenerationResult> {
  const results: GeneratedImage[] = [];
  const failures: FailedScene[] = [];
  
  for (const scene of scenes) {
    try {
      const image = await generateImageWithRetry(scene);
      results.push(image);
    } catch (error) {
      // 记录失败但继续处理其他场景
      failures.push({
        sceneNumber: scene.sceneNumber,
        error: error.message
      });
      
      // 标记场景为失败
      await markSceneAsFailed(scene.sceneNumber, error);
    }
  }
  
  return {
    successful: results,
    failed: failures,
    totalCount: scenes.length,
    successRate: results.length / scenes.length
  };
}
```

### 错误恢复机制

#### 任务断点续传

```typescript
async function resumeTask(taskId: string): Promise<void> {
  const task = await getTaskWithProgress(taskId);
  
  // 根据当前步骤恢复执行
  switch (task.currentStep) {
    case 'story_generation':
      // 重新生成故事
      await generateStory(task);
      break;
      
    case 'scene_splitting':
      // 重新拆解分镜
      await splitScenes(task);
      break;
      
    case 'image_generation':
      // 只生成失败的场景
      const failedScenes = await getFailedScenes(taskId);
      await retryFailedScenes(taskId, failedScenes);
      break;
  }
}
```

### 错误监控和告警

```typescript
// 错误率监控
class ErrorMonitor {
  private errorCounts = new Map<string, number>();
  
  recordError(errorType: string) {
    const count = this.errorCounts.get(errorType) || 0;
    this.errorCounts.set(errorType, count + 1);
    
    // 错误率超过阈值时告警
    if (count > ERROR_THRESHOLD) {
      this.sendAlert(errorType, count);
    }
  }
  
  private sendAlert(errorType: string, count: number) {
    logger.alert('High error rate detected', {
      errorType,
      count,
      threshold: ERROR_THRESHOLD
    });
    
    // 发送告警通知（邮件、钉钉、Slack等）
    notificationService.send({
      level: 'critical',
      message: `${errorType}错误率过高: ${count}次`
    });
  }
}
```


## Testing Strategy

### 测试方法论

本系统采用双重测试策略，结合单元测试和基于属性的测试（Property-Based Testing, PBT），以确保全面的代码覆盖和正确性验证。

#### 单元测试 vs 属性测试

**单元测试**适用于：
- 特定的示例场景和边界条件
- 错误处理的具体情况
- 集成点的行为验证
- UI组件的渲染和交互

**属性测试**适用于：
- 通用规则和不变量验证
- 大量随机输入的覆盖
- 数据转换的正确性
- API契约的遵守

两者互补：单元测试捕获具体的bug，属性测试验证通用的正确性。

### 属性测试配置

#### 测试框架选择

**后端（TypeScript/Node.js）**：
- 框架：fast-check
- 测试运行器：Jest
- 最小迭代次数：100次

**前端（TypeScript/React）**：
- 框架：fast-check
- 测试运行器：Jest + React Testing Library
- 最小迭代次数：100次

#### 属性测试标签格式

每个属性测试必须使用注释标签引用设计文档中的属性：

```typescript
// Feature: children-story-video-generator, Property 1: 空主题拒绝
test('should reject empty theme inputs', () => {
  fc.assert(
    fc.property(
      fc.oneof(fc.constant(''), fc.constant(null), fc.constant(undefined)),
      (emptyTheme) => {
        const result = validateTheme(emptyTheme);
        expect(result.isValid).toBe(false);
        expect(result.error).toContain('主题不能为空');
      }
    ),
    { numRuns: 100 }
  );
});
```

### 测试用例设计

#### 1. 输入验证测试

**单元测试示例**：
```typescript
describe('Theme Validation', () => {
  test('should accept valid Chinese theme', () => {
    const result = validateTheme('拔苗助长的成语故事');
    expect(result.isValid).toBe(true);
  });
  
  test('should reject theme exceeding 200 characters', () => {
    const longTheme = 'a'.repeat(201);
    const result = validateTheme(longTheme);
    expect(result.isValid).toBe(false);
  });
});
```

**属性测试示例**：
```typescript
// Feature: children-story-video-generator, Property 2: 主题长度限制
test('should reject any theme exceeding 200 characters', () => {
  fc.assert(
    fc.property(
      fc.string({ minLength: 201, maxLength: 500 }),
      (longTheme) => {
        const result = validateTheme(longTheme);
        expect(result.isValid).toBe(false);
        expect(result.error).toContain('长度限制');
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: children-story-video-generator, Property 3: 中文字符支持
test('should accept any valid Chinese theme', () => {
  fc.assert(
    fc.property(
      fc.string({ minLength: 1, maxLength: 200 }).filter(s => /[\u4e00-\u9fa5]/.test(s)),
      (chineseTheme) => {
        const result = validateTheme(chineseTheme);
        expect(result.isValid).toBe(true);
      }
    ),
    { numRuns: 100 }
  );
});
```

#### 2. 故事生成测试

**单元测试示例**：
```typescript
describe('Story Generation', () => {
  test('should generate story for specific theme', async () => {
    const theme = '拔苗助长';
    const story = await storyGenerationService.generateStory(theme);
    
    expect(story.content).toBeTruthy();
    expect(story.wordCount).toBeGreaterThanOrEqual(1000);
    expect(story.wordCount).toBeLessThanOrEqual(2000);
  });
  
  test('should handle LLM API timeout', async () => {
    jest.spyOn(llmClient, 'generate').mockImplementation(() => 
      new Promise((resolve) => setTimeout(resolve, 35000))
    );
    
    await expect(
      storyGenerationService.generateStory('测试主题')
    ).rejects.toThrow('超时');
  });
});
```

**属性测试示例**：
```typescript
// Feature: children-story-video-generator, Property 5: 故事长度约束
test('should generate story within word count range for any theme', () => {
  fc.assert(
    fc.asyncProperty(
      fc.string({ minLength: 5, maxLength: 50 }),
      async (theme) => {
        const story = await storyGenerationService.generateStory(theme);
        expect(story.wordCount).toBeGreaterThanOrEqual(1000);
        expect(story.wordCount).toBeLessThanOrEqual(2000);
      }
    ),
    { numRuns: 100 }
  );
});
```

#### 3. 分镜脚本测试

**属性测试示例**：
```typescript
// Feature: children-story-video-generator, Property 8: 场景数量约束
test('should generate scene count within range for any story', () => {
  fc.assert(
    fc.asyncProperty(
      fc.string({ minLength: 1000, maxLength: 2000 }),
      fc.integer({ min: 15, max: 30 }),
      async (storyContent, targetCount) => {
        const script = await sceneSplitterService.splitIntoScenes(
          storyContent,
          targetCount
        );
        expect(script.scenes.length).toBeGreaterThanOrEqual(15);
        expect(script.scenes.length).toBeLessThanOrEqual(30);
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: children-story-video-generator, Property 10: 场景字段完整性
test('should include all required fields in every scene', () => {
  fc.assert(
    fc.asyncProperty(
      fc.string({ minLength: 1000, maxLength: 2000 }),
      async (storyContent) => {
        const script = await sceneSplitterService.splitIntoScenes(storyContent, 20);
        
        script.scenes.forEach(scene => {
          expect(scene).toHaveProperty('sceneNumber');
          expect(scene).toHaveProperty('description');
          expect(scene).toHaveProperty('characterAction');
          expect(scene).toHaveProperty('focus');
          expect(scene).toHaveProperty('narrationText');
        });
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: children-story-video-generator, Property 12: JSON格式round-trip
test('should preserve scene script through JSON serialization', () => {
  fc.assert(
    fc.property(
      sceneScriptArbitrary(),  // 自定义生成器
      (originalScript) => {
        const json = JSON.stringify(originalScript);
        const parsed = JSON.parse(json);
        expect(parsed).toEqual(originalScript);
      }
    ),
    { numRuns: 100 }
  );
});
```


#### 4. 图片生成测试

**单元测试示例**：
```typescript
describe('Image Generation', () => {
  test('should use reference image for second and subsequent images', async () => {
    const mockSceneScript = createMockSceneScript(5);
    const requestSpy = jest.spyOn(jimengClient, 'generateImage');
    
    await imageGenerationService.generateImageSequence(mockSceneScript);
    
    // 第一张图片不应有参考图
    expect(requestSpy).toHaveBeenNthCalledWith(1, 
      expect.not.objectContaining({ referenceImage: expect.anything() })
    );
    
    // 第二张及后续应有参考图
    expect(requestSpy).toHaveBeenNthCalledWith(2,
      expect.objectContaining({ referenceImage: expect.any(String) })
    );
  });
  
  test('should retry failed image generation up to 3 times', async () => {
    const mockScene = createMockScene(1);
    const generateSpy = jest.spyOn(jimengClient, 'generateImage')
      .mockRejectedValueOnce(new Error('API Error'))
      .mockRejectedValueOnce(new Error('API Error'))
      .mockResolvedValueOnce({ imageUrl: 'https://example.com/image.png' });
    
    await imageGenerationService.generateImage(mockScene, {});
    
    expect(generateSpy).toHaveBeenCalledTimes(3);
  });
});
```

**属性测试示例**：
```typescript
// Feature: children-story-video-generator, Property 14: 图片生成请求参数完整性
test('should include all required parameters in image generation request', () => {
  fc.assert(
    fc.asyncProperty(
      sceneArbitrary(),
      generationContextArbitrary(),
      async (scene, context) => {
        const requestSpy = jest.spyOn(jimengClient, 'generateImage');
        
        await imageGenerationService.generateImage(scene, context);
        
        const request = requestSpy.mock.calls[0][0];
        expect(request).toHaveProperty('prompt');
        expect(request.prompt).toContain(context.characterDescription);
        expect(request.prompt).toContain(context.styleDescription);
        expect(request).toHaveProperty('negativePrompt');
        expect(request).toHaveProperty('width');
        expect(request).toHaveProperty('height');
        expect(request).toHaveProperty('style');
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: children-story-video-generator, Property 18: 负面提示词完整性
test('should include all required keywords in negative prompt', () => {
  fc.assert(
    fc.asyncProperty(
      sceneArbitrary(),
      async (scene) => {
        const requestSpy = jest.spyOn(jimengClient, 'generateImage');
        
        await imageGenerationService.generateImage(scene, {});
        
        const negativePrompt = requestSpy.mock.calls[0][0].negativePrompt;
        expect(negativePrompt).toContain('角色外观不一致');
        expect(negativePrompt).toContain('模糊');
        expect(negativePrompt).toContain('低质量');
        expect(negativePrompt).toContain('变形');
        expect(negativePrompt).toContain('暴力');
        expect(negativePrompt).toContain('恐怖');
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: children-story-video-generator, Property 20: 风格描述一致性
test('should use same style description for all images in sequence', () => {
  fc.assert(
    fc.asyncProperty(
      sceneScriptArbitrary(),
      async (sceneScript) => {
        const requestSpy = jest.spyOn(jimengClient, 'generateImage');
        
        await imageGenerationService.generateImageSequence(sceneScript);
        
        const styleDescriptions = requestSpy.mock.calls.map(
          call => call[0].prompt.match(/风格：(.+?),/)?.[1]
        );
        
        const uniqueStyles = new Set(styleDescriptions);
        expect(uniqueStyles.size).toBe(1);
      }
    ),
    { numRuns: 100 }
  );
});
```

#### 5. 任务管理测试

**属性测试示例**：
```typescript
// Feature: children-story-video-generator, Property 24: 任务ID唯一性
test('should generate unique task IDs for all tasks', () => {
  fc.assert(
    fc.asyncProperty(
      fc.array(taskRequestArbitrary(), { minLength: 10, maxLength: 100 }),
      async (requests) => {
        const taskIds = await Promise.all(
          requests.map(req => taskOrchestrator.createTask(req))
        );
        
        const uniqueIds = new Set(taskIds.map(t => t.taskId));
        expect(uniqueIds.size).toBe(taskIds.length);
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: children-story-video-generator, Property 28: 数据持久化round-trip
test('should preserve task data through database round-trip', () => {
  fc.assert(
    fc.asyncProperty(
      taskDataArbitrary(),
      async (taskData) => {
        // 存储
        const taskId = await saveTask(taskData);
        
        // 检索
        const retrieved = await getTask(taskId);
        
        // 验证
        expect(retrieved.theme).toBe(taskData.theme);
        expect(retrieved.storyContent).toBe(taskData.storyContent);
        expect(retrieved.sceneScript).toEqual(taskData.sceneScript);
        expect(retrieved.imageUrls).toEqual(taskData.imageUrls);
      }
    ),
    { numRuns: 100 }
  );
});
```

#### 6. 下载功能测试

**单元测试示例**：
```typescript
describe('Download Service', () => {
  test('should create valid ZIP file with all images', async () => {
    const taskId = 'test-task-id';
    const zipBuffer = await downloadService.createZipArchive(taskId);
    
    // 验证ZIP格式
    const zip = await JSZip.loadAsync(zipBuffer);
    const files = Object.keys(zip.files);
    
    expect(files).toContain('narration.txt');
    expect(files).toContain('scenes.json');
    expect(files.filter(f => f.endsWith('.png')).length).toBeGreaterThan(0);
  });
});
```

**属性测试示例**：
```typescript
// Feature: children-story-video-generator, Property 32: ZIP文件命名规则
test('should name image files according to scene number format', () => {
  fc.assert(
    fc.asyncProperty(
      fc.array(sceneWithImageArbitrary(), { minLength: 15, maxLength: 30 }),
      async (scenes) => {
        const taskId = await createTaskWithScenes(scenes);
        const zipBuffer = await downloadService.createZipArchive(taskId);
        
        const zip = await JSZip.loadAsync(zipBuffer);
        const imageFiles = Object.keys(zip.files).filter(f => f.endsWith('.png'));
        
        imageFiles.forEach(filename => {
          expect(filename).toMatch(/^scene_\d{2}\.png$/);
        });
      }
    ),
    { numRuns: 100 }
  );
});
```

### 自定义生成器（Arbitraries）

```typescript
// 场景生成器
function sceneArbitrary(): fc.Arbitrary<Scene> {
  return fc.record({
    sceneNumber: fc.integer({ min: 1, max: 30 }),
    description: fc.string({ minLength: 20, maxLength: 200 }),
    characterAction: fc.string({ minLength: 10, maxLength: 100 }),
    focus: fc.string({ minLength: 10, maxLength: 50 }),
    narrationText: fc.array(fc.string({ minLength: 10, maxLength: 50 }), {
      minLength: 2,
      maxLength: 4
    }).map(sentences => sentences.join('。') + '。')
  });
}

// 场景脚本生成器
function sceneScriptArbitrary(): fc.Arbitrary<SceneScript> {
  return fc.record({
    characterDescription: fc.string({ minLength: 20, maxLength: 100 }),
    styleDescription: fc.string({ minLength: 10, maxLength: 50 }),
    scenes: fc.array(sceneArbitrary(), { minLength: 15, maxLength: 30 })
  });
}

// 任务请求生成器
function taskRequestArbitrary(): fc.Arbitrary<TaskRequest> {
  return fc.record({
    userId: fc.uuid(),
    theme: fc.string({ minLength: 5, maxLength: 200 }),
    sceneCount: fc.integer({ min: 15, max: 30 }),
    style: fc.constantFrom('温馨卡通风格', '水彩风格', '扁平插画风格')
  });
}
```

### 集成测试

```typescript
describe('End-to-End Task Flow', () => {
  test('should complete full task flow from theme to images', async () => {
    // 创建任务
    const response = await request(app)
      .post('/api/tasks')
      .send({ theme: '拔苗助长的成语故事', sceneCount: 20 });
    
    expect(response.status).toBe(201);
    const { taskId } = response.body;
    
    // 等待任务完成（使用轮询或WebSocket）
    await waitForTaskCompletion(taskId, 300000);  // 5分钟超时
    
    // 验证任务状态
    const statusResponse = await request(app)
      .get(`/api/tasks/${taskId}`);
    
    expect(statusResponse.body.status).toBe('completed');
    expect(statusResponse.body.images.length).toBeGreaterThanOrEqual(15);
    expect(statusResponse.body.images.length).toBeLessThanOrEqual(30);
    
    // 验证下载功能
    const downloadResponse = await request(app)
      .get(`/api/tasks/${taskId}/download`);
    
    expect(downloadResponse.status).toBe(200);
    expect(downloadResponse.headers['content-type']).toBe('application/zip');
  });
});
```

### 性能测试

```typescript
describe('Performance Tests', () => {
  test('should handle 10 concurrent tasks', async () => {
    const tasks = Array(10).fill(null).map(() => 
      request(app)
        .post('/api/tasks')
        .send({ theme: '测试主题', sceneCount: 20 })
    );
    
    const responses = await Promise.all(tasks);
    
    responses.forEach(response => {
      expect(response.status).toBe(201);
    });
  });
  
  test('should enforce rate limiting', async () => {
    const userId = 'test-user-id';
    
    // 创建6个任务（超过每小时5个的限制）
    const tasks = Array(6).fill(null).map(() =>
      request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${getUserToken(userId)}`)
        .send({ theme: '测试主题' })
    );
    
    const responses = await Promise.all(tasks);
    
    const successCount = responses.filter(r => r.status === 201).length;
    const rateLimitCount = responses.filter(r => r.status === 429).length;
    
    expect(successCount).toBe(5);
    expect(rateLimitCount).toBe(1);
  });
});
```

### 测试覆盖率目标

- 单元测试代码覆盖率：≥ 80%
- 属性测试覆盖所有设计文档中的属性：100%
- 集成测试覆盖主要用户流程：100%
- API端点测试覆盖率：100%

### 持续集成配置

```yaml
# .github/workflows/test.yml
name: Test Suite

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run unit tests
        run: npm run test:unit
      
      - name: Run property tests
        run: npm run test:property
      
      - name: Run integration tests
        run: npm run test:integration
      
      - name: Generate coverage report
        run: npm run test:coverage
      
      - name: Upload coverage to Codecov
        uses: codecov/codecov-action@v2
```

### 测试数据管理

```typescript
// 使用工厂模式创建测试数据
class TestDataFactory {
  static createMockTask(overrides?: Partial<GenerationTask>): GenerationTask {
    return {
      id: faker.datatype.uuid(),
      userId: faker.datatype.uuid(),
      theme: '拔苗助长的成语故事',
      sceneCount: 20,
      style: '温馨卡通风格',
      status: 'pending',
      progressPercentage: 0,
      createdAt: new Date(),
      ...overrides
    };
  }
  
  static createMockScene(sceneNumber: number): Scene {
    return {
      id: faker.datatype.uuid(),
      taskId: faker.datatype.uuid(),
      sceneNumber,
      description: faker.lorem.paragraph(),
      characterAction: faker.lorem.sentence(),
      focus: faker.lorem.words(5),
      narrationText: faker.lorem.sentences(3),
      generationStatus: 'pending',
      retryCount: 0,
      createdAt: new Date()
    };
  }
}
```

---

## 总结

本技术设计文档详细描述了儿童启蒙故事长视频生成系统的完整架构、核心组件、数据模型、关键算法和测试策略。

### 关键设计决策

1. **分层架构**：清晰的职责分离，便于维护和扩展
2. **异步任务处理**：使用Bull队列处理长时间运行的生成任务
3. **角色一致性策略**：使用第一张图片作为参考图，配合详细的角色描述
4. **容错设计**：部分失败不影响整体任务，支持单独重试
5. **双重测试策略**：单元测试和属性测试相结合，确保全面覆盖

### 技术风险和缓解措施

| 风险 | 影响 | 缓解措施 |
|------|------|----------|
| LLM API不稳定 | 故事生成失败 | 实现重试机制，支持多个LLM提供商切换 |
| 即梦AI角色一致性不足 | 图片风格不统一 | 优化prompt，调整参考强度，必要时人工筛选 |
| 图片生成速度慢 | 用户等待时间长 | 使用任务队列异步处理，WebSocket实时推送进度 |
| 并发请求过多 | 系统资源耗尽 | 实现限流和队列管理，最多10个并发任务 |
| 成本过高 | 运营压力大 | 实现用户限额，考虑缓存常见主题结果 |

### 后续优化方向

1. 实现智能缓存，复用相似主题的生成结果
2. 支持用户自定义角色外观和风格
3. 添加图片编辑功能（裁剪、调整、重新生成）
4. 集成TTS服务自动生成配音
5. 后端自动完成视频合成，无需用户手动在剪映中操作
