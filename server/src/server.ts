import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import app from './app.js';
import { env } from './shared/config/environment.js';
import { connectDatabase } from './shared/config/database.js';
import { cache } from './shared/utils/smartCache.js';
import { logger } from './shared/utils/logger.js';
import { restaurantService } from './modules/restaurant/restaurant.service.js';

const startServer = async () => {
  try {
    // 1. Connect to MongoDB
    await connectDatabase();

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
          'https://metroplushostel.com',
          'https://hostel.metropluskitchen.com',
          ...(env.ALLOWED_ORIGINS ? env.ALLOWED_ORIGINS.split(',').map(s => s.trim()) : []),
        ],
        methods: ['GET', 'POST'],
        credentials: true,
      },
      transports: ['websocket', 'polling'],
    });

    // Socket.IO connection handling
    io.on('connection', (socket) => {
      logger.debug(`🔌 Socket connected: ${socket.id}`);

      // Join user-specific room for targeted notifications
      socket.on('join', (userId: string) => {
        socket.join(`user:${userId}`);
        logger.debug(`Socket ${socket.id} joined room user:${userId}`);
      });

      // Join role-based room
      socket.on('join-role', (role: string) => {
        socket.join(`role:${role}`);
        logger.debug(`Socket ${socket.id} joined room role:${role}`);
      });

      socket.on('disconnect', () => {
        logger.debug(`🔌 Socket disconnected: ${socket.id}`);
      });
    });

    // Make io accessible throughout the app
    app.set('io', io);

    // 4. Start listening
    httpServer.listen(env.PORT, () => {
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

      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
