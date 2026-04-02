# 迁移到 Cloudflare 全栈方案

## 概述

本项目已从传统的 Node.js + Express + PostgreSQL + Redis 技术栈迁移到 Cloudflare 全栈方案。

## 技术栈变更

### 之前 (Old Stack)
- **后端框架**: Express.js
- **数据库**: PostgreSQL + Prisma ORM
- **缓存**: Redis
- **任务队列**: Bull (基于 Redis)
- **部署**: 传统服务器/容器

### 现在 (New Stack)
- **后端框架**: Hono (轻量级，专为 Cloudflare Workers 优化)
- **数据库**: Cloudflare D1 (SQLite) + Drizzle ORM
- **缓存**: Cloudflare KV
- **任务队列**: Cloudflare Durable Objects
- **部署**: Cloudflare Workers (边缘计算)

## 主要优势

1. **全球分布**: 边缘计算，低延迟
2. **无服务器**: 按需付费，自动扩展
3. **简化架构**: 无需管理数据库服务器、Redis 实例
4. **成本优化**: 免费额度慷慨，适合中小规模应用

## 设置步骤

### 1. 安装依赖

```bash
cd backend
npm install
```

### 2. 配置 Cloudflare

#### 2.1 创建 D1 数据库

```bash
# 创建数据库
wrangler d1 create story-generator-db

# 输出会包含 database_id，复制到 wrangler.toml
```

更新 `wrangler.toml` 中的 `database_id`:

```toml
[[d1_databases]]
binding = "DB"
database_name = "story-generator-db"
database_id = "your-actual-database-id-here"
```

#### 2.2 创建 KV Namespace

```bash
# 创建 KV namespace
wrangler kv:namespace create CACHE

# 输出会包含 id，复制到 wrangler.toml
```

更新 `wrangler.toml` 中的 KV namespace `id`:

```toml
[[kv_namespaces]]
binding = "CACHE"
id = "your-actual-kv-id-here"
```

#### 2.3 设置环境变量 (Secrets)

```bash
# 设置 LLM API Key
wrangler secret put LLM_API_KEY

# 设置即梦 AI API Key
wrangler secret put JIMENG_API_KEY
```

### 3. 数据库迁移

#### 3.1 生成迁移文件 (如果修改了 schema)

```bash
npm run db:generate
```

#### 3.2 应用迁移到 D1

```bash
# 本地开发环境
wrangler d1 migrations apply story-generator-db --local

# 生产环境
wrangler d1 migrations apply story-generator-db
```

### 4. 本地开发

```bash
# 启动开发服务器
npm run dev

# 访问 http://localhost:8787
```

### 5. 部署到生产环境

```bash
npm run deploy
```

## 数据模型变更

### 主要变更

1. **UUID 生成**: 从 PostgreSQL 的 `gen_random_uuid()` 改为 JavaScript 的 `crypto.randomUUID()`
2. **时间戳**: 从 PostgreSQL 的 `TIMESTAMP` 改为 SQLite 的 `INTEGER` (Unix timestamp)
3. **JSON 字段**: SQLite 使用 `TEXT` 存储 JSON，Drizzle 自动处理序列化/反序列化
4. **外键约束**: SQLite 支持外键，但需要在运行时启用 (D1 默认启用)

### Schema 对比

#### Users 表
- ✅ 结构保持一致
- 🔄 时间戳从 TIMESTAMP 改为 INTEGER

#### GenerationTasks 表
- ✅ 结构保持一致
- 🔄 时间戳从 TIMESTAMP 改为 INTEGER
- ✅ CHECK 约束保留

#### Scenes 表
- ✅ 结构保持一致
- 🔄 时间戳从 TIMESTAMP 改为 INTEGER
- ✅ UNIQUE 约束保留

#### ApiLogs 表
- ✅ 结构保持一致
- 🔄 JSON 字段从 JSONB 改为 TEXT (自动序列化)

## 任务队列迁移

### Bull (Redis) → Durable Objects

**之前 (Bull)**:
```typescript
const queue = new Bull('story-generation', redisConfig);
queue.add({ taskId, userId, theme });
```

