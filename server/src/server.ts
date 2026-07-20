import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import app from './app.js';
import { env } from './shared/config/environment.js';
import jwt from 'jsonwebtoken';
import { connectDatabase } from './shared/config/database.js';
import { cache } from './shared/utils/smartCache.js';
import { logger } from './shared/utils/logger.js';
import { restaurantService } from './modules/restaurant/restaurant.service.js';
import { reportService } from './shared/utils/report.service.js';
import { startAutoCloseJob } from './jobs/autoCloseJob.js';
import { startReviewRatingsJob } from './jobs/reviewRatingsJob.js';
import { ensureReviewIndexes } from './modules/reviews/review.model.js';

const startServer = async () => {
  try {
    // 1. Connect to MongoDB
    await connectDatabase();
    await ensureReviewIndexes();

    // 2. Create HTTP server
    const httpServer = createServer(app);

    // 3. Setup Socket.IO
    const io = new SocketServer(httpServer, {
      cors: {
        origin: [
          env.CLIENT_URL,
          'http://localhost:5173',
          'http://localhost:5174',
          'http://localhost:5175',
          'http://localhost:5176',
          'https://hostel.metropluskitchen.com',
          'https://www.hostel.metropluskitchen.com',
          'https://metropluskitchen.com',
          'https://www.metropluskitchen.com',
          ...(env.ALLOWED_ORIGINS ? env.ALLOWED_ORIGINS.split(',').map(s => s.trim()) : []),
        ],
        methods: ['GET', 'POST'],
        credentials: true,
      },
      transports: ['websocket', 'polling'],
    });

    // Add Socket.IO authentication middleware
    io.use((socket, next) => {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
      if (!token) {
        // Allow unauthenticated guests for public restaurant status updates
        socket.data.user = { role: 'guest' };
        return next();
      }
      try {
        const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET as string) as any;
        // Attach user info to socket
        socket.data.user = decoded;
        next();
      } catch (err) {
        // Fallback to guest if token is invalid but we still want them to get public updates
        socket.data.user = { role: 'guest' };
        next();
      }
    });

    // Socket.IO connection handling
    io.on('connection', (socket) => {
      logger.debug(`🔌 Socket connected: ${socket.id} (User: ${socket.data.user?.email})`);

      // Join user-specific room for targeted notifications
      socket.on('join', (userId: string) => {
        if (!socket.data.user || socket.data.user.role === 'guest') return;
        // IDOR Protection: Verify the user is joining their own room, or is an admin/staff
        if (socket.data.user.userId === userId || ['admin', 'staff_kitchen'].includes(socket.data.user.role)) {
          socket.join(`user:${userId}`);
          logger.debug(`Socket ${socket.id} joined room user:${userId}`);
        } else {
          logger.warn(`Socket ${socket.id} attempted to join unauthorized room user:${userId}`);
        }
      });

      // Join role-based room
      socket.on('join-role', (role: string) => {
        if (!socket.data.user || socket.data.user.role === 'guest') return;
        // IDOR Protection: Verify the user actually has this role
        if (socket.data.user.role === role) {
          socket.join(`role:${role}`);
          logger.debug(`Socket ${socket.id} joined room role:${role}`);
        } else {
          logger.warn(`Socket ${socket.id} attempted to join unauthorized role room role:${role}`);
        }
      });

      // Public restaurant room (e.g. for status updates)
      socket.on('join-restaurant', (restaurantId: string) => {
        socket.join(`restaurant:${restaurantId}`);
        logger.debug(`Socket ${socket.id} joined public room restaurant:${restaurantId}`);
      });

      socket.on('disconnect', () => {
        logger.debug(`🔌 Socket disconnected: ${socket.id}`);
      });
    });

    // Make io accessible throughout the app
    app.set('io', io);

    // 4. Start listening
    httpServer.listen(env.PORT, () => {
      // Initialize cron jobs
      reportService.initCronJobs();
      startAutoCloseJob();
      startReviewRatingsJob();

      setInterval(() => {
        restaurantService.reconcilePendingMoolrePayments().catch(err => {
          logger.error('MoMo payment reconciliation failed:', err);
        });
      }, 60_000);

      logger.info(`
╔══════════════════════════════════════════╗
║   🏠 Metro Plus Hostel API Server       ║
║──────────────────────────────────────────║
║   Environment: ${env.NODE_ENV.padEnd(25)}║
║   Port:        ${env.PORT.toString().padEnd(25)}║
║   API:         /api/v1                   ║
║   Health:      /health                   ║
╚══════════════════════════════════════════╝
      `);
    });

    // 5. Graceful shutdown
    const shutdown = async (signal: string) => {
      logger.info(`${signal} received. Shutting down gracefully...`);

      httpServer.close(() => {
        logger.info('HTTP server closed');
      });

      io.close(() => {
        logger.info('Socket.IO server closed');
      });

      cache.destroy();

      // Allow 10 seconds for graceful shutdown
      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
      
      // Removed immediate process.exit(0) to allow async close operations to finish
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
