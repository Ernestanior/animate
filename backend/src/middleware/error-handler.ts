import { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';

export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    retryable: boolean;
    requestId?: string;
  };
}

export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 500,
    public retryable: boolean = false
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super('VALIDATION_ERROR', message, 400, false);
    this.name = 'ValidationError';
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = '已达到每小时生成次数限制') {
    super('RATE_LIMIT_ERROR', message, 429, true);
    this.name = 'RateLimitError';
  }
}

export class QueueError extends AppError {
  constructor(message: string = '系统繁忙，请稍后重试') {
    super('QUEUE_ERROR', message, 503, true);
    this.name = 'QueueError';
  }
}

export function errorHandler(err: Error, c: Context): Response {
  console.error('Error occurred:', {
    name: err.name,
    message: err.message,
    stack: err.stack,
    path: c.req.path,
  });

  // Handle HTTPException from Hono
  if (err instanceof HTTPException) {
    return c.json<ErrorResponse>(
      {
        error: {
          code: 'HTTP_ERROR',
          message: err.message,
          retryable: false,
        },
      },
      err.status
    );
  }

  // Handle custom AppError
  if (err instanceof AppError) {
    return c.json<ErrorResponse>(
      {
        error: {
          code: err.code,
          message: err.message,
          retryable: err.retryable,
        },
      },
      err.statusCode
    );
  }

  // Handle unknown errors
  return c.json<ErrorResponse>(
    {
      error: {
        code: 'INTERNAL_ERROR',
        message: '系统内部错误，请稍后重试',
        retryable: false,
      },
    },
    500
  );
}
