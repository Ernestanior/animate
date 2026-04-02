#!/bin/bash

# 测试完整工作流的脚本

echo "=== 测试儿童故事生成系统 ==="
echo ""

# 1. 创建任务
echo "1. 创建新任务..."
RESPONSE=$(curl -s -X POST http://localhost:8787/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"theme": "守株待兔", "userId": "test-user"}')

TASK_ID=$(echo $RESPONSE | jq -r '.taskId')
echo "   任务ID: $TASK_ID"
echo ""

# 2. 触发队列处理
echo "2. 触发队列处理..."
curl -s -X POST http://localhost:8787/api/queue/process | jq .
echo ""

# 3. 等待处理完成
echo "3. 等待故事生成（最多30秒）..."
for i in {1..30}; do
  sleep 1
  STATUS=$(curl -s http://localhost:8787/api/tasks/$TASK_ID | jq -r '.status')
  STAGE=$(curl -s http://localhost:8787/api/tasks/$TASK_ID | jq -r '.workflowStage')
  
  if [ "$STATUS" = "pending" ] && [ "$STAGE" = "story" ]; then
    echo "   ✓ 故事生成完成！"
    break
  elif [ "$STATUS" = "failed" ]; then
    echo "   ✗ 任务失败"
    curl -s http://localhost:8787/api/tasks/$TASK_ID | jq '.error'
    exit 1
  fi
  
  echo -n "."
done
echo ""

# 4. 查看任务详情
echo "4. 任务详情:"
curl -s http://localhost:8787/api/tasks/$TASK_ID | jq '{
  taskId,
  status,
  workflowStage,
  storyWordCount: .story.wordCount,
  progress
}'
echo ""

echo "=== 测试完成 ==="
