import { Hono } from 'hono';
import { Env } from '../db';
import { ValidationError } from '../middleware/error-handler';
import { ImageGenerationService } from '../services/image/ImageGenerationService';
import { CharacterMatcher } from '../services/image/CharacterMatcher';

const simpleImages = new Hono<{ Bindings: Env }>();

// 存储每个会话的第一张图片URL（用作风格参考）
// Key: sessionId, Value: first image URL
const firstImageCache = new Map<string, string>();

/**
 * 独立的图片生成API
 * POST /api/simple/images
 */
simpleImages.post('/', async (c) => {
  const body = await c.req.json();
  const {
    sceneNumber,
    description,
    characterAction,
    focus,
    characterDescription,
    styleDescription,
    sessionId,
    firstImageUrl,
    seed,
    referenceImages, // 用户上传的参考图片URLs（可能是base64 data URLs）
  } = body;

  if (!description || typeof description !== 'string') {
    throw new ValidationError('场景描述不能为空');
  }

  try {
    const imageService = new ImageGenerationService(c.env);
    const characterMatcher = new CharacterMatcher();

    // 构建scene对象
    const scene = {
      sceneNumber: sceneNumber || 1,
      description,
      characterAction: characterAction || '',
      focus: focus || '',
      narrationText: '', // 图片生成不需要旁白
    };

    // 从场景描述中提取角色名字
    const matchedCharacters = characterMatcher.matchCharacters(
      scene.description,
      scene.characterAction
    );

    console.log(`Scene ${scene.sceneNumber} - Matched: ${matchedCharacters.map(c => c.name).join(', ') || 'none'}`);

    // 构建context对象 - 使用英文风格描述避免生成中文文字
    // 暂时禁用参考图功能，先确保基本生成正常
    const context = {
      characterDescription: characterDescription || '',
      styleDescription: styleDescription || 'simple 2D cartoon style, bright soft colors, clean lines, flat design, warm and cute, suitable for children',
      referenceImageUrl: undefined, // 暂时禁用
      referenceImageUrls: undefined, // 暂时禁用
      referenceStrength: undefined,
      seed: seed || undefined, // 使用固定种子保持一致性
    };

    console.log(`Generating image for scene ${scene.sceneNumber} with seed: ${seed || 'random'}`);

    const result = await imageService.generateImage(scene, context);

    return c.json({
      sceneNumber: scene.sceneNumber,
      imageUrl: result.imageUrl,
      status: 'completed',
      message: '图片生成完成',
    });
  } catch (error) {
    console.error('Image generation failed:', error);
    console.error('Error details:', {
      sceneNumber,
      hasFirstImageUrl: !!firstImageUrl,
      firstImageUrl,
      errorMessage: error instanceof Error ? error.message : String(error),
      errorStack: error instanceof Error ? error.stack : undefined,
    });
    throw error;
  }
});

export default simpleImages;
