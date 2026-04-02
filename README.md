# 儿童启蒙故事长视频生成系统

基于 AI 的儿童故事自动生成系统，从故事主题输入到图片序列生成的完整流程。

## ✨ 功能特性

- 🤖 **AI 故事生成**：使用 Google Gemini 生成 1000-2000 字儿童故事
- 🎬 **智能分镜拆解**：自动拆解为 15-30 个场景
- 🎨 **图片生成**：调用即梦AI生成风格一致的卡通图片
- 📊 **实时进度追踪**：WebSocket 实时推送生成进度
- 📦 **批量下载**：ZIP 打包下载所有图片和文案
- 📱 **响应式设计**：支持桌面端和移动端

## 🚀 快速开始

### 1. 克隆项目

```bash
git clone <your-repo-url>
cd animate
```

### 2. 配置 Cloudflare

```bash
# 安装 Wrangler CLI
npm install -g wrangler

# 登录 Cloudflare
wrangler login

# 自动配置资源
cd backend
./setup-cloudflare.sh
```

### 3. 设置 API 密钥

```bash
cd backend

# 设置 Gemini API
wrangler secret put LLM_PROVIDER      # 输入: gemini
wrangler secret put LLM_API_KEY       # 输入: 你的 Gemini API Key
wrangler secret put LLM_API_BASE_URL  # 输入: https://generativelanguage.googleapis.com/v1beta
wrangler secret put LLM_MODEL         # 输入: gemini-2.0-flash-exp

# 设置即梦 AI API
wrangler secret put JIMENG_API_KEY    # 输入: 你的即梦 API Key
wrangler secret put JIMENG_API_BASE_URL # 输入: https://api.jimeng.ai
```

### 4. 启动开发服务器

```bash
# 后端
cd backend
npm install
npm run dev

# 前端（新终端）
cd frontend
npm install
npm run dev
```

### 5. 访问应用

- 前端：http://localhost:5173
- 后端：http://localhost:8787

## 📖 详细文档

- [快速开始指南](QUICK_START.md) - 5 分钟快速启动
- [Cloudflare 配置指南](backend/CLOUDFLARE_SETUP.md) - 详细的 Cloudflare 配置步骤
- [API 参考文档](backend/API_REFERENCE.md) - 完整的 API 文档
- [最终项目总结](FINAL_PROJECT_SUMMARY.md) - 项目完成总结

## 🏗️ 技术栈

### 后端
- Hono（Web 框架）
- Cloudflare D1（SQLite 数据库）
- Drizzle ORM
- Cloudflare KV（键值存储）
- Durable Objects（任务队列和 WebSocket）
- TypeScript

### 前端
- React 18
- TypeScript
- Vite
- Tailwind CSS
- Zustand（状态管理）
- Axios（HTTP 客户端）
- Socket.IO Client（WebSocket）
- JSZip（ZIP 文件处理）

### 外部服务
- Google Gemini API（故事生成和分镜拆解）
- 即梦 AI API（图片生成）

## 📁 项目结构

```
.
├── backend/                    # 后端服务
│   ├── src/
│   │   ├── db/                # 数据库 Schema
│   │   ├── services/          # 核心服务模块
│   │   ├── queue/             # 任务队列
│   │   ├── middleware/        # 中间件
│   │   ├── routes/            # API 路由
│   │   └── index.ts           # 主入口
│   ├── migrations/            # 数据库迁移
│   ├── wrangler.toml          # Cloudflare 配置
│   └── .dev.vars              # 本地环境变量
│
├── frontend/                   # 前端应用
│   ├── src/
│   │   ├── api/               # API 客户端
│   │   ├── components/        # React 组件
│   │   ├── pages/             # 页面组件
│   │   ├── store/             # 状态管理
│   │   └── services/          # WebSocket 客户端
│   └── .env                   # 环境变量
│
└── .kiro/specs/               # 项目规范文档
```

## 🎯 核心功能

### 1. 故事生成流程

1. 用户输入故事主题
2. Gemini 生成完整故事文案（1000-2000字）
3. Gemini 拆解为 15-30 个场景
4. 即梦AI 为每个场景生成图片
5. 实时推送进度更新
6. 完成后可预览和下载

### 2. 角色和风格一致性

- 第一张图片作为参考图
- 后续图片使用参考图保持一致性
- 统一的角色描述和风格描述
- 完整的负面提示词

### 3. 下载功能

ZIP 文件包含：
- 所有场景图片（scene_01.png, scene_02.png, ...）
- 旁白文案文本文件（narration.txt）
- 场景描述 JSON 文件（scenes.json）

## 🔧 开发

### 后端开发

```bash
cd backend

# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建
npm run build

# 部署
wrangler deploy

# 查看日志
wrangler tail
```

### 前端开发

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建
npm run build

# 预览构建结果
npm run preview
```

### 数据库操作

```bash
# 查看数据库
wrangler d1 execute story-generator-db --local --command "SELECT * FROM generation_tasks"

# 运行迁移
wrangler d1 migrations apply story-generator-db --local

# 导出数据
wrangler d1 export story-generator-db --output backup.sql
```

## 🚀 部署

### 部署后端到 Cloudflare Workers

```bash
cd backend
wrangler deploy
```

### 部署前端到 Cloudflare Pages

1. 构建前端：
```bash
cd frontend
npm run build
```

2. 在 Cloudflare Dashboard 创建 Pages 项目
3. 上传 `dist` 目录
4. 配置环境变量：
   - `VITE_API_BASE_URL`: 你的 Worker URL
   - `VITE_WS_BASE_URL`: 你的 Worker WebSocket URL

## 💰 成本估算

### Cloudflare 免费额度

- Workers: 100,000 请求/天
- D1: 5GB 存储 + 500 万行读取/天
- KV: 100,000 读取/天 + 1,000 写入/天
- Durable Objects: 1,000,000 请求/月

对于中小规模应用，完全可以在免费额度内运行！

## 📝 API 端点

### 系统
- `GET /` - 系统信息
- `GET /health` - 健康检查
- `GET /verify` - 组件验证

### 任务管理
- `POST /api/tasks` - 创建任务
- `GET /api/tasks/:taskId` - 查询任务状态
- `GET /api/tasks` - 获取历史记录
- `POST /api/tasks/:taskId/retry` - 重试失败场景

### 下载
- `GET /api/tasks/:taskId/download` - 下载 ZIP
- `GET /api/tasks/:taskId/images/:sceneNumber` - 下载单张图片

### WebSocket
- `GET /ws/progress?taskId=<id>` - 实时进度推送

## 🐛 故障排查

### 问题：API 调用失败

1. 检查 secrets：`wrangler secret list`
2. 查看日志：`wrangler tail --format pretty`
3. 验证 API 密钥是否有效

### 问题：数据库错误

```bash
# 检查迁移状态
wrangler d1 migrations list story-generator-db

# 重新运行迁移
wrangler d1 migrations apply story-generator-db --local
```

### 问题：前端无法连接后端

检查 `frontend/.env` 中的 API URL 是否正确。

## 📄 许可证

MIT

## 🙏 致谢

- Google Gemini API
- 即梦 AI
- Cloudflare Workers
- React 生态系统

## 📧 联系方式

如有问题或建议，请提交 Issue。
