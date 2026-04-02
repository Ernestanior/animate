// Type declarations for Cloudflare Workers
declare global {
  interface DurableObjectState {
    storage: DurableObjectStorage;
    blockConcurrencyWhile<T>(callback: () => Promise<T>): Promise<T>;
  }

  interface DurableObjectStorage {
    get<T = unknown>(key: string): Promise<T | undefined>;
    get<T = unknown>(keys: string[]): Promise<Map<string, T>>;
    put<T = unknown>(key: string, value: T): Promise<void>;
    put<T = unknown>(entries: Record<string, T>): Promise<void>;
    delete(key: string): Promise<boolean>;
    delete(keys: string[]): Promise<number>;
  }
}

export interface TaskQueueJob {
  id: string;
  taskId: string;
  userId: string;
  theme: string;
  sceneCount: number;
  style: string;
  action?: 'generate_story' | 'generate_scenes' | 'generate_images';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  error?: string;
}

export class TaskQueue {
  private state: DurableObjectState;
  private env: any;
  private jobs: Map<string, TaskQueueJob> = new Map();
  private processingJobs: Set<string> = new Set();
  private maxConcurrent = 10;

  constructor(state: DurableObjectState, env: any) {
    this.state = state;
    this.env = env;
    this.state.blockConcurrencyWhile(async () => {
      const stored = await this.state.storage.get<Map<string, TaskQueueJob>>('jobs');
      if (stored) {
        this.jobs = new Map(stored);
      }
    });
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      switch (path) {
        case '/add':
          return await this.handleAddJob(request);
        case '/status':
          return await this.handleGetStatus(request);
        case '/process':
          return await this.handleProcessNext(request);
        case '/complete':
          return await this.handleComplete(request);
        case '/fail':
          return await this.handleFail(request);
        case '/stats':
          return await this.handleGetStats();
        default:
          return new Response('Not Found', { status: 404 });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: (error as Error).message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  private async handleAddJob(request: Request): Promise<Response> {
    const job: Omit<TaskQueueJob, 'id' | 'status' | 'createdAt'> = await request.json();
    
    const newJob: TaskQueueJob = {
      ...job,
      id: crypto.randomUUID(),
      status: 'pending',
      createdAt: Date.now(),
    };

    this.jobs.set(newJob.id, newJob);
    await this.persistJobs();

    return new Response(JSON.stringify({ jobId: newJob.id, status: 'queued' }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  private async handleGetStatus(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const jobId = url.searchParams.get('jobId');

    if (!jobId) {
      return new Response(JSON.stringify({ error: 'jobId required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const job = this.jobs.get(jobId);
    if (!job) {
      return new Response(JSON.stringify({ error: 'Job not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify(job), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  private async handleProcessNext(request: Request): Promise<Response> {
    // Check if we're at max concurrent processing
    if (this.processingJobs.size >= this.maxConcurrent) {
      return new Response(JSON.stringify({ error: 'Queue at max capacity' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Find next pending job
    const pendingJob = Array.from(this.jobs.values()).find(
      (job) => job.status === 'pending'
    );

    if (!pendingJob) {
      return new Response(JSON.stringify({ message: 'No pending jobs' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Mark as processing
    pendingJob.status = 'processing';
    pendingJob.startedAt = Date.now();
    this.processingJobs.add(pendingJob.id);
    await this.persistJobs();

    return new Response(JSON.stringify(pendingJob), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  private async handleComplete(request: Request): Promise<Response> {
    const { jobId } = await request.json();

    const job = this.jobs.get(jobId);
    if (!job) {
      return new Response(JSON.stringify({ error: 'Job not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    job.status = 'completed';
    job.completedAt = Date.now();
    this.processingJobs.delete(jobId);
    await this.persistJobs();

    return new Response(JSON.stringify({ message: 'Job completed' }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  private async handleFail(request: Request): Promise<Response> {
    const { jobId, error } = await request.json();

    const job = this.jobs.get(jobId);
    if (!job) {
      return new Response(JSON.stringify({ error: 'Job not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    job.status = 'failed';
    job.error = error;
    job.completedAt = Date.now();
    this.processingJobs.delete(jobId);
    await this.persistJobs();

    return new Response(JSON.stringify({ message: 'Job marked as failed' }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  private async handleGetStats(): Promise<Response> {
    const stats = {
      total: this.jobs.size,
      pending: Array.from(this.jobs.values()).filter((j) => j.status === 'pending').length,
      processing: this.processingJobs.size,
      completed: Array.from(this.jobs.values()).filter((j) => j.status === 'completed').length,
      failed: Array.from(this.jobs.values()).filter((j) => j.status === 'failed').length,
      maxConcurrent: this.maxConcurrent,
    };

    return new Response(JSON.stringify(stats), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  private async persistJobs(): Promise<void> {
    await this.state.storage.put('jobs', Array.from(this.jobs.entries()));
  }

  // Cleanup old completed/failed jobs (called periodically)
  async cleanup(maxAge: number = 24 * 60 * 60 * 1000): Promise<void> {
    const now = Date.now();
    let cleaned = 0;

    for (const [id, job] of this.jobs.entries()) {
      if (
        (job.status === 'completed' || job.status === 'failed') &&
        job.completedAt &&
        now - job.completedAt > maxAge
      ) {
        this.jobs.delete(id);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      await this.persistJobs();
    }
  }
}
