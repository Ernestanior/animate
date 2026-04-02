/**
 * Progress Broadcaster using Durable Objects
 * 
 * Note: Cloudflare Workers doesn't support Socket.IO.
 * This implementation uses Durable Objects with WebSocket API as an alternative.
 * 
 * For production, consider:
 * 1. Using Durable Objects WebSocket (implemented here)
 * 2. Using Server-Sent Events (SSE) for one-way communication
 * 3. Using polling as a fallback
 */

export interface ProgressUpdate {
  taskId: string;
  status: string;
  progress: {
    currentStep: string;
    percentage: number;
    currentImage?: number;
    totalImages?: number;
    message: string;
  };
  timestamp: number;
}

export interface TaskCompletedEvent {
  taskId: string;
  images: Array<{
    sceneNumber: number;
    imageUrl: string;
  }>;
  timestamp: number;
}

export interface TaskErrorEvent {
  taskId: string;
  error: {
    message: string;
    code?: string;
  };
  timestamp: number;
}

/**
 * Durable Object for managing WebSocket connections per task
 */
export class ProgressBroadcaster {
  private state: DurableObjectState;
  private env: any;
  private sessions: Map<WebSocket, string> = new Map(); // WebSocket -> taskId

  constructor(state: DurableObjectState, env: any) {
    this.state = state;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // WebSocket upgrade endpoint
    if (path === '/ws') {
      return this.handleWebSocketUpgrade(request);
    }

    // HTTP endpoints for broadcasting
    if (path === '/broadcast/progress') {
      return this.handleBroadcastProgress(request);
    }

    if (path === '/broadcast/completed') {
      return this.handleBroadcastCompleted(request);
    }

    if (path === '/broadcast/error') {
      return this.handleBroadcastError(request);
    }

    return new Response('Not Found', { status: 404 });
  }

  /**
   * Handle WebSocket upgrade for client connections
   */
  private async handleWebSocketUpgrade(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const taskId = url.searchParams.get('taskId');

    if (!taskId) {
      return new Response('Missing taskId parameter', { status: 400 });
    }

    // Upgrade to WebSocket
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    // Accept the WebSocket connection
    server.accept();

    // Store the session
    this.sessions.set(server, taskId);

    // Handle WebSocket events
    server.addEventListener('message', (event) => {
      console.log('Received message from client:', event.data);
    });

    server.addEventListener('close', () => {
      console.log('Client disconnected');
      this.sessions.delete(server);
    });

    server.addEventListener('error', (event) => {
      console.error('WebSocket error:', event);
      this.sessions.delete(server);
    });

    // Send initial connection confirmation
    server.send(
      JSON.stringify({
        type: 'connected',
        taskId,
        timestamp: Date.now(),
      })
    );

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  /**
   * Broadcast progress update to all clients subscribed to a task
   */
  private async handleBroadcastProgress(request: Request): Promise<Response> {
    const update: ProgressUpdate = await request.json();

    let sentCount = 0;
    for (const [ws, taskId] of this.sessions.entries()) {
      if (taskId === update.taskId) {
        try {
          ws.send(
            JSON.stringify({
              type: 'progress',
              data: update,
            })
          );
          sentCount++;
        } catch (error) {
          console.error('Failed to send progress update:', error);
          this.sessions.delete(ws);
        }
      }
    }

    return new Response(
      JSON.stringify({ sent: sentCount }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  }

  /**
   * Broadcast task completed event
   */
  private async handleBroadcastCompleted(request: Request): Promise<Response> {
    const event: TaskCompletedEvent = await request.json();

    let sentCount = 0;
    for (const [ws, taskId] of this.sessions.entries()) {
      if (taskId === event.taskId) {
        try {
          ws.send(
            JSON.stringify({
              type: 'task_completed',
              data: event,
            })
          );
          sentCount++;
        } catch (error) {
          console.error('Failed to send completed event:', error);
          this.sessions.delete(ws);
        }
      }
    }

    return new Response(
      JSON.stringify({ sent: sentCount }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  }

  /**
   * Broadcast task error event
   */
  private async handleBroadcastError(request: Request): Promise<Response> {
    const event: TaskErrorEvent = await request.json();

    let sentCount = 0;
    for (const [ws, taskId] of this.sessions.entries()) {
      if (taskId === event.taskId) {
        try {
          ws.send(
            JSON.stringify({
              type: 'task_error',
              data: event,
            })
          );
          sentCount++;
        } catch (error) {
          console.error('Failed to send error event:', error);
          this.sessions.delete(ws);
        }
      }
    }

    return new Response(
      JSON.stringify({ sent: sentCount }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  }
}

/**
 * Client for broadcasting progress updates from workers
 */
export class ProgressBroadcastClient {
  private stub: DurableObjectStub;

  constructor(env: any, taskId: string) {
    // Use taskId as the Durable Object ID to ensure all updates for a task
    // go to the same instance
    const id = env.PROGRESS_BROADCASTER.idFromName(taskId);
    this.stub = env.PROGRESS_BROADCASTER.get(id);
  }

  /**
   * Broadcast progress update
   */
  async broadcastProgress(update: ProgressUpdate): Promise<void> {
    try {
      await this.stub.fetch('http://broadcaster/broadcast/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(update),
      });
    } catch (error) {
      console.error('Failed to broadcast progress:', error);
    }
  }

  /**
   * Broadcast task completed event
   */
  async broadcastCompleted(event: TaskCompletedEvent): Promise<void> {
    try {
      await this.stub.fetch('http://broadcaster/broadcast/completed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
      });
    } catch (error) {
      console.error('Failed to broadcast completed event:', error);
    }
  }

  /**
   * Broadcast task error event
   */
  async broadcastError(event: TaskErrorEvent): Promise<void> {
    try {
      await this.stub.fetch('http://broadcaster/broadcast/error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
      });
    } catch (error) {
      console.error('Failed to broadcast error event:', error);
    }
  }
}
