import { Hono } from 'hono';
import { Env } from '../db';
import { ValidationError } from '../middleware/error-handler';

const simpleUpload = new Hono<{ Bindings: Env }>();

/**
 * 将图片转换为 base64 data URL
 * POST /api/simple/upload/reference
 */
simpleUpload.post('/reference', async (c) => {
  try {
    const formData = await c.req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      throw new ValidationError('请选择要上传的图片');
    }

    // 验证文件类型
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      throw new ValidationError('只支持 JPG、PNG、WEBP 格式的图片');
    }

    // 验证文件大小（最大 5MB，因为要转base64）
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      throw new ValidationError('图片大小不能超过 5MB');
    }

    // 转换为 base64
    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    const dataUrl = `data:${file.type};base64,${base64}`;

    console.log(`Reference image converted to base64, size: ${file.size} bytes`);

    return c.json({
      url: dataUrl,
      size: file.size,
      type: file.type,
      message: '参考图片上传成功',
    });
  } catch (error) {
    console.error('Upload failed:', error);
    throw error;
  }
});

export default simpleUpload;
