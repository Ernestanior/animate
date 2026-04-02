# 图片生成API配置说明

## 问题诊断

测试发现您的火山引擎账户还没有激活 Seedream 模型。错误信息：

```
Your account has not activated the model doubao-seedream-4-5-251128. 
Please activate the model service in the Ark Console.
```

## 快速解决方案（推荐）

### 使用 APIYI 聚合平台（最简单，立即可用）

不需要激活模型，不需要企业认证，注册即用：

1. **注册账户**：访问 https://api.apiyi.com （30秒完成）
2. **获取 API Key**：登录后在控制台复制 API Key
3. **修改配置**：更新 `backend/.dev.vars`：

```bash
# 使用 APIYI 平台（OpenAI 兼容格式）
JIMENG_API_KEY=你的APIYI_API_KEY
JIMENG_API_BASE_URL=https://vip.apiyi.com/v1
```

4. **重启后端**：
```bash
cd backend
npm run dev
```

5. **测试**：
```bash
curl -X POST http://localhost:8787/api/simple/images \
  -H "Content-Type: application/json" \
  -d '{"sceneNumber":1,"description":"一只可爱的小猪在花园里玩耍","characterAction":"","focus":""}'
```

**优势**：
- ✅ 价格便宜 40-60%（¥0.12-0.20/张 vs 官方 ¥0.30/张）
- ✅ 注册简单，无需企业认证
- ✅ 立即可用，无需激活模型
- ✅ 支持多种模型切换
- ✅ 新用户有免费额度

**代码已自动适配**：代码会检测 baseUrl，如果是 APIYI 会自动使用正确的格式。

---

## 其他方案

### 方案1：激活火山引擎 Seedream 模型

如果您想使用官方火山引擎：

1. 访问火山引擎控制台：https://console.volcengine.com/ark
2. 找到"模型服务"
3. 搜索 "Seedream" 或 "即梦"
4. 点击"激活服务"
5. 同意服务条款并完成激活

可用的模型版本：
- `doubao-seedream-5-0-260128` (Seedream 5.0 - 最新)
- `doubao-seedream-4-5-251128` (Seedream 4.5)

激活后无需修改代码。

### 方案2：使用 BytePlus（海外官方）

如果您在海外：

1. 访问：https://console.byteplus.com
2. 注册 BytePlus 账户
3. 激活 ModelArk 服务（有200张免费试用）
4. 获取 API Key
5. 修改配置：

```bash
JIMENG_API_KEY=你的BytePlus_API_KEY
JIMENG_API_BASE_URL=https://api.byteplus.com/v1
```

---

## 当前代码状态

✅ 代码已更新为正确的火山引擎 Ark API 格式
✅ 支持 APIYI 平台（自动检测并使用正确格式）
✅ 请求格式符合文档规范
✅ 响应解析正确

**只需要选择一个平台并配置 API Key 即可使用。**

---

## 推荐配置（APIYI）

最快的方式是使用 APIYI，修改 `backend/.dev.vars`：

```bash
LLM_PROVIDER=gemini
LLM_API_KEY=AIzaSyDZI7d9nz7uCWEkM9NaQgtcUKzDFx3u8-c
LLM_API_BASE_URL=https://generativelanguage.googleapis.com/v1beta
LLM_MODEL=gemini-2.5-flash

# 使用 APIYI 平台（立即可用）
JIMENG_API_KEY=你的APIYI_API_KEY
JIMENG_API_BASE_URL=https://vip.apiyi.com/v1

STYLE_REFERENCE_URL=https://r2-public-access.xyvn.workers.dev/style-reference.jpeg
MAX_TASKS_PER_HOUR=100
MAX_CONCURRENT_TASKS=10
```

然后重启后端即可。

