# LLM模型已更新为Gemini 2.5 Flash ✅

## 问题

`gemini-2.0-flash` 模型已不再对新用户开放，导致故事生成失败。

## 解决方案

已更新为最新的 `gemini-2.5-flash` 模型。

## 已修改

- `backend/.dev.vars` - 更新 `LLM_MODEL=gemini-2.5-flash`

## 验证

```bash
curl -s "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=AIzaSyDZI7d9nz7uCWEkM9NaQgtcUKzDFx3u8-c" \
  -H "Content-Type: application/json" \
  -d '{"contents":[{"parts":[{"text":"你好"}]}]}'
```

✅ 返回正常响应

## 下一步

**必须重启后端服务**（重要！）

1. 在后端终端按 `Ctrl+C` 停止服务
2. 重新运行：
   ```bash
   cd backend
   npm run dev
   ```

3. 创建新任务测试：
   - 访问 `http://localhost:5173`
   - 选择"从主题开始"
   - 输入："揠苗助长"
   - 点击"生成故事"

4. 手动触发队列处理：
   ```bash
   curl -X POST http://localhost:8787/api/queue/process
   ```

5. 等待30秒后查看任务状态：
   ```bash
   cd backend
   npx wrangler d1 execute DB --command="SELECT id, theme, status, LENGTH(story_content) as story_length FROM generation_tasks ORDER BY created_at DESC LIMIT 1" --local
   ```

## Gemini模型对比

| 模型 | 状态 | 说明 |
|------|------|------|
| gemini-2.0-flash-exp | ❌ 不存在 | 实验版本不存在 |
| gemini-2.0-flash | ❌ 不可用 | 不再对新用户开放 |
| gemini-2.5-flash | ✅ 可用 | 最新版本，推荐使用 |
| gemini-2.5-pro | ✅ 可用 | Pro版本，更强大但更慢 |

## 注意

重启后端服务后，新的配置才会生效！
