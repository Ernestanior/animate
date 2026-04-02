# API Reference - Children Story Video Generator

## Base URL
```
Development: http://localhost:8787
Production: https://your-worker.workers.dev
```

## Authentication
Currently using header-based user identification:
```
x-user-id: <user-id>
```

## Rate Limiting
- Task creation: 5 requests per hour per user
- Rate limit headers included in responses:
  - `X-RateLimit-Limit`: Maximum requests allowed
  - `X-RateLimit-Remaining`: Remaining requests
  - `X-RateLimit-Reset`: Reset time (ISO 8601)

---

## Endpoints

### System Endpoints

#### GET /
Get system information

**Response**
```json
{
  "name": "Children Story Video Generator API",
  "version": "2.0.0",
  "description": "Cloudflare Workers backend with D1, KV, and Durable Objects",
  "stack": {
    "runtime": "Cloudflare Workers",
    "database": "D1 (SQLite)",
    "cache": "KV",
    "queue": "Durable Objects",
    "framework": "Hono",
    "orm": "Drizzle"
  },
  "endpoints": {
    "info": "/",
    "health": "/health",
    "verify": "/verify",
    "api": "/api/*"
  }
}
```

#### GET /health
Health check for all system components

**Response (200 OK - Healthy)**
```json
{
  "status": "healthy",
  "checks": {
    "database": true,
    "cache": true,
    "queue": true
  },
  "timestamp": "2024-01-15T10:00:00.000Z"
}
```

**Response (503 Service Unavailable - Unhealthy)**
```json
{
  "status": "unhealthy",
  "checks": {
    "database": true,
    "cache": false,
    "queue": true
  },
  "timestamp": "2024-01-15T10:00:00.000Z",
  "errors": [
    "Cache error: Connection timeout"
  ]
}
```

#### GET /verify
Verify system setup and configuration

**Response (200 OK)**
```json
{
  "success": true,
  "results": [
    {
      "component": "database",
      "success": true,
      "message": "Database connection successful"
    },
    {
      "component": "cache",
      "success": true,
      "message": "KV namespace accessible"
    },
    {
      "component": "queue",
      "success": true,
      "message": "Durable Object queue operational"
    }
  ],
  "timestamp": "2024-01-15T10:00:00.000Z"
}
```

---

### Task Management Endpoints

#### POST /api/tasks
Create a new story generation task

**Rate Limit**: 5 requests per hour per user

**Request Headers**
```
Content-Type: application/json
x-user-id: user-123 (optional, defaults to "anonymous")
```

**Request Body**
```json
{
  "theme": "拔苗助长的成语故事",
  "sceneCount": 20,
  "style": "温馨卡通风格"
}
```

**Request Body Parameters**
- `theme` (string, required): Story theme, 1-200 characters
- `sceneCount` (number, optional): Number of scenes, 15-30, default: 20
- `style` (string, optional): Image style, default: "温馨卡通风格"

**Response (201 Created)**
```json
{
  "taskId": "550e8400-e29b-41d4-a716-446655440000",
  "jobId": "job-123",
  "status": "pending",
  "message": "任务已创建，正在处理中"
}
```

**Error Responses**

