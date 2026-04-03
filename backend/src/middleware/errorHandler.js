import logger from '../utils/logger.js';
import config from '../config/index.js';

/**
 * Custom Application Error Class
 */
export class AppError extends Error {
  constructor(message, statusCode, errorCode = null, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.errorCode = errorCode;
    this.details = details;
    this.isOperational = true;
    this.timestamp = new Date().toISOString();

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Handle Sequelize validation errors
 */
const handleSequelizeValidationError = (err) => {
  const errors = err.errors.map((e) => ({
    field: e.path,
    message: e.message,
    type: e.type
  }));
  
  return new AppError(
    'Validation failed. Please check your input.',
    400,
    'VALIDATION_ERROR',
    errors
  );
};

/**
 * Handle Sequelize unique constraint errors
 */
const handleSequelizeUniqueError = (err) => {
  const field = err.errors[0]?.path || 'field';
  const value = err.errors[0]?.value || 'value';
  
  return new AppError(
    `A record with this ${field} already exists: ${value}`,
    409,
    'DUPLICATE_ERROR',
    { field, value }
  );
};

/**
 * Handle Sequelize foreign key constraint errors
 */
const handleSequelizeForeignKeyError = (err) => {
  return new AppError(
    'Referenced record not found or cannot be deleted due to existing references.',
    400,
    'FOREIGN_KEY_ERROR'
  );
};

/**
 * Handle JWT errors
 */
const handleJWTError = () => {
  return new AppError('Invalid token. Please login again.', 401, 'INVALID_TOKEN');
};

const handleJWTExpiredError = () => {
  return new AppError('Token has expired. Please refresh your session.', 401, 'TOKEN_EXPIRED');
};

/**
 * Handle multer file upload errors
 */
const handleMulterError = (err) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return new AppError(
      `File too large. Maximum size allowed is ${config.upload.maxFileSize / 1024 / 1024}MB`,
      400,
      'FILE_TOO_LARGE'
    );
  }
  if (err.code === 'LIMIT_FILE_COUNT') {
    return new AppError('Too many files uploaded.', 400, 'TOO_MANY_FILES');
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return new AppError('Unexpected file field.', 400, 'UNEXPECTED_FILE');
  }
  return new AppError(err.message, 400, 'FILE_UPLOAD_ERROR');
};

/**
 * Send error response for development environment
 */
const sendErrorDev = (err, req, res) => {
  logger.error('ERROR 💥', {
    status: err.status,
    error: err,
    message: err.message,
    stack: err.stack
  });

  res.status(err.statusCode).json({
    success: false,
    status: err.status,
    message: err.message,
    errorCode: err.errorCode,
    details: err.details,
    stack: err.stack,
    timestamp: err.timestamp || new Date().toISOString()
  });
};

/**
 * Send error response for production environment
 */
const sendErrorProd = (err, req, res) => {
  // Operational, trusted error: send message to client
  if (err.isOperational) {
    res.status(err.statusCode).json({
      success: false,
      status: err.status,
      message: err.message,
      errorCode: err.errorCode,
      details: err.details,
      timestamp: err.timestamp || new Date().toISOString()
    });
  } else {
    // Programming or unknown error: don't leak error details
    logger.error('UNEXPECTED ERROR 💥', {
      error: err,
      stack: err.stack
    });

    res.status(500).json({
      success: false,
      status: 'error',
      message: 'Something went wrong. Please try again later.',
      errorCode: 'INTERNAL_ERROR',
      timestamp: new Date().toISOString()
    });
  }
};

/**
 * Global Error Handler Middleware - Production Ready
 */
export const errorHandler = (err, req, res, next) => {
  const isProduction = process.env.NODE_ENV === 'production';
  
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Safe logging in production - no sensitive data
  logger.error('Error occurred:', {
    error: err.message,
    statusCode: err.statusCode,
    path: req.path,
    method: req.method,
    requestId: req.id,
    ...(isProduction ? {} : { stack: err.stack })
  });

  // Production-safe error response
  if (isProduction) {
    let error = { ...err, message: err.message };

    // Handle specific error types
    if (err.name === 'SequelizeValidationError') {
      error = handleSequelizeValidationError(err);
    }
    if (err.name === 'SequelizeUniqueConstraintError') {
      error = handleSequelizeUniqueError(err);
    }
    if (err.name === 'SequelizeForeignKeyConstraintError') {
      error = handleSequelizeForeignKeyError(err);
    }
    if (err.name === 'JsonWebTokenError') {
      error = handleJWTError();
    }
    if (err.name === 'TokenExpiredError') {
      error = handleJWTExpiredError();
    }
    if (err.name === 'MulterError') {
      error = handleMulterError(err);
    }

    sendErrorProd(error, req, res);
  } else {
    sendErrorDev(err, req, res);
  }
};

/**
 * Not Found Handler - For undefined routes
 */
export const notFoundHandler = (req, res, next) => {
  const error = new AppError(
    `Cannot find ${req.method} ${req.originalUrl} on this server`,
    404,
    'NOT_FOUND'
  );
  next(error);
};

/**
 * Async handler wrapper to catch errors in async functions
 */
export const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

export default {
  AppError,
  errorHandler,
  notFoundHandler,
  asyncHandler
};
