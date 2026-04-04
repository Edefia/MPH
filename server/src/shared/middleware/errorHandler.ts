import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger.js';
import { apiError } from '../utils/apiResponse.js';

/**
 * Custom application error
 */
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

// Common error factories
export const NotFoundError = (resource: string) =>
  new AppError(`${resource} not found`, 404);

export const UnauthorizedError = (message = 'Unauthorized') =>
  new AppError(message, 401);

export const ForbiddenError = (message = 'Access denied') =>
  new AppError(message, 403);

export const ConflictError = (message: string) =>
  new AppError(message, 409);

export const BadRequestError = (message: string) =>
  new AppError(message, 400);

/**
 * Global error handler middleware
 * Must be the LAST middleware registered
 */
export const errorHandler = (
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Default to 500
  let statusCode = 500;
  let message = 'Internal server error';

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;

    // Log operational errors as warnings, programming errors as errors
    if (err.isOperational) {
      logger.warn(`Operational error: ${message}`);
    } else {
      logger.error('Programming error:', err);
    }
  } else {
    // Unknown errors — always log full stack
    logger.error('Unhandled error:', err);
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation error';
  }

  // Mongoose duplicate key error
  if (err.name === 'MongoServerError' && (err as any).code === 11000) {
    statusCode = 409;
    const field = Object.keys((err as any).keyValue || {})[0];
    message = `${field ? field.charAt(0).toUpperCase() + field.slice(1) : 'Value'} already exists`;
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid ID format';
  }

  // Don't leak error details in production
  const isDev = process.env.NODE_ENV === 'development';

  apiError(res, statusCode, message, isDev ? [err.message] : undefined);
};

/**
 * 404 handler for undefined routes
 */
export const notFoundHandler = (
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  apiError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
};
