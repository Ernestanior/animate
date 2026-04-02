/**
 * Download Service
 * Handles ZIP archive creation and single image downloads
 */

import { DrizzleD1Database } from 'drizzle-orm/d1';
import { eq, and } from 'drizzle-orm';
import { generationTasks, scenes } from '../../db/schema';
import { DownloadError, SceneData } from './types';
import { createZipArchive } from './zip-utils';

export class DownloadService {
  constructor(private db: DrizzleD1Database) {}

  /**
   * Create a ZIP archive containing all images and narration text
   * Requirements: 8.2, 8.3, 8.4, 8.5, 8.6
   */
  async createZipArchive(taskId: string): Promise<Uint8Array> {
    // Fetch task and scenes from database
    const task = await this.db
      .select()
      .from(generationTasks)
      .where(eq(generationTasks.id, taskId))
      .get();

    if (!task) {
      throw new DownloadError(
        'Task not found',
        'TASK_NOT_FOUND',
        404,
        false
      );
    }

    if (task.status !== 'completed') {
      throw new DownloadError(
        'Task is not completed yet',
        'TASK_NOT_COMPLETED',
        400,
        true
      );
    }

    const sceneList = await this.db
      .select()
      .from(scenes)
      .where(eq(scenes.taskId, taskId))
      .orderBy(scenes.sceneNumber)
      .all();

    if (sceneList.length === 0) {
      throw new DownloadError(
        'No scenes found for this task',
        'NO_IMAGES',
        404,
        false
      );
    }

    // Filter scenes with completed images
    const completedScenes = sceneList.filter(
      (scene) => scene.generationStatus === 'completed' && scene.imageUrl
    );

    if (completedScenes.length === 0) {
      throw new DownloadError(
        'No completed images found',
        'NO_IMAGES',
        404,
        false
      );
    }

    // Prepare ZIP entries
    const zipEntries: Array<{
      filename: string;
      content: Uint8Array;
      timestamp: Date;
    }> = [];

    // Download and add images to ZIP
    for (const scene of completedScenes) {
      if (!scene.imageUrl) continue;

      try {
        const imageData = await this.fetchImage(scene.imageUrl);
        const filename = `scene_${String(scene.sceneNumber).padStart(2, '0')}.png`;

        zipEntries.push({
          filename,
          content: imageData,
          timestamp: new Date(),
        });
      } catch (error) {
        console.error(
          `Failed to fetch image for scene ${scene.sceneNumber}:`,
          error
        );
        // Continue with other images even if one fails
      }
    }

    if (zipEntries.length === 0) {
      throw new DownloadError(
        'Failed to fetch any images',
        'IMAGE_FETCH_FAILED',
        500,
        true
      );
    }

    // Generate narration text file
    const narrationText = this.generateNarrationFile(completedScenes);
    const encoder = new TextEncoder();
    zipEntries.push({
      filename: 'narration.txt',
      content: encoder.encode(narrationText),
      timestamp: new Date(),
    });

    // Generate scene description JSON file
    const sceneDescriptions = this.generateSceneDescriptionFile(completedScenes);
    zipEntries.push({
      filename: 'scenes.json',
      content: encoder.encode(sceneDescriptions),
      timestamp: new Date(),
    });

    // Create ZIP archive
    try {
      return createZipArchive(zipEntries);
    } catch (error) {
      throw new DownloadError(
        `Failed to create ZIP archive: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'ZIP_CREATION_FAILED',
        500,
        false
      );
    }
  }

  /**
   * Get a single image by scene number
   * Requirements: 8.6
   */
  async getSingleImage(taskId: string, sceneNumber: number): Promise<Uint8Array> {
    const scene = await this.db
      .select()
      .from(scenes)
      .where(
        and(
          eq(scenes.taskId, taskId),
          eq(scenes.sceneNumber, sceneNumber)
        )
      )
      .get();

    if (!scene) {
      throw new DownloadError(
        `Scene ${sceneNumber} not found`,
        'SCENE_NOT_FOUND',
        404,
        false
      );
    }

    if (!scene.imageUrl) {
      throw new DownloadError(
        `Scene ${sceneNumber} has no image`,
        'NO_IMAGES',
        404,
        false
      );
    }

    try {
      return await this.fetchImage(scene.imageUrl);
    } catch (error) {
      throw new DownloadError(
        `Failed to fetch image: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'IMAGE_FETCH_FAILED',
        500,
        true
      );
    }
  }

  /**
   * Fetch image from URL
   */
  private async fetchImage(url: string): Promise<Uint8Array> {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'ChildrenStoryGenerator/1.0',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return new Uint8Array(arrayBuffer);
  }

  /**
   * Generate narration text file in structured format
   * Requirements: 8.4
   */
  private generateNarrationFile(sceneList: SceneData[]): string {
    let content = '# 旁白文案\n\n';
    content += '适用于剪映配音\n\n';
    content += '---\n\n';

    for (const scene of sceneList) {
      content += `## 场景 ${scene.sceneNumber}\n\n`;
      content += `${scene.narrationText}\n\n`;
      content += '---\n\n';
    }

    return content;
  }

  /**
   * Generate scene description JSON file
   * Requirements: 8.5
   */
  private generateSceneDescriptionFile(sceneList: SceneData[]): string {
    const data = sceneList.map((scene) => ({
      sceneNumber: scene.sceneNumber,
      description: scene.description,
      characterAction: scene.characterAction,
      focus: scene.focus,
      narrationText: scene.narrationText,
      imageUrl: scene.imageUrl,
    }));

    return JSON.stringify(data, null, 2);
  }
}
