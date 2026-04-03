/**
 * Request ID Middleware
 * Adds unique request ID to each incoming request for tracing
 * Correlation ID helps track requests across services
 */

import { v4 as uuidv4 } from 'uuid';
import logger from '../utils/logger.js';

/**
 * Generate and attach unique request ID
 */
export const requestIdMiddleware = (req, res, next) => {
  // Use existing request ID from header or generate new one
  const requestId = req.headers['x-request-id'] || uuidv4();
  
  // Attach to request object
  req.requestId = requestId;
  
  // Add to response headers
  res.setHeader('X-Request-ID', requestId);
  
  // Add to logger context (if using structured logging)
  req.logger = logger.child({ requestId });
  
  next();
};

/**
 * Generate correlation ID for service-to-service calls
 * Used by AI service → Backend evidence upload
 */
export const generateCorrelationId = () => {
  return `corr-${uuidv4()}`;
};

/**
 * Extract correlation ID from request
 */
export const getCorrelationId = (req) => {
  return req.headers['x-correlation-id'] || req.requestId;
};

/**
 * Attach correlation ID to outgoing requests
 */
export const attachCorrelationId = (headers, correlationId) => {
  return {
    ...headers,
    'X-Correlation-ID': correlationId
  };
};

export default {
  requestIdMiddleware,
  generateCorrelationId,
  getCorrelationId,
  attachCorrelationId
};
