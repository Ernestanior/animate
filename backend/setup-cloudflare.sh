#!/bin/bash

# Cloudflare 资源配置脚本
# 自动创建 D1 数据库和 KV Namespace

set -e

echo "========================================="
echo "Cloudflare 资源配置脚本"
echo "========================================="
echo ""

# 检查 wrangler 是否已安装
if ! command -v wrangler &> /dev/null; then
    echo "❌ Wrangler CLI 未安装"
    echo "请运行: npm install -g wrangler"
    exit 1
fi

echo "✅ Wrangler CLI 已安装"
echo ""

# 检查是否已登录
echo "检查 Cloudflare 登录状态..."
if ! wrangler whoami &> /dev/null; then
    echo "❌ 未登录 Cloudflare"
    echo "请运行: wrangler login"
    exit 1
fi

echo "✅ 已登录 Cloudflare"
echo ""

# 创建 D1 数据库
echo "========================================="
echo "步骤 1: 创建 D1 数据库"
echo "========================================="
echo ""

echo "正在创建 D1 数据库 'animate-story-generator-db'..."
D1_OUTPUT=$(wrangler d1 create animate-story-generator-db 2>&1 || true)

if echo "$D1_OUTPUT" | grep -q "database_id"; then
    echo "✅ D1 数据库创建成功"
    echo ""
    echo "$D1_OUTPUT"
    echo ""
    
    # 提取 database_id
    DATABASE_ID=$(echo "$D1_OUTPUT" | grep "database_id" | sed 's/.*database_id = "\(.*\)"/\1/')
    echo "📝 Database ID: $DATABASE_ID"
    echo ""
elif echo "$D1_OUTPUT" | grep -q "already exists"; then
    echo "ℹ️  D1 数据库已存在"
    echo ""
else
    echo "❌ 创建 D1 数据库失败"
    echo "$D1_OUTPUT"
    exit 1
fi

# 创建 KV Namespace
echo "========================================="
echo "步骤 2: 创建 KV Namespace"
echo "========================================="
echo ""

echo "正在创建 KV Namespace 'animate-CACHE'..."
KV_OUTPUT=$(wrangler kv namespace create animate-CACHE 2>&1 || true)

if echo "$KV_OUTPUT" | grep -q "id ="; then
    echo "✅ KV Namespace 创建成功"
    echo ""
    echo "$KV_OUTPUT"
    echo ""
    
    # 提取 KV ID
    KV_ID=$(echo "$KV_OUTPUT" | grep "id =" | sed 's/.*id = "\(.*\)".*/\1/')
    echo "📝 KV ID: $KV_ID"
    echo ""
elif echo "$KV_OUTPUT" | grep -q "already exists"; then
    echo "ℹ️  KV Namespace 已存在"
    echo ""
else
    echo "❌ 创建 KV Namespace 失败"
    echo "$KV_OUTPUT"
    exit 1
fi

# 运行数据库迁移
echo "========================================="
echo "步骤 3: 运行数据库迁移"
echo "========================================="
echo ""

echo "正在运行本地数据库迁移..."
if wrangler d1 migrations apply animate-story-generator-db --local; then
    echo "✅ 本地数据库迁移成功"
    echo ""
else
    echo "⚠️  本地数据库迁移失败（可能已经运行过）"
    echo ""
fi

# 提示用户更新 wrangler.toml
echo "========================================="
echo "下一步操作"
echo "========================================="
echo ""
echo "1. 更新 wrangler.toml 文件："
echo ""
if [ ! -z "$DATABASE_ID" ]; then
    echo "   [[d1_databases]]"
    echo "   binding = \"DB\""
    echo "   database_name = \"story-generator-db\""
    echo "   database_id = \"$DATABASE_ID\""
    echo ""
fi
if [ ! -z "$KV_ID" ]; then
    echo "   [[kv_namespaces]]"
    echo "   binding = \"CACHE\""
    echo "   id = \"$KV_ID\""
    echo ""
fi

echo "2. 设置环境变量（Secrets）："
echo ""
echo "   wrangler secret put LLM_PROVIDER"
echo "   wrangler secret put LLM_API_KEY"
echo "   wrangler secret put LLM_API_BASE_URL"
echo "   wrangler secret put LLM_MODEL"
echo "   wrangler secret put JIMENG_API_KEY"
echo "   wrangler secret put JIMENG_API_BASE_URL"
echo ""

echo "3. 启动本地开发服务器："
echo ""
echo "   npm run dev"
echo ""

echo "4. 部署到 Cloudflare："
echo ""
echo "   wrangler deploy"
echo ""

echo "========================================="
echo "配置完成！"
echo "========================================="
echo ""
echo "详细文档请查看: CLOUDFLARE_SETUP.md"
