import rateLimit from 'express-rate-limit';
import config from '../config/index.js';
import logger from '../utils/logger.js';

/**
 * General API rate limiter
 */
export const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: {
    success: false,
    status: 'fail',
    message: 'Too many requests from this IP. Please try again later.',
    errorCode: 'RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json(options.message);
  }
});

/**
 * Strict rate limiter for authentication endpoints
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per window
  message: {
    success: false,
    status: 'fail',
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
    errorCode: 'AUTH_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Don't count successful logins
  handler: (req, res, next, options) => {
    logger.warn(`Auth rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json(options.message);
  }
});

/**
 * Password reset rate limiter
 */
export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // 5 password reset requests per hour
  message: {
    success: false,
    status: 'fail',
    message: 'Too many password reset requests. Please try again after an hour.',
    errorCode: 'PASSWORD_RESET_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    logger.warn(`Password reset rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json(options.message);
  }
});

/**
 * File upload rate limiter
 */
export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 uploads per hour
  message: {
    success: false,
    status: 'fail',
    message: 'Upload limit exceeded. Please try again later.',
    errorCode: 'UPLOAD_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    logger.warn(`Upload rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json(options.message);
  }
});

/**
 * Payment operations rate limiter (PRODUCTION SECURITY)
 * Protects payment endpoints from abuse
 */
export const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 payment operations per 15 minutes
  message: {
    success: false,
    status: 'fail',
    message: 'Too many payment requests. Please try again after 15 minutes.',
    errorCode: 'PAYMENT_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    logger.warn(`Payment rate limit exceeded for IP: ${req.ip}, User: ${req.user?.id || 'anonymous'}`);
    res.status(429).json(options.message);
  }
});

/**
 * Evidence upload rate limiter (PRODUCTION SECURITY)
 * Protects internal evidence upload endpoint
 * More lenient for AI service but prevents abuse
 */
export const evidenceUploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 1000, // 1000 evidence files per hour (allows batch processing)
  message: {
    success: false,
    status: 'fail',
    message: 'Evidence upload limit exceeded. Contact administrator.',
    errorCode: 'EVIDENCE_UPLOAD_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting for verified internal services (optional)
    return req.isInternalService === true;
  },
  handler: (req, res, next, options) => {
    logger.warn(`Upload rate limit exceeded for IP: ${req.ip}, User: ${req.userId || 'anonymous'}`);
    res.status(429).json(options.message);
  }
});

/**
 * AI processing rate limiter
 */
export const aiProcessingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 AI processing requests per hour
  message: {
    success: false,
    status: 'fail',
    message: 'AI processing limit exceeded. Please try again later.',
    errorCode: 'AI_PROCESSING_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.userId || req.ip, // Limit by user if authenticated
  handler: (req, res, next, options) => {
    logger.warn(`AI processing rate limit exceeded for User: ${req.userId || 'anonymous'}`);
    res.status(429).json(options.message);
  }
});

export default {
  apiLimiter,
  authLimiter,
  passwordResetLimiter,
  uploadLimiter,
  paymentLimiter,
  evidenceUploadLimiter,
  aiProcessingLimiter
};
