/**
 * R2 Public Access Worker
 * 这个Worker提供对R2 bucket中style-reference.jpeg的公开访问
 * 
 * 部署方法：
 * 1. npx wrangler deploy r2-public-worker.js --name r2-public-access
 * 2. 在 wrangler.toml 中添加 R2 binding
 * 3. 访问 https://r2-public-access.your-account.workers.dev/style-reference.jpeg
 */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const key = url.pathname.slice(1); // 移除开头的 /

    // 只允许访问 style-reference.jpeg
    if (key !== 'style-reference.jpeg') {
      return new Response('Not Found', { status: 404 });
    }

    try {
      // 从 R2 获取对象
      const object = await env.STYLE_IMAGES.get(key);

      if (object === null) {
        return new Response('Object Not Found', { status: 404 });
      }

      // 返回图片
      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set('etag', object.httpEtag);
      headers.set('cache-control', 'public, max-age=31536000'); // 缓存1年

      return new Response(object.body, {
        headers,
      });
    } catch (error) {
      return new Response('Error: ' + error.message, { status: 500 });
    }
  },
};
