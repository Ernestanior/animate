/**
 * Simple test for ZIP utility
 * Run this to verify ZIP creation works correctly
 */

import { createZipArchive } from './zip-utils';

/**
 * Test ZIP creation with sample data
 */
export function testZipCreation() {
  const encoder = new TextEncoder();

  // Create test entries
  const entries = [
    {
      filename: 'scene_01.png',
      content: encoder.encode('fake image data 1'),
      timestamp: new Date(),
    },
    {
      filename: 'scene_02.png',
      content: encoder.encode('fake image data 2'),
      timestamp: new Date(),
    },
    {
      filename: 'narration.txt',
      content: encoder.encode('# 旁白文案\n\n## 场景 1\n\n这是测试文案。\n'),
      timestamp: new Date(),
    },
    {
      filename: 'scenes.json',
      content: encoder.encode(
        JSON.stringify(
          [
            {
              sceneNumber: 1,
              description: 'Test scene',
              narrationText: 'Test narration',
            },
          ],
          null,
          2
        )
      ),
      timestamp: new Date(),
    },
  ];

  console.log('Creating ZIP archive with', entries.length, 'files...');

  try {
    const zipData = createZipArchive(entries);
    console.log('✅ ZIP created successfully!');
    console.log('   Size:', zipData.length, 'bytes');
    console.log('   First 4 bytes (should be PK signature):', Array.from(zipData.slice(0, 4)));

    // Verify ZIP signature
    if (zipData[0] === 0x50 && zipData[1] === 0x4b) {
      console.log('✅ ZIP signature verified (PK)');
    } else {
      console.error('❌ Invalid ZIP signature');
    }

    return zipData;
  } catch (error) {
    console.error('❌ ZIP creation failed:', error);
    throw error;
  }
}

// Run test if executed directly
if (typeof module !== 'undefined' && require.main === module) {
  testZipCreation();
}
