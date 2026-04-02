# Services Module

This directory contains the core business logic services for the Children Story Video Generator backend.

## Task 4: Story Generation Module

### Task 4.1: LLM API Client ✅

**Location**: `backend/src/services/llm/`

**Files**:
- `types.ts` - Type definitions for LLM service
- `LLMClient.ts` - Main LLM API client implementation
- `index.ts` - Module exports

**Features**:
- ✅ Support for multiple LLM providers (OpenAI, Tongyi Qianwen)
- ✅ Timeout control (30 seconds default)
- ✅ Automatic retry mechanism with exponential backoff (max 3 retries)
- ✅ Comprehensive error handling with error codes
- ✅ Uses native `fetch` API for Cloudflare Workers compatibility

**Usage Example**:
```typescript
import { LLMClient } from './services/llm';

const client = new LLMClient({
  provider: 'openai',
  apiKey: env.LLM_API_KEY,
  baseUrl: env.LLM_API_BASE_URL,
  timeout: 30000,
  maxRetries: 3,
});

const response = await client.generate({
  prompt: 'Write a story about...',
  temperature: 0.7,
  maxTokens: 3000,
});
```

**Error Handling**:
- `TIMEOUT` - Request exceeded timeout limit (retryable)
- `RATE_LIMIT` - API rate limit exceeded (retryable)
- `API_ERROR` - General API error (retryable for 5xx errors)
- `INVALID_RESPONSE` - Invalid response format (not retryable)

### Task 4.2: Story Generation Service ✅

**Location**: `backend/src/services/story/`

**Files**:
- `types.ts` - Type definitions for story generation
- `prompts.ts` - Story generation prompt templates
- `StoryGenerationService.ts` - Main story generation service
- `example.ts` - Usage examples
- `index.ts` - Module exports

**Features**:
- ✅ Generate children's stories (1000-2000 words)
- ✅ Structured prompt template with child-appropriate requirements
- ✅ Word count validation
- ✅ API call logging to database (apiLogs table)
- ✅ Comprehensive error handling
- ✅ Chinese word counting support

**Usage Example**:
```typescript
import { StoryGenerationService } from './services/story';

const service = new StoryGenerationService(env);

const story = await service.generateStory({
  theme: '拔苗助长的成语故事',
}, taskId);

console.log(`Generated story: ${story.wordCount} words`);
```

**Prompt Template**:
The service uses a carefully crafted prompt that ensures:
1. Story length: 1000-2000 words
2. Simple language suitable for 3-8 year old children
3. Complete plot structure (beginning, development, climax, ending)
4. Clear educational meaning or moral lesson
5. Vivid descriptions suitable for scene splitting
6. Age-appropriate content (no violence, horror, etc.)

**Validation**:
- Word count must be between 1000-2000 characters (Chinese)
- Content must be non-empty
- API response must be valid

**Database Logging**:
All API calls are logged to the `apiLogs` table with:
- Task ID (if provided)
- Service name ('llm')
- Request payload (theme, prompt)
- Response payload (content, word count, usage)
- Status code
- Duration in milliseconds
- Error message (if failed)

## Requirements Mapping

### Task 4.1 Requirements:
- ✅ **Requirement 2.1**: LLM API integration for story generation
- ✅ **Requirement 9.1**: Timeout control (30 seconds)

### Task 4.2 Requirements:
- ✅ **Requirement 2.1**: Story generation from theme
- ✅ **Requirement 2.2**: Story length 1000-2000 words
- ✅ **Requirement 2.3**: Complete plot structure
- ✅ **Requirement 2.4**: Simple language for children
- ✅ **Requirement 2.5**: Educational meaning
- ✅ **Requirement 15.1**: Child-appropriate content specification
- ✅ **Requirement 15.2**: Educational purpose in prompt

## Technical Details

### Cloudflare Workers Compatibility

The implementation is fully compatible with Cloudflare Workers:
- Uses native `fetch` API instead of axios
- No Node.js-specific dependencies
- Works with D1 database via Drizzle ORM
- Proper TypeScript configuration with WebWorker lib

### Error Handling Strategy

1. **Retry Logic**: Exponential backoff for retryable errors
2. **Timeout**: AbortController for request timeout
3. **Logging**: All errors logged to database
4. **User-Friendly**: Clear error messages for debugging

### Performance Considerations

- **Timeout**: 30 seconds to prevent long-running requests
- **Retries**: Max 3 attempts with exponential backoff
- **Logging**: Async logging doesn't block main operation
- **Word Counting**: Efficient character-based counting for Chinese

## Task 8: Download Service Module

### Task 8.1: Download Service ✅

**Location**: `backend/src/services/download/`

**Files**:
- `types.ts` - Type definitions for download service
- `zip-utils.ts` - ZIP file creation utility for Cloudflare Workers
- `DownloadService.ts` - Main download service implementation
- `example.ts` - Usage examples
- `test-zip.ts` - ZIP utility test
- `README.md` - Detailed documentation
- `index.ts` - Module exports

**Features**:
- ✅ Create ZIP archive with all images and narration
- ✅ Download single image by scene number
- ✅ Generate structured narration text file
- ✅ Generate scene description JSON file
- ✅ Images named as `scene_XX.png` format
- ✅ Full Cloudflare Workers compatibility
- ✅ Custom ZIP implementation (no Node.js dependencies)

**Usage Example**:
```typescript
import { DownloadService } from './services/download';

const service = new DownloadService(db);

// Create ZIP archive
const zipData = await service.createZipArchive(taskId);

// Download single image
const imageData = await service.getSingleImage(taskId, sceneNumber);
```

**ZIP File Structure**:
```
story_images.zip
├── scene_01.png          # Scene 1 image
├── scene_02.png          # Scene 2 image
├── ...
├── narration.txt         # Narration text file
└── scenes.json           # Scene descriptions JSON
```

**Error Handling**:
- `TASK_NOT_FOUND` (404) - Task does not exist
- `TASK_NOT_COMPLETED` (400) - Task not yet completed
- `NO_IMAGES` (404) - No images available
- `IMAGE_FETCH_FAILED` (500) - Failed to fetch images
- `ZIP_CREATION_FAILED` (500) - Failed to create ZIP
- `SCENE_NOT_FOUND` (404) - Scene does not exist

**Requirements Mapping**:
- ✅ **Requirement 8.2**: Batch download all images
- ✅ **Requirement 8.3**: ZIP file contains all images
- ✅ **Requirement 8.4**: Generate narration text file
- ✅ **Requirement 8.5**: Generate scene description JSON
- ✅ **Requirement 8.6**: Image naming format and single download

## Next Steps

The following tasks are pending:
- [ ] Task 8.2: Property-based tests (optional, skipped)
- [ ] Task 8.3: Unit tests (optional, skipped)
- [ ] Task 9: API routes implementation
- [ ] Task 10: Backend core functionality verification

## Testing

To test the implementation:

1. Set up environment variables in wrangler.toml or .dev.vars:
```
LLM_API_KEY=your-api-key
LLM_API_PROVIDER=openai
LLM_API_BASE_URL=https://api.openai.com/v1
```

2. Use the example function:
```typescript
import { exampleGenerateStory } from './services/story/example';

// In your worker handler
const story = await exampleGenerateStory(env);
```

3. Check the apiLogs table for detailed call information

## Notes

- The implementation follows the design document specifications
- All code is production-ready with proper error handling
- TypeScript types ensure type safety
- Compatible with Cloudflare Workers environment
- Ready for integration with task queue system
