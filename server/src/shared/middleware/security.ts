import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';
import { env } from '../config/environment.js';
import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger.js';

/**
 * Helmet — secure HTTP headers
 */
const getConnectSrc = () => {
  const origins = ["'self'", env.CLIENT_URL];
  if (env.ALLOWED_ORIGINS) {
    origins.push(...env.ALLOWED_ORIGINS.split(','));
  }
  // Standard production origins
  origins.push(
    'https://metropluskitchen.com',
    'https://www.metropluskitchen.com',
    'https://hostel.metropluskitchen.com',
    'https://www.hostel.metropluskitchen.com'
  );
  
  return [...new Set(origins)]
    .map(o => (typeof o === 'string' ? o.trim() : ''))
    .filter(o => o.length > 0 && !o.includes(';'));
};

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
      connectSrc: getConnectSrc(),
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  permissionsPolicy: {
    features: {
      camera: ["'none'"],
      microphone: ["'none'"],
      geolocation: ["'none'"],
      payment: ["'self'"],
    },
  },
} as any);

/**
 * CORS — strict origin whitelisting
 */
const parseAllowedOrigins = (): string[] => {
  const defaults = [
    env.CLIENT_URL,
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    'http://localhost:5176', 
    'https://metro-kitchen.vercel.app',
    'https://metro-hostel.vercel.app',
    'https://mph-hrwp.onrender.com',
    'https://metroplushostel.com',
    'https://hostel.metropluskitchen.com',
    'https://www.hostel.metropluskitchen.com',
    'https://metropluskitchen.com',
    'https://www.metropluskitchen.com',
  ];
  // Add production origins from env
  if (env.ALLOWED_ORIGINS) {
    const extra = env.ALLOWED_ORIGINS.split(',').map(s => s.trim()).filter(Boolean);
    defaults.push(...extra);
  }
  return [...new Set(defaults)];
};

const allowedOrigins = parseAllowedOrigins();

export const corsConfig = cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.metropluskitchen.com') || origin === 'https://metropluskitchen.com') {
      callback(null, true);
    } else {
      callback(new Error(`CORS: Origin ${origin} not allowed`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset'],
  maxAge: 86400, // 24 hours
});

/**
 * Compression — gzip responses
 */
export const compressionMiddleware = compression();

/**
 * MongoDB sanitization — prevent NoSQL injection
 */
export const mongoSanitization = mongoSanitize({
  replaceWith: '_',
  onSanitize: ({ key }) => {
    logger.warn(`Blocked potential NoSQL injection on key: ${key}`);
  },
});

/**
 * HPP — prevent HTTP parameter pollution
 */
export const parameterPollutionProtection = hpp();

/**
 * XSS Protection — sanitize user input
 */
export const xssProtection = (req: Request, _res: Response, next: NextFunction): void => {
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  if (req.query) {
    req.query = sanitizeObject(req.query as Record<string, any>);
  }
  next();
};

const sanitizeString = (str: string): string =>
  str
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');

const sanitizeValue = (value: any): any => {
  if (typeof value === 'string') {
    return sanitizeString(value);
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (typeof value === 'object' && value !== null) {
    return sanitizeObject(value);
  }
  return value;
};

const sanitizeObject = (obj: Record<string, any>): Record<string, any> => {
  const sanitized: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    sanitized[key] = sanitizeValue(value);
  }
  return sanitized;
};
