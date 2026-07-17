import express from 'express';
import cookieParser from 'cookie-parser';
import { API_PREFIX } from './shared/config/constants.js';
import {
  securityHeaders,
  corsConfig,
  compressionMiddleware,
  mongoSanitization,
  parameterPollutionProtection,
  xssProtection,
} from './shared/middleware/security.js';
import { generalLimiter } from './shared/middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './shared/middleware/errorHandler.js';
import { logger } from './shared/utils/logger.js';

// ─── Module Routes ───────────────────────────────────────────
import { authRoutes } from './modules/auth/index.js';
import { hostelRoutes } from './modules/hostel/index.js';
import { financeRoutes } from './modules/finance/index.js';
import { restaurantRoutes } from './modules/restaurant/index.js';
import { portalRoutes } from './modules/portal/index.js';
import { adminRoutes } from './modules/admin/index.js';
import { captiveRoutes } from './modules/captive/index.js';
import { reviewsRoutes } from './modules/reviews/index.js';
import { promotionsRoutes } from './modules/promotions/index.js';

const app = express();

// ─── Global Middleware (Security) ────────────────────────────
app.use(securityHeaders);
app.use(corsConfig);
app.use(compressionMiddleware);

// ─── Body Parsing ────────────────────────────────────────────
// Preserve raw body for webhook signature verification
app.use(express.json({
  limit: '10kb',
  verify: (req: any, _res, buf) => {
    // Store raw body for routes that need signature verification (webhooks)
    if (req.url?.includes('/webhook') || req.headers['x-moolre-signature']) {
      req.rawBody = buf.toString('utf-8');
    }
  },
}));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// ─── Input Sanitization ─────────────────────────────────────
app.use(mongoSanitization);
app.use(parameterPollutionProtection);
app.use(xssProtection);

// ─── Rate Limiting ───────────────────────────────────────────
app.use(generalLimiter);

// ─── Request Logging ─────────────────────────────────────────
app.use((req, _res, next) => {
  logger.debug(`${req.method} ${req.originalUrl}`);
  next();
});

// ─── Health Check ────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'Metro Plus Hostel API',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// ─── API Routes ──────────────────────────────────────────────
app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/hostel`, hostelRoutes);
app.use(`${API_PREFIX}/finance`, financeRoutes);
app.use(`${API_PREFIX}/restaurant`, restaurantRoutes);
app.use(`${API_PREFIX}/portal`, portalRoutes);
app.use(`${API_PREFIX}/admin`, adminRoutes);
app.use(`${API_PREFIX}/captive`, captiveRoutes);
app.use(`${API_PREFIX}/reviews`, reviewsRoutes);
app.use(`${API_PREFIX}/promotions`, promotionsRoutes);

// ─── 404 Handler ─────────────────────────────────────────────
app.use(notFoundHandler);

// ─── Global Error Handler ────────────────────────────────────
app.use(errorHandler);

export default app;
