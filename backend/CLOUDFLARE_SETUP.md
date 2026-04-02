# Cloudflare 资源配置指南

本指南将帮助你配置 Cloudflare Workers、D1 数据库和 KV 存储。

## 前置要求

1. 安装 Node.js (v18+)
2. 安装 Wrangler CLI
3. 拥有 Cloudflare 账号

## 步骤 1: 安装 Wrangler CLI

```bash
npm install -g wrangler

# 登录 Cloudflare
wrangler login
```

## 步骤 2: 创建 D1 数据库

```bash
cd backend

# 创建 D1 数据库
wrangler d1 create story-generator-db
```

执行后会输出类似以下内容：

```
✅ Successfully created DB 'story-generator-db' in region APAC
Created your database using D1's new storage backend.

[[d1_databases]]
binding = "DB" # i.e. available in your Worker on env.DB
database_name = "story-generator-db"
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
```

**重要：复制 `database_id`，稍后需要用到！**

## 步骤 3: 创建 KV Namespace

```bash
# 创建 KV namespace 用于缓存
wrangler kv:namespace create CACHE

# 创建预览环境的 KV namespace（可选）
wrangler kv:namespace create CACHE --preview
```

执行后会输出类似以下内容：

```
🌀 Creating namespace with title "story-generator-CACHE"
✨ Success!
Add the following to your configuration file in your kv_namespaces array:
{ binding = "CACHE", id = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" }
```

**重要：复制 `id`，稍后需要用到！**

## 步骤 4: 更新 wrangler.toml

打开 `backend/wrangler.toml` 文件，更新以下配置：

```toml
name = "story-generator"
main = "src/index.ts"
compatibility_date = "2024-01-01"

# D1 数据库配置
[[d1_databases]]
binding = "DB"
database_name = "story-generator-db"
database_id = "你的-database-id"  # 替换为步骤2中的 database_id

# KV 存储配置
[[kv_namespaces]]
binding = "CACHE"
id = "你的-kv-id"  # 替换为步骤3中的 id

# Durable Objects 配置
[[durable_objects.bindings]]
name = "TASK_QUEUE"
class_name = "TaskQueue"
script_name = "story-generator"

[[migrations]]
tag = "v1"
new_classes = ["TaskQueue"]
```

## 步骤 5: 运行数据库迁移

```bash
# 本地开发环境迁移
wrangler d1 migrations apply story-generator-db --local

# 生产环境迁移
wrangler d1 migrations apply story-generator-db
```

## 步骤 6: 设置环境变量（Secrets）

Cloudflare Workers 使用 secrets 来存储敏感信息（如 API 密钥）。

```bash
# 设置 LLM Provider
wrangler secret put LLM_PROVIDER
# 输入: gemini

# 设置 Gemini API Key
wrangler secret put LLM_API_KEY
# 输入: 你的 Gemini API Key

# 设置 LLM API Base URL
wrangler secret put LLM_API_BASE_URL
# 输入: https://generativelanguage.googleapis.com/v1beta

# 设置 LLM Model
wrangler secret put LLM_MODEL
# 输入: gemini-2.0-flash-exp

# 设置即梦 AI API Key
wrangler secret put JIMENG_API_KEY
# 输入: 你的即梦 API Key

# 设置即梦 AI Base URL
wrangler secret put JIMENG_API_BASE_URL
# 输入: https://api.jimeng.ai
```

## 步骤 7: 本地开发测试

```bash
# 安装依赖
npm install

# 启动本地开发服务器
npm run dev
```

访问 http://localhost:8787 查看系统信息。

访问 http://localhost:8787/verify 验证所有组件状态。

## 步骤 8: 部署到 Cloudflare

```bash
# 构建项目
npm run build

# 部署到 Cloudflare Workers
wrangler deploy
```

部署成功后，你会看到类似以下输出：

```
✨ Success! Uploaded 1 files (x.xx sec)
✨ Uploaded story-generator (x.xx sec)
✨ Published story-generator (x.xx sec)
  https://story-generator.your-subdomain.workers.dev
```

## 步骤 9: 验证部署

访问你的 Workers URL：

```bash
# 查看系统信息
curl https://story-generator.your-subdomain.workers.dev/

# 验证组件状态
curl https://story-generator.your-subdomain.workers.dev/verify

# 健康检查
curl https://story-generator.your-subdomain.workers.dev/health
```

## 步骤 10: 查看日志

```bash
# 实时查看日志
wrangler tail

# 查看特定部署的日志
wrangler tail --format pretty
```

## 常用命令

### 数据库操作

```bash
# 查看数据库列表
wrangler d1 list

# 执行 SQL 查询（本地）
wrangler d1 execute story-generator-db --local --command "SELECT * FROM generation_tasks LIMIT 10"

# 执行 SQL 查询（生产）
wrangler d1 execute story-generator-db --command "SELECT * FROM generation_tasks LIMIT 10"

# 导出数据库
wrangler d1 export story-generator-db --output backup.sql
```

### KV 操作

```bash
# 查看 KV namespace 列表
wrangler kv:namespace list

# 查看 KV 中的所有键
wrangler kv:key list --binding CACHE

# 获取特定键的值
wrangler kv:key get "key-name" --binding CACHE

# 删除特定键
wrangler kv:key delete "key-name" --binding CACHE
```

### Secrets 管理

```bash
# 查看所有 secrets（只显示名称，不显示值）
wrangler secret list

# 删除 secret
wrangler secret delete SECRET_NAME
```

## 故障排查

### 问题 1: 数据库迁移失败

```bash
# 检查迁移状态
wrangler d1 migrations list story-generator-db

# 重新应用迁移
wrangler d1 migrations apply story-generator-db --local
```

### 问题 2: API 调用失败

检查 secrets 是否正确设置：

```bash
wrangler secret list
```

查看实时日志：

```bash
wrangler tail --format pretty
```

### 问题 3: Durable Objects 错误

确保 wrangler.toml 中的 Durable Objects 配置正确，并且已经部署了迁移：

```bash
wrangler deploy
```

## 成本估算

### Cloudflare 免费额度

- **Workers**: 100,000 请求/天
- **D1**: 
  - 5GB 存储
  - 500 万行读取/天
  - 10 万行写入/天
- **KV**: 
  - 100,000 读取/天
  - 1,000 写入/天
  - 1GB 存储
- **Durable Objects**: 
  - 1,000,000 请求/月
  - 400,000 GB-秒/月

对于中小规模应用，完全可以在免费额度内运行！

## 下一步

1. 配置前端环境变量（`frontend/.env`）
2. 部署前端到 Cloudflare Pages
3. 测试完整的故事生成流程

## 参考文档

- [Cloudflare Workers 文档](https://developers.cloudflare.com/workers/)
- [D1 数据库文档](https://developers.cloudflare.com/d1/)
- [KV 存储文档](https://developers.cloudflare.com/kv/)
- [Durable Objects 文档](https://developers.cloudflare.com/durable-objects/)
- [Wrangler CLI 文档](https://developers.cloudflare.com/workers/wrangler/)
