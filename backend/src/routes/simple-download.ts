import { Hono } from 'hono';
import { Env } from '../db';
import JSZip from 'jszip';

const simpleDownload = new Hono<{ Bindings: Env }>();

/**
 * 下载单张图片
 * GET /api/simple/download/image?url=...
 */
simpleDownload.get('/image', async (c) => {
  const imageUrl = c.req.query('url');
  
  if (!imageUrl) {
    return c.json({ error: '缺少图片URL' }, 400);
  }

  try {
    const response = await fetch(imageUrl);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`);
    }

    const imageData = await response.arrayBuffer();
    const contentType = response.headers.get('content-type') || 'image/jpeg';
    
    return new Response(imageData, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': 'attachment; filename="scene-image.jpg"',
      },
    });
  } catch (error) {
    console.error('Download failed:', error);
    return c.json({ error: '下载失败' }, 500);
  }
});

/**
 * 批量下载图片为ZIP
 * POST /api/simple/download/zip
 * Body: { images: [{ sceneNumber: 1, imageUrl: "..." }] }
 */
simpleDownload.post('/zip', async (c) => {
  const body = await c.req.json();
  const { images } = body;

  if (!images || !Array.isArray(images) || images.length === 0) {
    return c.json({ error: '没有图片可下载' }, 400);
  }

  try {
    const zip = new JSZip();
    
    // 下载所有图片并添加到ZIP
    for (const img of images) {
      try {
        const response = await fetch(img.imageUrl);
        if (response.ok) {
          const imageData = await response.arrayBuffer();
          zip.file(`scene-${String(img.sceneNumber).padStart(2, '0')}.jpg`, imageData);
        }
      } catch (err) {
        console.error(`Failed to download scene ${img.sceneNumber}:`, err);
      }
    }

    // 生成ZIP文件
    const zipData = await zip.generateAsync({ type: 'arraybuffer' });

    return new Response(zipData, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="scenes.zip"',
      },
    });
  } catch (error) {
    console.error('ZIP creation failed:', error);
    return c.json({ error: '打包失败' }, 500);
  }
});

export default simpleDownload;
