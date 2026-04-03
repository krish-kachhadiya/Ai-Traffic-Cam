/**
 * Internal Service Authentication Middleware
 * Validates API keys for service-to-service communication
 * Used by AI service for evidence uploads
 */

import config from '../config/index.js';
import { AppError } from './errorHandler.js';
import logger from '../utils/logger.js';

/**
 * Authenticate internal service using API key
 * Checks for X-API-Key header or Authorization: Bearer <api-key>
 * PRODUCTION SECURITY: Enforces minimum 32-character API key
 */
export const authenticateInternalService = async (req, res, next) => {
  try {
    // Get API key from X-API-Key header or Authorization Bearer
    const apiKeyHeader = req.headers['x-api-key'];
    const authHeader = req.headers.authorization;
    
    let apiKey = null;
    
    if (apiKeyHeader) {
      apiKey = apiKeyHeader;
    } else if (authHeader && authHeader.startsWith('Bearer ')) {
      apiKey = authHeader.split(' ')[1];
    }
    
    if (!apiKey) {
      throw new AppError('Internal service authentication required. Provide X-API-Key header or Bearer token.', 401);
    }

    // Validate API key
    const validKeys = [
      config.aiService?.apiKey,
      process.env.AI_SERVICE_API_KEY,
      process.env.INTERNAL_SERVICE_API_KEY
    ].filter(Boolean);
    
    // PRODUCTION SECURITY: Enforce minimum key length
    const MIN_KEY_LENGTH = 32;
    if (process.env.NODE_ENV === 'production') {
      validKeys.forEach(key => {
        if (key && key.length < MIN_KEY_LENGTH) {
          logger.error(`⚠️  API key too short (${key.length} chars). Minimum: ${MIN_KEY_LENGTH}`);
          throw new AppError('Invalid API key configuration. Contact administrator.', 500);
        }
      });
    }
    
    if (!validKeys.includes(apiKey)) {
      logger.warn(`[Internal Auth] Invalid API key attempt from ${req.ip}`);
      throw new AppError('Invalid internal service API key.', 403);
    }

    // Mark request as internal service
    req.isInternalService = true;
    req.serviceName = 'ai-service';
    
    logger.debug(`[Internal Auth] AI service authenticated from ${req.ip}`);
    
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Dual authentication: Accept either user JWT or internal service API key
 * Used for endpoints that can be called by both users and internal services
 */
export const authenticateUserOrService = async (req, res, next) => {
  // Try internal service auth first
  const apiKeyHeader = req.headers['x-api-key'];
  const authHeader = req.headers.authorization;
  
  // Check if this looks like an internal service request
  if (apiKeyHeader || (authHeader && !authHeader.startsWith('Bearer eyJ'))) {
    return authenticateInternalService(req, res, next);
  }
  
  // Otherwise use standard user authentication
  const { authenticate } = await import('./auth.js');
  return authenticate(req, res, next);
};

export default {
  authenticateInternalService,
  authenticateUserOrService
};
