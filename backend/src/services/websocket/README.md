# WebSocket Progress Broadcasting

## Overview

This module provides real-time progress updates for task generation using Cloudflare Workers Durable Objects with WebSocket API.

**Note**: Cloudflare Workers doesn't support Socket.IO. This implementation uses Durable Objects with native WebSocket API as an alternative.

## Architecture

- **ProgressBroadcaster**: Durable Object that manages WebSocket connections per task
- **ProgressBroadcastClient**: Client for broadcasting updates from workers
- Each task gets its own Durable Object instance (identified by taskId)

## Usage

### Client-Side (Frontend)

Connect to the WebSocket endpoint:

```javascript
const taskId = 'your-task-id';
const ws = new WebSocket(`wss://your-worker.workers.dev/ws/progress?taskId=${taskId}`);

ws.onopen = () => {
  console.log('Connected to progress updates');
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  
  switch (message.type) {
    case 'connected':
      console.log('Connection confirmed:', message);
      break;
      
    case 'progress':
      console.log('Progress update:', message.data);
      // Update UI with progress
      updateProgressBar(message.data.progress.percentage);
      break;
      
    case 'task_completed':
      console.log('Task completed:', message.data);
      // Show completion UI
      showCompletedImages(message.data.images);
      break;
      
    case 'task_error':
      console.log('Task error:', message.data);
      // Show error UI
      showError(message.data.error.message);
      break;
  }
};

ws.onerror = (error) => {
  console.error('WebSocket error:', error);
};

ws.onclose = () => {
  console.log('WebSocket connection closed');
};
```

### Server-Side (Worker)

Broadcasting is automatically handled by the queue processor. To manually broadcast:

```typescript
import { ProgressBroadcastClient } from './services/websocket';

const broadcaster = new ProgressBroadcastClient(env, taskId);

// Broadcast progress
await broadcaster.broadcastProgress({
  taskId,
  status: 'image_generation',
  progress: {
    currentStep: 'image_generation',
    percentage: 50,
    currentImage: 10,
    totalImages: 20,
    message: '正在生成第10张图片...',
  },
  timestamp: Date.now(),
});

// Broadcast completion
await broadcaster.broadcastCompleted({
  taskId,
  images: [
    { sceneNumber: 1, imageUrl: 'https://...' },
    // ...
  ],
  timestamp: Date.now(),
});

// Broadcast error
await broadcaster.broadcastError({
  taskId,
  error: {
    message: '生成失败',
    code: 'GENERATION_FAILED',
  },
  timestamp: Date.now(),
});
```

## Message Types

### Connected
```json
{
  "type": "connected",
  "taskId": "uuid",
  "timestamp": 1234567890
}
```

### Progress Update
```json
{
  "type": "progress",
  "data": {
    "taskId": "uuid",
    "status": "image_generation",
    "progress": {
      "currentStep": "image_generation",
      "percentage": 50,
      "currentImage": 10,
      "totalImages": 20,
      "message": "正在生成第10张图片..."
    },
    "timestamp": 1234567890
  }
}
```

### Task Completed
```json
{
  "type": "task_completed",
  "data": {
    "taskId": "uuid",
    "images": [
      {
        "sceneNumber": 1,
        "imageUrl": "https://..."
      }
    ],
    "timestamp": 1234567890
  }
}
```

### Task Error
```json
{
  "type": "task_error",
  "data": {
    "taskId": "uuid",
    "error": {
      "message": "生成失败",
      "code": "GENERATION_FAILED"
    },
    "timestamp": 1234567890
  }
}
```

## Fallback Options

If WebSocket is not available or not working:

### 1. Polling (Recommended Fallback)

```javascript
async function pollTaskStatus(taskId) {
  const response = await fetch(`/api/tasks/${taskId}`);
  const status = await response.json();
  
  if (status.status === 'completed' || status.status === 'failed') {
    return status;
  }
  
  // Poll every 2 seconds
  await new Promise(resolve => setTimeout(resolve, 2000));
  return pollTaskStatus(taskId);
}
```

### 2. Server-Sent Events (SSE)

Could be implemented as an alternative to WebSocket:

```typescript
// Server
app.get('/api/tasks/:taskId/events', async (c) => {
  // Return SSE stream
});

// Client
const eventSource = new EventSource(`/api/tasks/${taskId}/events`);
eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  // Handle update
};
```

## Configuration

Add to `wrangler.toml`:

```toml
[[durable_objects.bindings]]
name = "PROGRESS_BROADCASTER"
class_name = "ProgressBroadcaster"
script_name = "children-story-backend"
```

## Limitations

- WebSocket connections are limited by Cloudflare Workers limits
- Each Durable Object can handle multiple WebSocket connections
- Connections may be closed after 10 minutes of inactivity (Cloudflare limit)
- Reconnection logic should be implemented on the client side

## Testing

Test WebSocket connection:

```bash
# Using wscat
wscat -c "wss://your-worker.workers.dev/ws/progress?taskId=test-task-id"

# Using curl (for HTTP endpoints)
curl -X POST https://your-worker.workers.dev/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"theme":"测试主题","sceneCount":20}'
```