400 Bad Request - Validation Error
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "主题不能为空",
    "retryable": false
  }
}
```

429 Too Many Requests - Rate Limit Exceeded
```json
{
  "error": {
    "code": "RATE_LIMIT_ERROR",
    "message": "每小时最多创建5个任务",
    "retryable": true
  }
}
```

503 Service Unavailable - Queue Full
```json
{
  "error": {
    "code": "QUEUE_ERROR",
    "message": "系统繁忙，请稍后重试",
    "retryable": true
  }
}
```

---

#### GET /api/tasks/:taskId
Get task status and progress

**Path Parameters**
- `taskId` (string, required): Task ID returned from POST /api/tasks

**Response (200 OK)**
```json
{
  "taskId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "image_generation",
  "progress": {
    "currentStep": "image_generation",
    "currentImage": 8,
    "totalImages": 20,
    "percentage": 40,
    "message": "正在生成第8张图片..."
  },
  "story": {
    "content": "很久很久以前...",
    "wordCount": 1523
  },
  "sceneScript": {
    "characterDescription": "一个穿着蓝色衣服的小农夫...",
    "styleDescription": "温馨卡通风格，色彩明亮柔和",
    "scenes": [...]
  },
  "images": [
    {
      "sceneNumber": 1,
      "imageUrl": "https://cdn.example.com/images/...",
      "generatedAt": "2024-01-15T10:30:00Z"
    }
  ]
}
```

**Status Values**
- `pending`: Task queued, waiting to start
- `story_generation`: Generating story content
- `scene_splitting`: Splitting story into scenes
- `image_generation`: Generating images
- `completed`: All images generated successfully
- `failed`: Task failed
- `timeout`: Task exceeded time limit

**Error Responses**

404 Not Found
```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "任务不存在",
    "retryable": false
  }
}
```

---

#### GET /api/tasks
Get task history

**Query Parameters**
- `limit` (number, optional): Number of tasks to return, default: 20
- `offset` (number, optional): Offset for pagination, default: 0

**Response (200 OK)**
```json
{
  "tasks": [
    {
      "taskId": "550e8400-e29b-41d4-a716-446655440000",
      "theme": "拔苗助长的成语故事",
      "status": "completed",
      "createdAt": "2024-01-15T10:00:00Z",
      "imageCount": 20
    }
  ],
  "total": 45,
  "limit": 20,
  "offset": 0
}
```

---

#### POST /api/tasks/:taskId/retry
Retry failed scenes

**Path Parameters**
- `taskId` (string, required): Task ID

**Request Body**
```json
{
  "sceneNumbers": [5, 12]
}
```

**Request Body Parameters**
- `sceneNumbers` (array of numbers, required): Scene numbers to retry

**Response (200 OK)**
```json
{
  "message": "重试任务已创建",
  "taskId": "550e8400-e29b-41d4-a716-446655440000",
  "retryingScenes": [5, 12]
}
```

**Error Responses**

400 Bad Request
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "sceneNumbers必须是非空数组",
    "retryable": false
  }
}
```

---

## Error Response Format

All error responses follow this structure:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "retryable": true/false,
    "requestId": "optional-request-id"
  }
}
```

### Error Codes

| Code | Status | Description | Retryable |
|------|--------|-------------|-----------|
| `VALIDATION_ERROR` | 400 | Invalid input data | No |
| `RATE_LIMIT_ERROR` | 429 | Rate limit exceeded | Yes (after waiting) |
| `NOT_FOUND` | 404 | Resource not found | No |
| `QUEUE_ERROR` | 503 | Queue is full | Yes |
| `INTERNAL_ERROR` | 500 | Internal server error | No |
| `HTTP_ERROR` | varies | Generic HTTP error | No |

---

## Examples

### Create a Task (cURL)
```bash
curl -X POST https://your-worker.workers.dev/api/tasks \
  -H "Content-Type: application/json" \
  -H "x-user-id: user-123" \
  -d '{
    "theme": "拔苗助长的成语故事",
    "sceneCount": 20,
    "style": "温馨卡通风格"
  }'
```

### Get Task Status (cURL)
```bash
curl https://your-worker.workers.dev/api/tasks/550e8400-e29b-41d4-a716-446655440000 \
  -H "x-user-id: user-123"
```

### Get Task History (cURL)
```bash
curl "https://your-worker.workers.dev/api/tasks?limit=10&offset=0" \
  -H "x-user-id: user-123"
```

### Retry Failed Scenes (cURL)
```bash
curl -X POST https://your-worker.workers.dev/api/tasks/550e8400-e29b-41d4-a716-446655440000/retry \
  -H "Content-Type: application/json" \
  -H "x-user-id: user-123" \
  -d '{
    "sceneNumbers": [5, 12]
  }'
```

---

## Development

### Running Locally
```bash
cd backend
npm install
npm run dev
```

The API will be available at `http://localhost:8787`

### Testing Health Check
```bash
curl http://localhost:8787/health
```

### Deploying
```bash
npm run deploy
```

---

## Notes

1. **User Identification**: Currently using `x-user-id` header. In production, implement proper authentication.

2. **Rate Limiting**: Uses Cloudflare KV for distributed rate limiting. Resets every hour.

3. **Queue Capacity**: Maximum 10 concurrent tasks. Additional tasks will be queued.

4. **Task Timeout**: Tasks that run longer than 20 minutes will be marked as timeout.

5. **Data Retention**: Task history is retained for at least 30 days.

6. **CORS**: Configured to allow all origins (`*`). Restrict in production.
