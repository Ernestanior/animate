# Cloudflare 资源配置指南（已更新）

## ✅ 已完成的配置

你的 Cloudflare 资源已经创建完成：

### D1 数据库
- **名称**: `animate-story-generator-db`
- **Database ID**: `67f2a37c-b168-4b88-97ad-a706415377c9`
- **状态**: ✅ 已创建并运行迁移

### KV Namespace
- **名称**: `animate-CACHE`
- **ID**: `563928e8740043ea9905ca71a59dfb73`
- **状态**: ✅ 已创建

### Worker 名称
- **名称**: `animate-children-story-backend`

## 📝 下一步：设置 API 密钥

现在需要设置环境变量（Secrets）：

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

## 🚀 启动本地开发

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

### 查看数据库

```bash
# 查看本地数据库
wrangler d1 execute animate-story-generator-db --local --command "SELECT * FROM generation_tasks"

# 查看远程数据库
wrangler d1 execute animate-story-generator-db --command "SELECT * FROM generation_tasks"
```

### 查看 KV 数据

```bash
# 列出所有键
wrangler kv key list --binding CACHE

# 获取特定键的值
wrangler kv key get "key-name" --binding CACHE
```

## 📦 部署到生产环境

```bash
cd backend

# 构建
npm run build

# 部署
wrangler deploy
```

部署成功后，你会看到类似以下输出：

```
✨ Success! Uploaded 1 files
✨ Uploaded animate-children-story-backend
✨ Published animate-children-story-backend
  https://animate-children-story-backend.your-subdomain.workers.dev
```

## 🗂️ 资源管理

### 查看所有资源

```bash
# 查看 D1 数据库列表
wrangler d1 list

# 查看 KV namespace 列表
wrangler kv namespace list

# 查看 Workers 列表
wrangler deployments list
```

### 删除资源（如需要）

```bash
# 删除 D1 数据库
wrangler d1 delete animate-story-generator-db

# 删除 KV namespace
wrangler kv namespace delete --namespace-id 563928e8740043ea9905ca71a59dfb73

# 删除 Worker
wrangler delete animate-children-story-backend
```

## 📊 监控和日志

```bash
# 实时查看日志
wrangler tail

# 查看格式化日志
wrangler tail --format pretty

# 查看特定 Worker 的日志
wrangler tail animate-children-story-backend
```

## 💡 常用命令

```bash
# 查看当前用户信息
wrangler whoami

# 查看所有 secrets
wrangler secret list

# 删除 secret
wrangler secret delete SECRET_NAME

# 查看 Worker 配置
wrangler config

# 查看帮助
wrangler --help
```

## 🎯 测试 API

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

# 获取历史记录
curl http://localhost:8787/api/tasks
```

## 📚 相关文档

- [Cloudflare Workers 文档](https://developers.cloudflare.com/workers/)
- [D1 数据库文档](https://developers.cloudflare.com/d1/)
- [KV 存储文档](https://developers.cloudflare.com/kv/)
- [Wrangler CLI 文档](https://developers.cloudflare.com/workers/wrangler/)

## ✅ 配置清单

- [x] 安装 Wrangler CLI
- [x] 登录 Cloudflare
- [x] 创建 D1 数据库（animate-story-generator-db）
- [x] 创建 KV Namespace（animate-CACHE）
- [x] 更新 wrangler.toml
- [x] 运行数据库迁移（本地和远程）
- [ ] 设置 API 密钥（Secrets）
- [ ] 启动本地开发服务器
- [ ] 测试 API 端点
- [ ] 部署到生产环境

下一步：设置 API 密钥！
