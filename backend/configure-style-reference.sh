#!/bin/bash

echo "🎨 配置风格参考图片访问"
echo "================================"
echo ""

# 检查图片是否存在
if [ ! -f "../frontend/public/style-reference.jpeg" ]; then
    echo "❌ 错误: 找不到风格参考图片"
    exit 1
fi

echo "✅ 找到风格参考图片"
echo ""

# 选择配置方式
echo "请选择配置方式："
echo "1. 部署R2公开访问Worker（推荐，最快）"
echo "2. 手动配置R2公开域名（需要在Dashboard操作）"
echo "3. 使用其他图片托管服务"
echo ""
read -p "请输入选项 (1-3): " choice

case $choice in
  1)
    echo ""
    echo "📦 部署R2公开访问Worker..."
    echo ""
    
    # 部署Worker
    npx wrangler deploy r2-public-worker.js --config wrangler-r2-public.toml
    
    if [ $? -eq 0 ]; then
      echo ""
      echo "✅ Worker部署成功！"
      echo ""
      echo "你的图片URL是："
      echo "https://r2-public-access.<your-account>.workers.dev/style-reference.jpeg"
      echo ""
      echo "请将上面的URL（替换<your-account>为你的实际账户名）复制到 .dev.vars 文件中："
      echo "STYLE_REFERENCE_URL=https://r2-public-access.<your-account>.workers.dev/style-reference.jpeg"
      echo ""
      echo "你可以在浏览器中访问这个URL来验证图片是否可访问。"
    else
      echo ""
      echo "❌ Worker部署失败，请检查错误信息"
    fi
    ;;
    
  2)
    echo ""
    echo "📋 手动配置R2公开域名的步骤："
    echo ""
    echo "1. 访问 Cloudflare Dashboard"
    echo "2. 进入 R2 → story-images bucket"
    echo "3. 点击 Settings 标签"
    echo "4. 在 Public Access 部分点击 'Allow Access'"
    echo "5. 选择 'R2.dev subdomain'"
    echo "6. 复制生成的URL（格式：https://pub-xxxxx.r2.dev）"
    echo "7. 你的图片URL是：https://pub-xxxxx.r2.dev/style-reference.jpeg"
    echo ""
    echo "配置完成后，将URL添加到 .dev.vars 文件："
    echo "STYLE_REFERENCE_URL=https://pub-xxxxx.r2.dev/style-reference.jpeg"
    ;;
    
  3)
    echo ""
    echo "📤 使用其他图片托管服务："
    echo ""
    echo "1. 将 ../frontend/public/style-reference.jpeg 上传到你选择的服务"
    echo "2. 获取图片的公开URL"
    echo "3. 将URL添加到 .dev.vars 文件："
    echo "   STYLE_REFERENCE_URL=<your-image-url>"
    echo ""
    echo "推荐的图片托管服务："
    echo "- Cloudflare Images"
    echo "- imgur"
    echo "- imgbb"
    ;;
    
  *)
    echo "❌ 无效的选项"
    exit 1
    ;;
esac

echo ""
echo "================================"
echo "配置完成后，记得重启后端服务！"
echo "cd backend && npm run dev"
