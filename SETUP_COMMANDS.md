# 🚀 快速设置命令清单

## ✅ 已完成
- [x] Cloudflare 登录
- [x] D1 数据库创建：`animate-story-generator-db`
- [x] KV Namespace 创建：`animate-CACHE`
- [x] 数据库迁移（本地和远程）
- [x] wrangler.toml 配置更新

## 📝 下一步：设置 API 密钥

复制粘贴以下命令，一次一个：

```bash
cd backend

# 1. LLM Provider
wrangler secret put LLM_PROVIDER
# 输入: gemini

# 2. Gemini API Key
wrangler secret put LLM_API_KEY
# 输入: AIzaSyDZI7d9nz7uCWEkM9NaQgtcUKzDFx3u8-c

# 3. LLM API Base URL
wrangler secret put LLM_API_BASE_URL
# 输入: https://generativelanguage.googleapis.com/v1beta

# 4. LLM Model
wrangler secret put LLM_MODEL
# 输入: gemini-2.0-flash-exp

# 5. 即梦 AI API Key
wrangler secret put JIMENG_API_KEY
# 输入: f4d901c4-7c31-4321-b2b1-9fd998aabba6

# 6. 即梦 AI Base URL
wrangler secret put JIMENG_API_BASE_URL
# 输入: https://api.jimeng.ai
```

## 🎯 验证 Secrets

```bash
# 查看已设置的 secrets（只显示名称）
wrangler secret list
```

应该看到：
- LLM_PROVIDER
- LLM_API_KEY
- LLM_API_BASE_URL
- LLM_MODEL
- JIMENG_API_KEY
- JIMENG_API_BASE_URL

## 🚀 启动开发服务器

```bash
# 终端 1 - 后端
cd backend
npm install
npm run dev

# 终端 2 - 前端
cd frontend
npm install
npm run dev
```

## 🔍 测试

1. 访问前端：http://localhost:5173
2. 访问后端：http://localhost:8787
3. 验证组件：http://localhost:8787/verify

## 📦 部署到生产

```bash
# 部署后端
cd backend
wrangler deploy

# 构建前端
cd frontend
npm run build
# 然后在 Cloudflare Pages 上传 dist 目录
```

## 🎉 完成！

所有资源都使用 `animate-` 前缀，方便识别：
- Worker: `animate-children-story-backend`
- D1 Database: `animate-story-generator-db`
- KV Namespace: `animate-CACHE`
