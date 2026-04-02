#!/bin/bash

echo "测试分镜生成..."

# 创建一个简单的故事
STORY="从前有一只小兔子，它很喜欢吃萝卜。有一天，小兔子出门找萝卜。它走啊走，终于找到了一个大萝卜。小兔子高兴地把萝卜带回家了。"

# 先创建任务
TASK_RESPONSE=$(curl -s -X POST http://localhost:8787/api/simple/tasks \
  -H "Content-Type: application/json" \
  -d '{"theme": "测试"}')

TASK_ID=$(echo "$TASK_RESPONSE" | jq -r '.taskId')
echo "任务ID: $TASK_ID"

# 生成分镜
echo "生成分镜..."
curl -X POST "http://localhost:8787/api/simple/tasks/$TASK_ID/scenes" \
  -H "Content-Type: application/json" \
  -d "{\"storyContent\": \"$STORY\"}" \
  --max-time 40
