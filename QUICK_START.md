# 快速开始指南

## 🚀 5 分钟快速启动

### 前置要求

- Node.js 18+
- Cloudflare 账号
- Gemini API Key（已有）
- 即梦 AI API Key（已有）

### 步骤 1: 安装 Wrangler CLI

```bash
npm install -g wrangler

# 登录 Cloudflare
wrangler login
```

### 步骤 2: 自动配置 Cloudflare 资源

```bash
cd backend
./setup-cloudflare.sh
```

这个脚本会自动：
- 创建 D1 数据库
- 创建 KV Namespace
- 运行数据库迁移

### 步骤 3: 更新 wrangler.toml

脚本执行完成后，会输出需要添加到 `backend/wrangler.toml` 的配置。

复制输出的配置，更新 `backend/wrangler.toml` 文件中的 `database_id` 和 KV `id`。

### 步骤 4: 设置 API 密钥

```bash
cd backend

# 设置 LLM Provider
wrangler secret put LLM_PROVIDER
# 输入: gemini

# 设置 Gemini API Key
wrangler secret put LLM_API_KEY
# 输入: AIzaSyDZI7d9nz7uCWEkM9NaQgtcUKzDFx3u8-c

# 设置 LLM API Base URL
wrangler secret put LLM_API_BASE_URL
# 输入: https://generativelanguage.googleapis.com/v1beta

# 设置 LLM Model
wrangler secret put LLM_MODEL
# 输入: gemini-2.0-flash-exp

# 设置即梦 AI API Key
wrangler secret put JIMENG_API_KEY
# 输入: f4d901c4-7c31-4321-b2b1-9fd998aabba6

# 设置即梦 AI Base URL
wrangler secret put JIMENG_API_BASE_URL
# 输入: https://api.jimeng.ai
```

### 步骤 5: 启动本地开发

```bash
# 后端
cd backend
npm install
npm run dev

# 新开一个终端，启动前端
cd frontend
npm install
npm run dev
```

### 步骤 6: 测试

1. 访问前端：http://localhost:5173
2. 输入故事主题，例如："拔苗助长的成语故事"
3. 点击"开始生成"
4. 查看实时进度和生成的图片

### 步骤 7: 部署到生产环境

```bash
# 部署后端
cd backend
wrangler deploy

# 部署前端到 Cloudflare Pages
cd frontend
npm run build
# 然后在 Cloudflare Dashboard 创建 Pages 项目，上传 dist 目录
```

## 📝 配置文件说明

### 后端环境变量（.dev.vars）

本地开发时，Wrangler 会自动读取 `backend/.dev.vars` 文件。

已经为你创建好了，包含：
- Gemini API 配置
- 即梦 AI API 配置
- 限流配置

### 前端环境变量（.env）

创建 `frontend/.env` 文件：

```env
VITE_API_BASE_URL=http://localhost:8787
VITE_WS_BASE_URL=ws://localhost:8787
```

生产环境创建 `frontend/.env.production`：

```env
VITE_API_BASE_URL=https://your-worker.workers.dev
VITE_WS_BASE_URL=wss://your-worker.workers.dev
```

## 🔍 验证配置

### 检查后端状态

```bash
# 访问系统信息
curl http://localhost:8787/

# 验证所有组件
curl http://localhost:8787/verify

# 健康检查
curl http://localhost:8787/health
```

### 测试 API

```bash
# 创建任务
curl -X POST http://localhost:8787/api/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "theme": "拔苗助长的成语故事",
    "sceneCount": 20,
    "style": "温馨卡通风格"
  }'

# 查询任务状态（替换 TASK_ID）
curl http://localhost:8787/api/tasks/TASK_ID
```

## 📚 详细文档

- [Cloudflare 配置详细指南](backend/CLOUDFLARE_SETUP.md)
- [API 参考文档](backend/API_REFERENCE.md)
- [技术栈迁移说明](backend/MIGRATION.md)
- [最终项目总结](FINAL_PROJECT_SUMMARY.md)

## ❓ 常见问题

### Q: Wrangler 登录失败？

A: 确保你有 Cloudflare 账号，并且浏览器可以访问 Cloudflare。

### Q: 数据库迁移失败？

A: 检查 `backend/migrations/` 目录是否存在迁移文件。

### Q: API 调用失败？

A: 
1. 检查 secrets 是否正确设置：`wrangler secret list`
2. 查看实时日志：`wrangler tail --format pretty`
3. 验证 API 密钥是否有效

### Q: 前端无法连接后端？

A: 检查 `frontend/.env` 中的 API URL 是否正确。

## 🎉 完成！

现在你可以开始使用系统生成儿童故事了！

如有问题，请查看详细文档或查看日志排查。
