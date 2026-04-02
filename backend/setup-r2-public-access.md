# 配置R2公开访问

## 方法1：使用R2.dev子域名（最简单）

1. 访问 Cloudflare Dashboard
2. 进入 R2 → 选择你的 bucket (story-images)
3. 点击 "Settings" 标签
4. 找到 "Public Access" 部分
5. 点击 "Allow Access" 或 "Connect Domain"
6. 选择 "R2.dev subdomain"
7. 会生成一个类似这样的URL：`https://pub-xxxxx.r2.dev`

你的图片URL就是：`https://pub-xxxxx.r2.dev/style-reference.jpeg`

## 方法2：使用自定义域名

1. 在 R2 bucket 设置中点击 "Connect Domain"
2. 输入你的域名（如 `cdn.yourdomain.com`）
3. 按照提示添加 DNS 记录
4. 等待DNS生效

你的图片URL就是：`https://cdn.yourdomain.com/style-reference.jpeg`

## 方法3：通过Workers创建公开访问（临时方案）

如果上面的方法不可用，可以创建一个简单的Worker来代理访问。

## 验证URL是否可访问

配置完成后，在浏览器中访问URL，应该能看到图片。
