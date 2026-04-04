import { Request, Response, NextFunction } from 'express';
import { UserRole } from '../config/constants.js';
import { apiError } from '../utils/apiResponse.js';

/**
 * Role-Based Access Control middleware
 * Restricts access to users with specified roles
 * 
 * Usage: authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION)
 */
export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      apiError(res, 401, 'Authentication required.');
      return;
    }

    if (!allowedRoles.includes(req.user.role as UserRole)) {
      apiError(
        res,
        403,
        'Access denied. You do not have permission to perform this action.'
      );
      return;
    }

    next();
  };
};

/**
 * Self-or-admin middleware
 * Allows access if the user is an admin OR accessing their own resource
 * 
 * Usage: selfOrAdmin('userId') — checks req.params.userId against req.user.userId
 */
export const selfOrAdmin = (paramName: string = 'userId') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      apiError(res, 401, 'Authentication required.');
      return;
    }

    const isAdmin = req.user.role === UserRole.ADMIN;
    const isSelf = req.params[paramName] === req.user.userId;

    if (!isAdmin && !isSelf) {
      apiError(
        res,
        403,
        'Access denied. You can only access your own resources.'
      );
      return;
    }

    next();
  };
};
