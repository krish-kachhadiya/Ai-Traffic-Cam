import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import hpp from 'hpp';
import path from 'path';
import { fileURLToPath } from 'url';

import config from './config/index.js';
import { connectDatabase, syncDatabase } from './config/database.js';
import routes from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { validateEnvironment } from './utils/envValidator.js';
import logger from './utils/logger.js';
// BACKGROUND SERVICES DISABLED FOR MINIMAL MODE

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Express app
const app = express();

// Trust proxy for rate limiting behind reverse proxy
app.set('trust proxy', 1);

// ==================== SECURITY MIDDLEWARE ====================

// Set security headers with relaxed video policies
app.use(helmet({
  // CRITICAL: Allow resources to be loaded from other origins (needed for video)
  crossOriginResourcePolicy: { policy: "cross-origin" },
  // CRITICAL: Disable embedder policy which often blocks media on localhost
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      "default-src": ["'self'"],
      "style-src": ["'self'", "'unsafe-inline'"],
      "script-src": ["'self'"],
      "img-src": ["'self'", "data:", "blob:"],
      "connect-src": ["'self'", "http:", "https:"],
      // CRITICAL: Explicitly allow video/media from self, blobs, and http/https
      "media-src": ["'self'", "data:", "blob:", "http:", "https:"]
    }
  }
}));

// CORS configuration - PRODUCTION: Support multiple origins from environment
const allowedOrigins = process.env.FRONTEND_URL 
  ? process.env.FRONTEND_URL.split(',').map(url => url.trim())
  : ['http://localhost:3000', 'http://localhost:5173'];

// Log configured origins for debugging
logger.info('CORS allowed origins:', allowedOrigins);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, Postman, curl, server-to-server)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      logger.warn(`CORS blocked origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  // CRITICAL: Add 'Range' to allowed headers for video streaming
  allowedHeaders: ['Content-Type', 'Authorization', 'Range', 'X-API-Key', 'X-Request-ID', 'X-Correlation-ID'],
  // CRITICAL: Expose headers needed for video players
  exposedHeaders: ['Content-Range', 'X-Total-Count', 'Content-Length', 'Accept-Ranges', 'X-Request-ID']
}));

// Prevent HTTP Parameter Pollution
app.use(hpp());

// ==================== GENERAL MIDDLEWARE ====================

// Request ID middleware (PRODUCTION: Adds unique ID to each request)
app.use(requestIdMiddleware);// Parse JSON bodies
app.use(express.json({ limit: '10mb' }));

// Parse URL-encoded bodies
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Parse cookies
app.use(cookieParser());

// Compress responses
app.use(compression());

// HTTP request logging
app.use(morgan('combined', { stream: logger.stream }));

// Rate limiting
app.use('/api', apiLimiter);

// ==================== STATIC FILES ====================

// Serve uploaded files from backend (single source of truth)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ==================== API ROUTES ====================
// Production health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV || 'development'
  });
});

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV || 'development'
  });
});
// API version prefix
app.use(`/api/${config.apiVersion}`, routes);

// Legacy route support (redirect to versioned)
app.use('/api', (req, res, next) => {
  if (!req.path.startsWith(`/${config.apiVersion}`)) {
    return res.redirect(301, `/api/${config.apiVersion}${req.path}`);
  }
  next();
});

// ==================== ERROR HANDLING ====================

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

// ==================== SERVER STARTUP ====================

const startServer = async () => {
  try {
    // PRODUCTION: Validate environment variables before starting
    logger.info('🔍 Starting environment validation...');
    const envValidation = validateEnvironment();
    
    if (!envValidation.valid && config.env === 'production') {
      logger.error('❌ Environment validation failed in production. Exiting...');
      process.exit(1);
    }
    
    // Connect to database
    await connectDatabase();

    // Sync database models
    await syncDatabase(false);

    // NO AUTO-SEEDING - Database is clean and populated only by cleanDatabase.js script
    logger.info('Skipping auto-seeding - Database managed by manual script only');

    // PRODUCTION: Disable Sequelize sync in production
    if (config.env === 'production') {
      logger.warn('⚠️  Running in PRODUCTION mode - Sequelize sync disabled');
      logger.warn('⚠️  Use migrations for schema changes in production');
    }

    // BACKGROUND SERVICES DISABLED
    logger.info('🚨 MINIMAL MODE: Background services disabled');
    logger.info('🚫 BullMQ/Redis: DISABLED');
    logger.info('🚫 Video Processing Queue: DISABLED');
    logger.info('🚫 Evidence Cleanup Scheduler: DISABLED');
    logger.info('🚫 Graceful Shutdown Handlers: DISABLED');
    logger.info('✅ Running with: Express + Database + Auth + APIs only');

    // Start server with Render-compatible port
    const PORT = process.env.PORT || 10000;
    const server = app.listen(PORT, () => {
      logger.info(`
      ╔═══════════════════════════════════════════════════════════╗
      ║                                                           ║
      ║       🚦 AI TrafficCam Backend Server (MINIMAL) 🚦        ║
      ║                                                           ║
      ║   Environment: ${config.env.padEnd(40)}║
      ║   Port: ${PORT.toString().padEnd(47)}║
      ║   API Version: ${config.apiVersion.padEnd(40)}║
      ║   Mode: MINIMAL (No Background Services)                 ║
      ║                                                           ║
      ║   Health: /health & /api/v1/health                       ║
      ║                                                           ║
      ╚═══════════════════════════════════════════════════════════╝
      `);
      
      if (config.env === 'production') {
        logger.info('🔒 PRODUCTION MODE: Graceful shutdown enabled');
      } else {
        logger.info('🎯 DEVELOPMENT MODE: Server will stay alive');
      }
      logger.info('📡 Ready to handle HTTP requests');
    });

    // PRODUCTION: Graceful shutdown handling
    const gracefulShutdown = async (signal) => {
      logger.info(`\n🛑 ${signal} received - Starting graceful shutdown...`);
      
      // Stop accepting new connections
      server.close(async () => {
        logger.info('✅ HTTP server closed');
        
        try {
          // Close database connections
          const { closeDatabaseConnection } = await import('./config/database.js');
          if (closeDatabaseConnection) {
            await closeDatabaseConnection();
            logger.info('✅ Database connections closed');
          }
          
          logger.info('✅ Graceful shutdown complete');
          process.exit(0);
        } catch (error) {
          logger.error('❌ Error during shutdown:', error.message);
          process.exit(1);
        }
      });
      
      // Force shutdown after 30 seconds
      setTimeout(() => {
        logger.error('❌ Forced shutdown after timeout');
        process.exit(1);
      }, 30000);
    };

    // Register shutdown handlers (SIGTERM for production, SIGINT for development)
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    
    // Handle uncaught exceptions and rejections
    process.on('uncaughtException', (error) => {
      logger.error('🚨 Uncaught Exception:', error);
      if (config.env === 'production') {
        gracefulShutdown('uncaughtException');
      }
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('🚨 Unhandled Rejection:', promise, 'reason:', reason);
      if (config.env === 'production') {
        gracefulShutdown('unhandledRejection');
      }
    });

  } catch (error) {
    logger.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Start the server
startServer();

export default app;