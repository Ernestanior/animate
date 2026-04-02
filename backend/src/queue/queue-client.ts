import { Env } from '../db';
import { TaskQueueJob } from './TaskQueue';

export interface QueueStats {
  total: number;
  pending: number;
  processing: number;
  completed: number;
  failed: number;
  maxConcurrent: number;
}

/**
 * Client for interacting with the TaskQueue Durable Object
 */
export class QueueClient {
  private stub: DurableObjectStub;

  constructor(env: Env, queueName: string = 'main-queue') {
    const id = env.TASK_QUEUE.idFromName(queueName);
    this.stub = env.TASK_QUEUE.get(id);
  }

  /**
   * Add a new job to the queue
   */
  async addJob(job: Omit<TaskQueueJob, 'id' | 'status' | 'createdAt'>): Promise<{ jobId: string; status: string }> {
    const response = await this.stub.fetch('http://queue/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(job),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Failed to add job: ${error.error || 'Unknown error'}`);
    }

    return response.json();
  }

  /**
   * Get the status of a specific job
   */
  async getJobStatus(jobId: string): Promise<TaskQueueJob> {
    const response = await this.stub.fetch(`http://queue/status?jobId=${jobId}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Failed to get job status: ${error.error || 'Unknown error'}`);
    }

    return response.json();
  }

  /**
   * Get the next pending job for processing
   */
  async getNextJob(): Promise<TaskQueueJob | null> {
    const response = await this.stub.fetch('http://queue/process', {
      method: 'POST',
    });

    if (response.status === 503) {
      // Queue at max capacity
      return null;
    }

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Failed to get next job: ${error.error || 'Unknown error'}`);
    }

    const result = await response.json();
    
    // Check if there are no pending jobs
    if (result.message === 'No pending jobs') {
      return null;
    }

    return result;
  }

  /**
   * Mark a job as completed
   */
  async completeJob(jobId: string): Promise<void> {
    const response = await this.stub.fetch('http://queue/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Failed to complete job: ${error.error || 'Unknown error'}`);
    }
  }

  /**
   * Mark a job as failed
   */
  async failJob(jobId: string, error: string): Promise<void> {
    const response = await this.stub.fetch('http://queue/fail', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId, error }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Failed to mark job as failed: ${errorData.error || 'Unknown error'}`);
    }
  }

  /**
   * Get queue statistics
   */
  async getStats(): Promise<QueueStats> {
    const response = await this.stub.fetch('http://queue/stats');

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Failed to get queue stats: ${error.error || 'Unknown error'}`);
    }

    return response.json();
  }
}

/**
 * Create a queue client instance
 */
export function createQueueClient(env: Env, queueName?: string): QueueClient {
  return new QueueClient(env, queueName);
}
