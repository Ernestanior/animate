#!/bin/bash

echo "=== 测试简化版 API ==="
echo ""

echo "创建任务并等待结果..."
RESPONSE=$(curl -s -X POST http://localhost:8787/api/simple/tasks \
  -H "Content-Type: application/json" \
  -d '{"theme": "小红帽"}')

echo "$RESPONSE" | jq .

TASK_ID=$(echo "$RESPONSE" | jq -r '.taskId')

if [ "$TASK_ID" != "null" ]; then
  echo ""
  echo "任务ID: $TASK_ID"
  echo "故事已生成！"
fi
