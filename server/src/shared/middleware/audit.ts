import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

// Audit Log Schema — stored in the same database
const auditLogSchema = new mongoose.Schema({
  actor: {
    userId: { type: String, required: true },
    email: { type: String },
    role: { type: String },
    ip: { type: String },
  },
  action: { type: String, required: true },
  resource: { type: String, required: true },
  resourceId: { type: String },
  details: { type: mongoose.Schema.Types.Mixed },
  method: { type: String },
  path: { type: String },
  statusCode: { type: Number },
  userAgent: { type: String },
  timestamp: { type: Date, default: Date.now, index: true },
}, {
  collection: 'audit_logs',
  // TTL: auto-delete after 90 days
  expireAfterSeconds: 90 * 24 * 60 * 60,
});

auditLogSchema.index({ 'actor.userId': 1, timestamp: -1 });
auditLogSchema.index({ resource: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);

/**
 * Audit middleware — automatically logs critical operations
 * Attach to routes that modify data (POST, PUT, PATCH, DELETE)
 */
export const audit = (action: string, resource: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    // Capture the original res.json to log after response
    const originalJson = res.json.bind(res);

    res.json = (body: any) => {
      // Log the audit entry asynchronously (don't block response)
      setImmediate(async () => {
        try {
          await AuditLog.create({
            actor: {
              userId: req.user?.userId || 'system',
              email: req.user?.email,
              role: req.user?.role,
              ip: req.ip,
            },
            action,
            resource,
            resourceId: req.params.id || req.params.userId,
            details: {
              body: sanitizeAuditData(req.body),
              params: req.params,
              query: req.query,
            },
            method: req.method,
            path: req.originalUrl,
            statusCode: res.statusCode,
            userAgent: req.get('user-agent'),
          });
        } catch (error) {
          logger.error('Audit log failed:', error);
        }
      });

      return originalJson(body);
    };

    next();
  };
};

/**
 * Remove sensitive fields from audit data
 */
const sanitizeAuditData = (data: any): any => {
  if (!data || typeof data !== 'object') return data;

  const sanitized = { ...data };
  const sensitiveFields = ['password', 'refreshToken', 'accessToken', 'token', 'secret', 'apiKey'];

  for (const field of sensitiveFields) {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]';
    }
  }

  return sanitized;
};

/**
 * Direct audit log creation (for use in services)
 */
export const createAuditLog = async (entry: {
  userId: string;
  email?: string;
  role?: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: any;
  ip?: string;
}): Promise<void> => {
  try {
    await AuditLog.create({
      actor: {
        userId: entry.userId,
        email: entry.email,
        role: entry.role,
        ip: entry.ip,
      },
      action: entry.action,
      resource: entry.resource,
      resourceId: entry.resourceId,
      details: entry.details,
      timestamp: new Date(),
    });
  } catch (error) {
    logger.error('Audit log creation failed:', error);
  }
};
