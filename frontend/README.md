# 儿童启蒙故事生成器 - 前端

基于 React + TypeScript + Vite 的前端应用。

## 技术栈

- **React 18** - UI 框架
- **TypeScript** - 类型安全
- **Vite** - 构建工具
- **Tailwind CSS** - 样式框架
- **React Router** - 路由管理
- **Zustand** - 状态管理
- **Axios** - HTTP 客户端
- **Socket.IO Client** - 实时通信
- **JSZip** - ZIP 文件处理

## 项目结构

```
frontend/
├── src/
│   ├── layouts/          # 布局组件
│   │   └── MainLayout.tsx
│   ├── pages/            # 页面组件
│   │   ├── HomePage.tsx
│   │   ├── TaskDetailPage.tsx
│   │   └── HistoryPage.tsx
│   ├── App.tsx           # 根组件和路由配置
│   ├── main.tsx          # 应用入口
│   └── index.css         # 全局样式
├── index.html
├── vite.config.ts        # Vite 配置
├── tailwind.config.js    # Tailwind 配置
└── package.json
```

## 路由配置

- `/` - 主页（创建故事）
- `/tasks/:taskId` - 任务详情页
- `/history` - 历史记录页

## 开发

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:5173

### 构建生产版本

```bash
npm run build
```

### 预览生产构建

```bash
npm run preview
```

## 环境变量

复制 `.env.example` 为 `.env` 并配置：

```env
VITE_API_BASE_URL=http://localhost:3000
VITE_WS_URL=http://localhost:3000
```

## 待实现功能

以下组件将在后续任务中实现：

- **Task 12**: StoryInputForm 组件（故事输入表单）
- **Task 13**: GenerationProgress 组件（进度追踪）
- **Task 14**: ImageGallery 组件（图片展示和下载）
- **Task 15**: TaskHistory 组件（历史记录）
- **Task 16**: API 客户端和状态管理

## 代码规范

- 使用 ESLint 进行代码检查
- 使用 Prettier 进行代码格式化

```bash
npm run lint
npm run format
```
