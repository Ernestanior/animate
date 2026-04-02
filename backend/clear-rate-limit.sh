#!/bin/bash

echo "🧹 清除速率限制..."

# 删除匿名用户的速率限制
npx wrangler kv:key delete "task-create:anonymous" --namespace-id=563928e8740043ea9905ca71a59dfb73 --local 2>/dev/null

echo "✅ 速率限制已清除！"
echo ""
echo "现在可以继续创建任务了。"
