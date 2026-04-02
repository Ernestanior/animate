/**
 * Scene Splitter Service Usage Example
 * 
 * This example demonstrates how to use the SceneSplitterService
 * to split a story into structured scene scripts.
 */

import { SceneSplitterService } from './SceneSplitterService';
import type { Env } from '../../db';

/**
 * Example: Split a story into scenes
 */
export async function exampleSplitStory(env: Env) {
  // Initialize service
  const sceneSplitterService = new SceneSplitterService(env);

  // Example story content
  const storyContent = `
很久很久以前，有一个农夫种了一些禾苗。他每天都去田里看禾苗，希望它们快快长大。

可是禾苗长得很慢，农夫等得很着急。他想："怎样才能让禾苗长得快一点呢？"

有一天，农夫想到了一个"好办法"。他来到田里，把每一棵禾苗都往上拔高了一些。

农夫累得满头大汗，但他很高兴地想："今天我帮禾苗长高了不少！"

第二天，农夫兴冲冲地来到田里，想看看禾苗长得怎么样了。可是他发现，所有的禾苗都枯萎了。

农夫这才明白，禾苗的生长需要时间，不能急于求成。拔苗助长，反而害了禾苗。

从此以后，农夫学会了耐心等待，让禾苗自然生长。
  `.trim();

  try {
    // Split story into 20 scenes
    const sceneScript = await sceneSplitterService.splitIntoScenes({
      storyContent,
      targetSceneCount: 20,
    });

    console.log('Scene Script Generated:');
    console.log('======================');
    console.log(`Character: ${sceneScript.characterDescription}`);
    console.log(`Style: ${sceneScript.styleDescription}`);
    console.log(`Total Scenes: ${sceneScript.scenes.length}`);
    console.log('');

    // Display first 3 scenes
    sceneScript.scenes.slice(0, 3).forEach((scene) => {
      console.log(`Scene ${scene.sceneNumber}:`);
      console.log(`  Description: ${scene.description}`);
      console.log(`  Action: ${scene.characterAction}`);
      console.log(`  Focus: ${scene.focus}`);
      console.log(`  Narration: ${scene.narrationText}`);
      console.log('');
    });

    return sceneScript;
  } catch (error) {
    console.error('Failed to split story:', error);
    throw error;
  }
}

/**
 * Example: Validate scene script structure
 */
export function exampleValidateSceneScript() {
  // Example of a valid scene script structure
  const validSceneScript = {
    characterDescription: '一个穿着蓝色衣服的小农夫，戴着草帽，脸上总是带着笑容',
    styleDescription: '温馨卡通风格，色彩明亮柔和，适合儿童观看',
    scenes: [
      {
        sceneNumber: 1,
        description: '在一片绿油油的田野里，小农夫正在播种禾苗',
        characterAction: '小农夫弯着腰，小心翼翼地把种子放进土里',
        focus: '小农夫认真播种的动作和表情',
        narrationText: '很久很久以前，有一个勤劳的小农夫。他在田里种下了许多禾苗的种子。',
      },
      {
        sceneNumber: 2,
        description: '阳光明媚的早晨，小农夫来到田边查看禾苗',
        characterAction: '小农夫蹲在田边，用手轻轻抚摸刚长出的嫩芽',
        focus: '小小的绿色嫩芽从土里冒出来',
        narrationText: '几天后，禾苗发芽了。小农夫每天都来看望它们，希望它们快快长大。',
      },
    ],
  };

  console.log('Valid Scene Script Example:');
  console.log(JSON.stringify(validSceneScript, null, 2));

  return validSceneScript;
}
