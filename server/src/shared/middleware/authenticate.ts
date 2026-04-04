import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/environment.js';
import { blacklistCache } from '../utils/smartCache.js';
import { apiError } from '../utils/apiResponse.js';
import { logger } from '../utils/logger.js';

export interface AuthPayload {
  userId: string;
  email: string;
  role: string;
}

// Extend Express Request
declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

/**
 * JWT authentication middleware
 * Validates access token from Authorization header
 */
export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      apiError(res, 401, 'Authentication required. Please log in.');
      return;
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      apiError(res, 401, 'Invalid authentication token format.');
      return;
    }

    // Check if token is blacklisted (logged out)
    if (blacklistCache.has(token)) {
      apiError(res, 401, 'Token has been revoked. Please log in again.');
      return;
    }

    // Verify token
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AuthPayload;

    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      apiError(res, 401, 'Token expired. Please refresh your session.');
      return;
    }
    if (error instanceof jwt.JsonWebTokenError) {
      apiError(res, 401, 'Invalid token. Please log in again.');
      return;
    }
    logger.error('Authentication error:', error);
    apiError(res, 500, 'Authentication failed.');
  }
};

/**
 * Optional authentication — attaches user if token present, continues if not
 */
export const optionalAuth = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next();
      return;
    }

    const token = authHeader.split(' ')[1];
    if (!token || blacklistCache.has(token)) {
      next();
      return;
    }

    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AuthPayload;
    req.user = decoded;
    next();
  } catch {
    next();
  }
};
