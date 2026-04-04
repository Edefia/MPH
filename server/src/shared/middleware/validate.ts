import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { apiError } from '../utils/apiResponse.js';

type ValidationTarget = 'body' | 'query' | 'params';

/**
 * Zod validation middleware
 * Validates request data against a Zod schema
 * 
 * Usage: validate(schema, 'body')
 */
export const validate = (schema: ZodSchema, target: ValidationTarget = 'body') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = req[target];
      const result = schema.safeParse(data);

      if (!result.success) {
        const errors = formatZodErrors(result.error);
        apiError(res, 400, 'Validation failed', errors);
        return;
      }

      // Replace request data with parsed (and cleaned) data
      req[target] = result.data;
      next();
    } catch (error) {
      apiError(res, 400, 'Invalid request data');
    }
  };
};

/**
 * Format Zod errors into a user-friendly structure
 */
const formatZodErrors = (error: ZodError): Record<string, string[]> => {
  const errors: Record<string, string[]> = {};

  error.errors.forEach((err) => {
    const path = err.path.join('.') || 'general';
    if (!errors[path]) {
      errors[path] = [];
    }
    errors[path].push(err.message);
  });

  return errors;
};
