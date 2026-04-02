/**
 * Image Generation Service Usage Examples
 */

import { ImageGenerationService } from './ImageGenerationService';
import { SceneScript } from '../scene/types';
import { Env } from '../../db';

/**
 * Example 1: Generate a single image for a scene
 */
export async function exampleSingleImageGeneration(env: Env) {
  const service = new ImageGenerationService(env);

  const scene = {
    sceneNumber: 1,
    description: '农田里，小农夫正在给禾苗浇水',
    characterAction: '小农夫弯腰浇水，表情专注',
    focus: '禾苗和浇水动作',
    narrationText: '从前有个小农夫，他种了一片禾苗。每天他都细心地照料它们。',
  };

  const context = {
    characterDescription: '一个穿着蓝色衣服的小农夫，圆圆的脸蛋，大大的眼睛',
    styleDescription: '温馨卡通风格，色彩明亮柔和',
  };

  try {
    const image = await service.generateImage(scene, context, 'task-123');
    console.log('Image generated:', image);
    console.log('Image URL:', image.imageUrl);
    console.log('Jimeng Task ID:', image.jimengTaskId);
  } catch (error) {
    console.error('Failed to generate image:', error);
  }
}

/**
 * Example 2: Generate image sequence with progress tracking
 */
export async function exampleImageSequenceGeneration(env: Env) {
  const service = new ImageGenerationService(env);

  const sceneScript: SceneScript = {
    characterDescription: '一个穿着蓝色衣服的小农夫，圆圆的脸蛋，大大的眼睛',
    styleDescription: '温馨卡通风格，色彩明亮柔和',
    scenes: [
      {
        sceneNumber: 1,
        description: '农田里，小农夫正在给禾苗浇水',
        characterAction: '小农夫弯腰浇水，表情专注',
        focus: '禾苗和浇水动作',
        narrationText: '从前有个小农夫，他种了一片禾苗。每天他都细心地照料它们。',
      },
      {
        sceneNumber: 2,
        description: '小农夫焦急地看着禾苗，觉得它们长得太慢',
        characterAction: '小农夫皱着眉头，双手叉腰',
        focus: '小农夫焦急的表情',
        narrationText: '可是禾苗长得很慢，小农夫等得很着急。',
      },
      {
        sceneNumber: 3,
        description: '小农夫开始用手拔禾苗，想让它们长高',
        characterAction: '小农夫用力拔禾苗，满头大汗',
        focus: '拔禾苗的动作',
        narrationText: '他想了一个办法，把禾苗一棵一棵往上拔，让它们长高一些。',
      },
    ],
  };

  try {
    const result = await service.generateImageSequence(
      sceneScript,
      'task-123',
      (progress, currentScene) => {
        console.log(`Progress: ${progress.toFixed(1)}%, Current scene: ${currentScene}`);
      }
    );

    console.log('\n=== Generation Complete ===');
    console.log(`Total scenes: ${result.totalCount}`);
    console.log(`Successful: ${result.successful.length}`);
    console.log(`Failed: ${result.failed.length}`);
    console.log(`Success rate: ${(result.successRate * 100).toFixed(1)}%`);

    if (result.successful.length > 0) {
      console.log('\n=== Successful Images ===');
      result.successful.forEach((img) => {
        console.log(`Scene ${img.sceneNumber}: ${img.imageUrl}`);
      });
    }

    if (result.failed.length > 0) {
      console.log('\n=== Failed Scenes ===');
      result.failed.forEach((failure) => {
        console.log(`Scene ${failure.sceneNumber}: ${failure.error}`);
      });
    }
  } catch (error) {
    console.error('Failed to generate image sequence:', error);
  }
}

/**
 * Example 3: Generate with reference image
 */
export async function exampleWithReferenceImage(env: Env) {
  const service = new ImageGenerationService(env);

  const scene = {
    sceneNumber: 2,
    description: '小农夫焦急地看着禾苗',
    characterAction: '小农夫皱着眉头',
    focus: '小农夫焦急的表情',
    narrationText: '可是禾苗长得很慢。',
  };

  const context = {
    characterDescription: '一个穿着蓝色衣服的小农夫，圆圆的脸蛋，大大的眼睛',
    styleDescription: '温馨卡通风格，色彩明亮柔和',
    referenceImageUrl: 'https://example.com/scene_01.png', // First image as reference
    referenceStrength: 0.6, // 0.5-0.7 range
  };

  try {
    const image = await service.generateImage(scene, context, 'task-123');
    console.log('Image generated with reference:', image);
    console.log('Reference strength:', context.referenceStrength);
  } catch (error) {
    console.error('Failed to generate image with reference:', error);
  }
}

/**
 * Example 4: Handle partial failures
 */
export async function examplePartialFailureHandling(env: Env) {
  const service = new ImageGenerationService(env);

  const sceneScript: SceneScript = {
    characterDescription: '一个穿着蓝色衣服的小农夫',
    styleDescription: '温馨卡通风格',
    scenes: Array.from({ length: 20 }, (_, i) => ({
      sceneNumber: i + 1,
      description: `场景 ${i + 1} 的描述`,
      characterAction: `动作 ${i + 1}`,
      focus: `重点 ${i + 1}`,
      narrationText: `旁白 ${i + 1}`,
    })),
  };

  try {
    const result = await service.generateImageSequence(
      sceneScript,
      'task-123',
      (progress, currentScene) => {
        console.log(`Progress: ${progress.toFixed(1)}%`);
      }
    );

    // Even if some scenes fail, we get results for successful ones
    console.log(`Generated ${result.successful.length} out of ${result.totalCount} images`);

    // Can retry failed scenes separately
    if (result.failed.length > 0) {
      console.log('Failed scenes that can be retried:');
      result.failed.forEach((f) => console.log(`  Scene ${f.sceneNumber}: ${f.error}`));
    }
  } catch (error) {
    console.error('Image sequence generation error:', error);
  }
}

/**
 * Example 5: Verify generated parameters
 */
export function exampleVerifyParameters() {
  // This demonstrates the parameters that will be sent to Jimeng AI

  const scene = {
    sceneNumber: 1,
    description: '农田里，小农夫正在给禾苗浇水',
    characterAction: '小农夫弯腰浇水，表情专注',
    focus: '禾苗和浇水动作',
    narrationText: '从前有个小农夫...',
  };

  const context = {
    characterDescription: '一个穿着蓝色衣服的小农夫，圆圆的脸蛋，大大的眼睛',
    styleDescription: '温馨卡通风格，色彩明亮柔和',
  };

  // Expected parameters
  const expectedParams = {
    prompt:
      '一个穿着蓝色衣服的小农夫，圆圆的脸蛋，大大的眼睛, 温馨卡通风格，色彩明亮柔和, 农田里，小农夫正在给禾苗浇水, 小农夫弯腰浇水，表情专注, 画面重点：禾苗和浇水动作',
    negativePrompt:
      '角色外观不一致, 模糊, 低质量, 变形, 扭曲, 暴力, 恐怖, 不适宜儿童',
    width: 1024,
    height: 768,
    style: 'cartoon',
    // referenceImage: undefined for first image
    // referenceStrength: undefined for first image
  };

  console.log('Expected Jimeng API parameters:');
  console.log(JSON.stringify(expectedParams, null, 2));

  // For second image, would include:
  const expectedParamsWithReference = {
    ...expectedParams,
    referenceImage: 'https://example.com/scene_01.png',
    referenceStrength: 0.6,
  };

  console.log('\nExpected parameters for second image (with reference):');
  console.log(JSON.stringify(expectedParamsWithReference, null, 2));
}
