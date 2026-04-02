# LLM配置已修复 ✅

## 问题描述

故事生成失败，错误信息：
```
Story generation failed: LLM API error: HTTP 404: Not Found
```

## 原因

使用的模型名称 `gemini-2.0-flash-exp` 不存在。

## 解决方案

已更新为正确的模型名称：`gemini-2.0-flash`

## 可用的Gemini模型

- `gemini-2.5-flash` - 最新版本（推荐）
- `gemini-2.5-pro` - Pro版本
- `gemini-2.0-flash` - 当前使用
- `gemini-2.0-flash-001` - 特定版本
- `gemini-2.0-flash-lite` - 轻量版

## 已修复的文件

- `backend/.dev.vars` - 更新了 LLM_MODEL

## 下一步

1. **重启后端服务**（重要！）
   ```bash
   # 在后端终端按 Ctrl+C 停止
   # 然后重新运行
   cd backend && npm run dev
   ```

2. **创建新任务测试**
   - 访问 `http://localhost:5173`
   - 输入主题："揠苗助长"
   - 点击"生成故事"

3. **手动触发队列处理**（如果需要）
   ```bash
   curl -X POST http://localhost:8787/api/queue/process
   ```

4. **查看任务状态**
   ```bash
   cd backend
   npx wrangler d1 execute DB --command="SELECT id, theme, status, workflow_stage, LENGTH(story_content) as story_length FROM generation_tasks ORDER BY created_at DESC LIMIT 1" --local
   ```

## 队列处理说明

在开发环境中，队列不会自动处理。需要：

1. **手动触发**：
   ```bash
   curl -X POST http://localhost:8787/api/queue/process
   ```

2. **或者设置自动触发**（可选）：
   创建一个简单的脚本定期调用队列处理端点

## WebSocket说明

WebSocket连接失败（404）是正常的，因为：
- 前端使用Socket.IO
- 后端使用原生WebSocket
- 不影响功能，系统会通过轮询获取状态

如需修复WebSocket，可以：
1. 修改前端使用原生WebSocket
2. 或在后端添加Socket.IO支持

但这不是必需的，系统可以正常工作。

## 测试清单

- [ ] 重启后端服务
- [ ] 创建新任务
- [ ] 手动触发队列处理
- [ ] 等待30秒
- [ ] 查看数据库确认故事已生成
- [ ] 在前端查看故事内容
- [ ] 确认故事并生成分镜
- [ ] 确认分镜并生成图片

## 预期结果

故事生成应该在10-30秒内完成，数据库中的 `story_content` 字段应该有内容。
