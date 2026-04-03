import { validationResult } from 'express-validator';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Middleware to check validation results
 */
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => ({
      field: error.path,
      message: error.msg,
      value: error.value
    }));

    throw new AppError(
      'Validation failed. Please check your input.',
      400,
      'VALIDATION_ERROR',
      errorMessages
    );
  }
  
  next();
};

/**
 * Generate a unique challan number
 */
export const generateChallanNumber = () => {
  const prefix = 'TC';
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}${timestamp}${random}`;
};

/**
 * Generate a unique receipt number
 */
export const generateReceiptNumber = () => {
  const prefix = 'RCP';
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}${timestamp}${random}`;
};

/**
 * Generate a unique transaction ID
 */
export const generateTransactionId = () => {
  const prefix = 'TXN';
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substring(2, 10).toUpperCase();
  return `${prefix}${timestamp}${random}`;
};

/**
 * Calculate due date for a violation
 * @param {number} gracePeriodDays - Number of days grace period
 * @returns {Date} Due date
 */
export const calculateDueDate = (gracePeriodDays = 30) => {
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + gracePeriodDays);
  return dueDate;
};

/**
 * Calculate late fee based on days overdue
 * ENFORCED: Uses late_fee_percentage from system_settings
 * @param {Date} dueDate - Original due date
 * @param {number} baseFine - Base fine amount
 * @param {number} lateFeePercentage - Late fee percentage (from system settings)
 * @returns {number} Late fee amount
 */
export const calculateLateFee = (dueDate, baseFine, lateFeePercentage = 10) => {
  const today = new Date();
  const due = new Date(dueDate);
  
  if (today <= due) {
    return 0;
  }
  
  const daysOverdue = Math.ceil((today - due) / (1000 * 60 * 60 * 24));
  
  // Apply percentage-based late fee (not daily compounding)
  const lateFee = (baseFine * lateFeePercentage) / 100;
  
  return Math.round(lateFee * 100) / 100; // Round to 2 decimals
};

/**
 * Format violation type for display
 */
export const formatViolationType = (type) => {
  const typeMap = {
    'red_light': 'Red Light Violation',
    'speed_violation': 'Speed Violation',
    'lane_violation': 'Lane Violation',
    'wrong_way': 'Wrong Way Driving',
    'no_helmet': 'No Helmet',
    'no_seatbelt': 'No Seatbelt',
    'triple_riding': 'Triple Riding',
    'illegal_parking': 'Illegal Parking',
    'signal_jump': 'Signal Jump',
    'zebra_crossing': 'Zebra Crossing Violation',
    'other': 'Other Violation'
  };
  
  return typeMap[type] || type;
};

/**
 * Sanitize object - remove undefined and null values
 */
export const sanitizeObject = (obj) => {
  return Object.entries(obj).reduce((acc, [key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      acc[key] = value;
    }
    return acc;
  }, {});
};

/**
 * Parse boolean from string
 */
export const parseBoolean = (value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    return value.toLowerCase() === 'true' || value === '1';
  }
  return Boolean(value);
};

/**
 * Build pagination response
 */
export const buildPaginationResponse = (data, page, limit, total) => {
  const totalPages = Math.ceil(total / limit);
  
  return {
    data,
    pagination: {
      currentPage: page,
      totalPages,
      totalItems: total,
      itemsPerPage: limit,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1
    }
  };
};

/**
 * Get client IP address
 */
export const getClientIP = (req) => {
  return req.headers['x-forwarded-for']?.split(',')[0].trim() ||
         req.headers['x-real-ip'] ||
         req.socket?.remoteAddress ||
         req.ip;
};

/**
 * Mask sensitive data for logging
 */
export const maskSensitiveData = (data, fieldsToMask = ['password', 'token', 'refreshToken']) => {
  if (!data || typeof data !== 'object') return data;
  
  const masked = { ...data };
  fieldsToMask.forEach(field => {
    if (masked[field]) {
      masked[field] = '***MASKED***';
    }
  });
  
  return masked;
};

/**
 * Sleep utility for rate limiting and retries
 */
export const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Retry async operation with exponential backoff
 */
export const retryWithBackoff = async (fn, maxRetries = 3, baseDelay = 1000) => {
  let lastError;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, attempt);
        await sleep(delay);
      }
    }
  }
  
  throw lastError;
};

export default {
  validate,
  generateChallanNumber,
  generateReceiptNumber,
  generateTransactionId,
  calculateDueDate,
  calculateLateFee,
  formatViolationType,
  sanitizeObject,
  parseBoolean,
  buildPaginationResponse,
  getClientIP,
  maskSensitiveData,
  sleep,
  retryWithBackoff
};