**现在 (Durable Objects)**:
```typescript
const id = env.TASK_QUEUE.idFromName('main-queue');
const stub = env.TASK_QUEUE.get(id);
await stub.fetch('http://queue/add', {
  method: 'POST',
  body: JSON.stringify({ taskId, userId, theme }),
});
```

### 主要差异

1. **持久化**: Durable Objects 自动持久化状态
2. **并发控制**: 内置并发限制 (maxConcurrent = 10)
3. **全局唯一**: 每个 Durable Object 实例全局唯一
4. **强一致性**: 单个实例保证强一致性

## 缓存迁移

### Redis → Cloudflare KV

**之前 (Redis)**:
```typescript
await redis.set(`task:${taskId}`, JSON.stringify(data), 'EX', 3600);
const cached = await redis.get(`task:${taskId}`);
```

**现在 (KV)**:
```typescript
await env.CACHE.put(`task:${taskId}`, JSON.stringify(data), {
  expirationTtl: 3600,
});
const cached = await env.CACHE.get(`task:${taskId}`);
```

### 主要差异

1. **最终一致性**: KV 是最终一致性，不是强一致性
2. **TTL**: 支持自动过期
3. **全球分布**: 数据自动复制到全球边缘节点
4. **限制**: 单个值最大 25MB

## API 路由迁移

### Express → Hono

**之前 (Express)**:
```typescript
app.get('/api/tasks/:taskId', async (req, res) => {
  const { taskId } = req.params;
  // ...
  res.json(result);
});
```

**现在 (Hono)**:
```typescript
app.get('/api/tasks/:taskId', async (c) => {
  const taskId = c.req.param('taskId');
  // ...
  return c.json(result);
});
```

### 主要差异

1. **Context 对象**: Hono 使用 `c` (context) 而不是 `req`/`res`
2. **类型安全**: Hono 提供更好的 TypeScript 支持
3. **轻量级**: 更小的包体积，更快的启动时间

## 健康检查

访问 `/health` 端点查看系统状态:

```json
{
  "status": "healthy",
  "checks": {
    "database": true,
    "cache": true,
    "queue": true
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## 常见问题

### Q: 如何查看 D1 数据库内容?

```bash
# 本地
wrangler d1 execute story-generator-db --local --command "SELECT * FROM users"

# 生产
wrangler d1 execute story-generator-db --command "SELECT * FROM users"
```

### Q: 如何查看 KV 存储内容?

```bash
wrangler kv:key list --namespace-id=your-kv-id
wrangler kv:key get "task:123" --namespace-id=your-kv-id
```

### Q: 如何调试 Durable Objects?

使用 `wrangler tail` 查看实时日志:

```bash
wrangler tail
```

### Q: 数据迁移怎么办?

如果需要从 PostgreSQL 迁移数据到 D1:

1. 导出 PostgreSQL 数据为 JSON
2. 编写迁移脚本将数据插入 D1
3. 使用 `wrangler d1 execute` 批量导入

## 性能对比

| 指标 | 旧架构 | 新架构 |
|------|--------|--------|
| 冷启动时间 | ~2-5s | ~10-50ms |
| 全球延迟 | 单区域 | <50ms (边缘) |
| 扩展性 | 手动 | 自动 |
| 成本 (小规模) | $20-50/月 | $0-5/月 |

## 下一步

1. ✅ 完成数据库 ORM 配置 (Task 2.1)
2. ✅ 创建数据库迁移 (Task 2.2)
3. ✅ 配置 KV 和 Durable Objects (Task 2.3)
4. ⏭️ 实现业务逻辑服务 (Task 3+)

## 参考资源

- [Cloudflare Workers 文档](https://developers.cloudflare.com/workers/)
- [D1 数据库文档](https://developers.cloudflare.com/d1/)
- [KV 存储文档](https://developers.cloudflare.com/kv/)
- [Durable Objects 文档](https://developers.cloudflare.com/durable-objects/)
- [Hono 框架文档](https://hono.dev/)
- [Drizzle ORM 文档](https://orm.drizzle.team/)
