#!/bin/bash

# 上传风格参考图片到 Cloudflare R2
# 使用方法: ./upload-style-reference.sh

echo "上传风格参考图片到 Cloudflare R2..."

# 检查图片文件是否存在
if [ ! -f "../frontend/public/style-reference.jpeg" ]; then
    echo "错误: 找不到风格参考图片 ../frontend/public/style-reference.jpeg"
    exit 1
fi

# 上传到 R2 (需要先配置 R2 bucket)
# 如果还没有创建 bucket，先运行: npx wrangler r2 bucket create story-images

echo "上传图片到 R2..."
npx wrangler r2 object put story-images/style-reference.jpeg --file=../frontend/public/style-reference.jpeg

echo ""
echo "✅ 上传完成！"
echo ""
echo "接下来的步骤："
echo "1. 获取图片的公开URL（需要配置 R2 的 public access 或使用 custom domain）"
echo "2. 将URL添加到 .dev.vars 文件中："
echo "   STYLE_REFERENCE_URL=https://your-r2-domain.com/style-reference.jpeg"
echo "3. 对于生产环境，使用 wrangler secret 设置："
echo "   npx wrangler secret put STYLE_REFERENCE_URL"
echo ""
