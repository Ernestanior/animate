# EvoLink AI 图片生成配置完成

## 配置信息

- **API提供商**: EvoLink AI (https://api.evolink.ai)
- **模型**: Seedream 4.0 (doubao-seedream-4.0)
- **价格**: $0.022/张 (约¥0.16/张)
- **API Key**: 已配置在 `backend/.dev.vars`
- **风格参考**: 小猪佩奇风格 (配置在 `STYLE_REFERENCE_URL`)

## 测试结果

✅ **后端API测试成功**
- 图片生成时间：约60秒
- 返回的图片URL格式：Volcengine TOS签名URL（24小时有效期）
- 示例URL：`https://ark-content-generation-v2-cn-beijing.tos-cn-beijing.volces.com/...`

## 使用方法

### 1. 启动服务

```bash
# 后端 (端口 8787)
cd backend
npm run dev

# 前端 (端口 5174)
cd frontend
npm run dev
```

### 2. 访问前端

打开浏览器访问：http://localhost:5174

### 3. 使用流程

有两种使用方式：

#### 方式A：完整流程（故事→分镜→图片）
1. 首页点击"故事生成器"
2. 输入主题，生成故事（20-30秒）
3. 点击"生成分镜 →"按钮
4. 等待分镜生成（30-95秒，15个场景）
5. 点击"生成图片 →"按钮
6. 批量生成所有图片（每张约60秒）

#### 方式B：独立使用图片生成器
1. 首页点击"图片生成器"
2. 点击"+ 添加分镜"
3. 填写场景描述、角色动作、画面焦点
4. 点击"生成图片"
5. 等待约60秒，图片生成完成

### 4. 直接API测试

```bash
curl -X POST http://localhost:8787/api/simple/images \
  -H "Content-Type: application/json" \
  -d '{
    "sceneNumber": 1,
    "description": "小猪在花园里玩耍",
    "characterAction": "小猪开心地跳跃",
    "focus": "小猪的快乐表情"
  }'
```

## 技术细节

### API工作流程
1. **提交任务**: POST `/v1/images/generations` → 返回 `{id: "task-..."}`
2. **轮询状态**: GET `/v1/tasks/{id}` → 检查 `status`
3. **获取结果**: 当 `status === "completed"` 时，从 `results` 数组获取图片URL

### 关键修复
- ✅ 修复了 `data.id` vs `data.task_id` 的兼容性问题
- ✅ 修复了 `results` 数组解析（直接是URL字符串，不是对象）
- ✅ 移除了URL验证步骤（EvoLink的URL有防盗链保护，返回403但实际可用）

### 风格一致性
- 所有图片使用固定的风格参考图片（小猪佩奇风格）
- `referenceStrength: 0.7` 确保风格一致性
- 角色描述和风格描述固定，确保所有场景的角色外观一致

## 下一步

现在你可以：
1. 打开浏览器测试完整流程
2. 尝试生成不同主题的故事和图片
3. 手动添加自定义分镜并生成图片
4. 批量生成多张图片

所有功能都已就绪！🎉
