import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../../.env') });

const config = {
  // Server
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  apiVersion: process.env.API_VERSION || 'v1',

  // Database
  database: {
    url: process.env.DATABASE_URL,
    // SSL is automatically detected from DATABASE_URL query parameters
    // If sslmode=verify-full or sslmode=require is in URL, SSL is enabled
    ssl: process.env.DATABASE_URL?.includes('sslmode=') ?? false,
    dialect: 'postgres',
    // Disable logging by default to reduce noise; enable with DB_LOGGING=true
    logging: process.env.DB_LOGGING === 'true' ? console.log : false,
    pool: {
      max: parseInt(process.env.DB_POOL_MAX, 10) || 20,        // Increased from 10
      min: parseInt(process.env.DB_POOL_MIN, 10) || 5,         // Increased from 0
      acquire: parseInt(process.env.DB_POOL_ACQUIRE, 10) || 60000,  // Increased from 30s to 60s
      idle: parseInt(process.env.DB_POOL_IDLE, 10) || 10000,   // Keep at 10s
      evict: parseInt(process.env.DB_POOL_EVICT, 10) || 10000  // Evict idle connections
    },
    dialectOptions: {
      // Auto-detect SSL from DATABASE_URL parameter
      ssl: process.env.DATABASE_URL?.includes('sslmode=') ? {
        require: true,
        rejectUnauthorized: false
      } : false,
      connectTimeout: parseInt(process.env.DB_CONNECT_TIMEOUT, 10) || 60000,  // 60 second timeout
      keepAlive: true,
      keepAliveInitialDelayMillis: 10000
    }
  },

  // JWT
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
  },

  // AI Service
  aiService: {
    url: process.env.AI_SERVICE_URL || 'http://localhost:8000',
    apiKey: process.env.AI_SERVICE_API_KEY
  },

  // File Upload
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE, 10) || 100000000, // 100MB
    path: process.env.UPLOAD_PATH || './uploads',
    allowedVideoTypes: ['video/mp4', 'video/avi', 'video/mov', 'video/mkv', 'video/webm'],
    allowedImageTypes: ['image/jpeg', 'image/png', 'image/webp']
  },

  // Email Configuration
  email: {
    user: process.env.SMTP_EMAIL || 'aitrafficcam@gmail.com',
    password: process.env.SMTP_APP_PASSWORD || '',
    from: process.env.EMAIL_FROM || 'AI TrafficCam <aitrafficcam@gmail.com>',
    host: 'smtp.gmail.com',
    port: 587,
    secure: false
  },

  // OTP Configuration
  otp: {
    expiryMinutes: parseInt(process.env.OTP_EXPIRY_MINUTES, 10) || 5,
    maxAttempts: parseInt(process.env.OTP_MAX_ATTEMPTS, 10) || 3,
    resendCooldownSeconds: 60
  },

  // Frontend
  frontend: {
    url: process.env.FRONTEND_URL || 'http://localhost:5173'
  },

  // Rate Limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 900000, // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100
  },

  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    filePath: process.env.LOG_FILE_PATH || './logs'
  },

  // CORS
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
  },

  // Admin defaults
  admin: {
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD
  }
};

// Validation
const requiredEnvVars = ['DATABASE_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];
const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  throw new Error(`Missing required environment variables: ${missingEnvVars.join(', ')}`);
}

export default config;
