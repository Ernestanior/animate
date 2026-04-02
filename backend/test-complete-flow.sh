#!/bin/bash

echo "========================================="
echo "  简化版完整流程测试"
echo "========================================="
echo ""

# 1. 生成故事
echo "步骤 1/2: 生成故事..."
echo "主题: 小兔子找萝卜"
echo ""

RESPONSE=$(curl -s -X POST http://localhost:8787/api/simple/tasks \
  -H "Content-Type: application/json" \
  -d '{"theme": "小兔子找萝卜"}')

TASK_ID=$(echo "$RESPONSE" | jq -r '.taskId')
WORD_COUNT=$(echo "$RESPONSE" | jq -r '.story.wordCount')
STORY_PREVIEW=$(echo "$RESPONSE" | jq -r '.story.content' | head -c 100)

if [ "$TASK_ID" = "null" ]; then
  echo "❌ 故事生成失败"
  echo "$RESPONSE" | jq .
  exit 1
fi

echo "✅ 故事生成成功！"
echo "   任务ID: $TASK_ID"
echo "   字数: $WORD_COUNT"
echo "   预览: ${STORY_PREVIEW}..."
echo ""

# 2. 生成分镜
echo "步骤 2/2: 生成分镜..."
echo "正在分析故事并生成分镜脚本..."
echo ""

STORY_CONTENT=$(echo "$RESPONSE" | jq -r '.story.content')

SCENES_RESPONSE=$(curl -s -X POST "http://localhost:8787/api/simple/tasks/$TASK_ID/scenes" \
  -H "Content-Type: application/json" \
  -d "{\"storyContent\": $(echo "$STORY_CONTENT" | jq -Rs .)}")

SCENE_COUNT=$(echo "$SCENES_RESPONSE" | jq -r '.scenes | length')

if [ "$SCENE_COUNT" = "null" ] || [ "$SCENE_COUNT" = "0" ]; then
  echo "❌ 分镜生成失败"
  echo "$SCENES_RESPONSE" | jq .
  exit 1
fi

echo "✅ 分镜生成成功！"
echo "   分镜数量: $SCENE_COUNT"
echo ""

# 显示前3个分镜
echo "前3个分镜预览:"
echo "$SCENES_RESPONSE" | jq -r '.scenes[:3] | .[] | "  场景\(.sceneNumber): \(.description[:50])..."'
echo ""

echo "========================================="
echo "  ✅ 完整流程测试成功！"
echo "========================================="
echo ""
echo "任务ID: $TASK_ID"
echo "故事字数: $WORD_COUNT"
echo "分镜数量: $SCENE_COUNT"
echo ""
echo "下一步: 生成图片（待实现）"
