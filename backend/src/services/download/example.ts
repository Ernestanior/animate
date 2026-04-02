/**
 * Download Service Usage Examples
 */

import { DownloadService, DownloadError } from './index';
import { drizzle } from 'drizzle-orm/d1';

/**
 * Example 1: Create ZIP archive for download
 */
export async function exampleCreateZipArchive(env: any, taskId: string) {
  const db = drizzle(env.DB);
  const downloadService = new DownloadService(db);

  try {
    console.log(`Creating ZIP archive for task ${taskId}...`);
    
    const zipData = await downloadService.createZipArchive(taskId);
    
    console.log(`ZIP archive created successfully, size: ${zipData.length} bytes`);
    
    // Return as HTTP response
    return new Response(zipData, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="story_images_${taskId}.zip"`,
        'Content-Length': zipData.length.toString(),
      },
    });
  } catch (error) {
    if (error instanceof DownloadError) {
      console.error(`Download error [${error.code}]:`, error.message);
      return new Response(
        JSON.stringify({
          error: error.code,
          message: error.message,
          retryable: error.retryable,
        }),
        {
          status: error.statusCode,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }
    throw error;
  }
}

/**
 * Example 2: Download single image
 */
export async function exampleDownloadSingleImage(
  env: any,
  taskId: string,
  sceneNumber: number
) {
  const db = drizzle(env.DB);
  const downloadService = new DownloadService(db);

  try {
    console.log(`Downloading image for scene ${sceneNumber}...`);
    
    const imageData = await downloadService.getSingleImage(taskId, sceneNumber);
    
    console.log(`Image downloaded successfully, size: ${imageData.length} bytes`);
    
    // Return as HTTP response
    return new Response(imageData, {
      headers: {
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="scene_${String(sceneNumber).padStart(2, '0')}.png"`,
        'Content-Length': imageData.length.toString(),
        'Cache-Control': 'public, max-age=31536000', // Cache for 1 year
      },
    });
  } catch (error) {
    if (error instanceof DownloadError) {
      console.error(`Download error [${error.code}]:`, error.message);
      return new Response(
        JSON.stringify({
          error: error.code,
          message: error.message,
          retryable: error.retryable,
        }),
        {
          status: error.statusCode,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }
    throw error;
  }
}

/**
 * Example 3: Handle download with error recovery
 */
export async function exampleDownloadWithRetry(
  env: any,
  taskId: string,
  maxRetries: number = 3
) {
  const db = drizzle(env.DB);
  const downloadService = new DownloadService(db);

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Download attempt ${attempt}/${maxRetries}...`);
      
      const zipData = await downloadService.createZipArchive(taskId);
      
      console.log('Download successful!');
      return new Response(zipData, {
        headers: {
          'Content-Type': 'application/zip',
          'Content-Disposition': `attachment; filename="story_images_${taskId}.zip"`,
        },
      });
    } catch (error) {
      lastError = error as Error;
      
      if (error instanceof DownloadError && !error.retryable) {
        // Non-retryable error, fail immediately
        console.error('Non-retryable error:', error.message);
        break;
      }
      
      if (attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000; // Exponential backoff
        console.log(`Retrying in ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  // All retries failed
  console.error('All download attempts failed:', lastError);
  return new Response(
    JSON.stringify({
      error: 'DOWNLOAD_FAILED',
      message: 'Failed to download after multiple attempts',
      details: lastError?.message,
    }),
    {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    }
  );
}

/**
 * Example 4: Stream download for large files (future enhancement)
 */
export async function exampleStreamDownload(env: any, taskId: string) {
  // Note: This is a placeholder for future streaming implementation
  // Current implementation loads entire ZIP in memory
  
  console.log('Streaming download not yet implemented');
  console.log('Using standard download method...');
  
  return exampleCreateZipArchive(env, taskId);
}
