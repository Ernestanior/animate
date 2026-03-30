# 儿童启蒙故事长视频生成系统

基于 LLM 和即梦 AI 的自动化儿童故事图片序列生成平台。

## 项目结构

```
.
├── backend/          # 后端服务 (Node.js + Express + TypeScript)
├── frontend/         # 前端应用 (React + TypeScript + Vite)
└── README.md
```

## 技术栈

### 后端
- Node.js 18+ with TypeScript
- Express.js
- Prisma ORM
- PostgreSQL
- Redis + Bull Queue
- Socket.IO

### 前端
- React 18+ with TypeScript
- Vite
- Tailwind CSS
- Zustand
- Socket.IO Client

## 快速开始

### 前置要求
- Node.js 18+
- PostgreSQL 14+
- Redis 7+

### 安装依赖

```bash
# 安装后端依赖
cd backend
npm install

# 安装前端依赖
cd ../frontend
npm install
```

### 配置环境变量

```bash
# 后端
cd backend
cp .env.example .env
# 编辑 .env 文件，填入实际配置

# 前端
cd ../frontend
cp .env.example .env
# 编辑 .env 文件，填入实际配置
```

### 运行开发服务器

```bash
# 启动后端 (在 backend 目录)
npm run dev

# 启动前端 (在 frontend 目录)
npm run dev
```

后端服务运行在 http://localhost:3000
前端应用运行在 http://localhost:5173

## 开发指南

### 代码规范

项目使用 ESLint 和 Prettier 进行代码规范检查和格式化。

```bash
# 检查代码规范
npm run lint

# 格式化代码
npm run format
```

### 构建生产版本

```bash
# 构建后端
cd backend
npm run build

# 构建前端
cd ../frontend
npm run build
```

## 许可证

MIT
