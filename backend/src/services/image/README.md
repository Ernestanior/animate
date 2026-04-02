# Image Generation Service

This service handles image generation for story scenes using Jimeng AI API.

## Components

### JimengAPIClient

Low-level client for interacting with Jimeng AI API.

**Features:**
- Generate image requests
- Check task status
- Wait for completion with polling
- Automatic retry with exponential backoff
- Timeout handling

**Configuration:**
```typescript
const client = new JimengAPIClient({
  apiKey: env.JIMENG_API_KEY,
  baseUrl: env.JIMENG_API_BASE_URL,
  timeout: 60000, // 60 seconds
  maxRetries: 3,
});
```

### ImageGenerationService

High-level service for generating images for story scenes.

**Features:**
- Single image generation
- Image sequence generation with character consistency
- Reference image support (first image used as reference for subsequent images)
- Reference strength: 0.5-0.7
- Image size: 1024x768
- Cartoon style
- Comprehensive negative prompts
- Retry mechanism (up to 3 times with exponential backoff)
- Partial failure tolerance (continues generating other scenes if one fails)
- Database logging and error tracking

**Usage:**

```typescript
import { ImageGenerationService } from './services/image';

const service = new ImageGenerationService(env);

// Generate single image
const image = await service.generateImage(scene, {
  characterDescription: '一个穿着蓝色衣服的小农夫...',
  styleDescription: '温馨卡通风格，色彩明亮柔和',
  referenceImageUrl: 'https://example.com/reference.png', // Optional
  referenceStrength: 0.6, // Optional, 0.5-0.7
});

// Generate image sequence
const result = await service.generateImageSequence(
  sceneScript,
  taskId,
  (progress, currentScene) => {
    console.log(`Progress: ${progress}%, Scene: ${currentScene}`);
  }
);

console.log(`Success rate: ${result.successRate * 100}%`);
console.log(`Successful: ${result.successful.length}`);
console.log(`Failed: ${result.failed.length}`);
```

## Image Generation Parameters

### Prompt Construction

The prompt is built from:
1. Character description (for consistency)
2. Style description (for visual consistency)
3. Scene description
4. Character action
5. Focus point

Example:
```
一个穿着蓝色衣服的小农夫，圆圆的脸蛋，大大的眼睛, 温馨卡通风格，色彩明亮柔和, 农田里，小农夫正在给禾苗浇水, 小农夫弯腰浇水，表情专注, 画面重点：禾苗和浇水动作
```

### Negative Prompt

Always includes:
- 角色外观不一致 (inconsistent character appearance)
- 模糊 (blurry)
- 低质量 (low quality)
- 变形 (deformed)
- 扭曲 (distorted)
- 暴力 (violence)
- 恐怖 (horror)
- 不适宜儿童 (inappropriate for children)

### Reference Image Logic

- **First image**: No reference image, pure text-to-image generation
- **Subsequent images**: Use first image as reference with strength 0.5-0.7
- This ensures character consistency across all scenes

### Image Specifications

- **Width**: 1024 pixels
- **Height**: 768 pixels
- **Aspect Ratio**: 4:3
- **Style**: Cartoon
- **Format**: PNG (from Jimeng AI)

## Error Handling

### Retry Strategy

- **Max retries**: 3 attempts
- **Backoff**: Exponential (2^attempt * 1000ms) with random jitter
- **Retryable errors**: Timeout, rate limit, server errors (5xx)
- **Non-retryable errors**: Invalid response, authentication errors

### Partial Failure Tolerance

If a single scene fails after all retries:
- The error is logged
- The scene is marked as failed in the database
- Generation continues for remaining scenes
- Final result includes both successful and failed scenes

### Error Types

```typescript
class ImageGenerationError extends Error {
  code: 'API_ERROR' | 'TIMEOUT' | 'RATE_LIMIT' | 'INVALID_RESPONSE' | 'GENERATION_FAILED';
  statusCode?: number;
  retryable: boolean;
}
```

## Database Integration

### API Logging

All API calls are logged to the `api_logs` table:
- Request payload
- Response payload
- Status code
- Duration
- Error message (if any)

### Scene Status Tracking

Scene status is updated in the `scenes` table:
- `generationStatus`: 'pending' | 'generating' | 'completed' | 'failed'
- `retryCount`: Number of retry attempts
- `errorMessage`: Error details if failed
- `jimengTaskId`: Jimeng AI task ID
- `imageUrl`: Final image URL

## Requirements Validation

This implementation satisfies the following requirements:

- **4.1**: Calls Jimeng API for each scene
- **4.2**: Includes character description in prompt
- **4.3**: Includes style description in prompt
- **4.4**: Uses first image as reference for subsequent images
- **4.5**: Reference strength 0.5-0.7
- **4.6**: Cartoon style parameter
- **4.7**: Negative prompt includes "角色外观不一致"
- **4.8**: Retry up to 3 times on failure
- **5.1**: Same style description for all images
- **5.2**: Negative prompt includes quality keywords
- **5.3**: Same dimensions for all images
- **5.4**: 1024x768 image size
- **9.2**: Automatic retry with exponential backoff
- **9.3**: Partial failure tolerance
- **11.1**: API key authentication
- **11.2**: All required parameters in request
- **11.3**: Reference image parameter for subsequent images
- **11.5**: Image URL verification
- **15.3**: Child-appropriate negative prompts

## Testing

See the test files for comprehensive unit and property-based tests covering:
- Parameter construction
- Reference image logic
- Retry mechanism
- Partial failure handling
- Negative prompt completeness
- Image size consistency
