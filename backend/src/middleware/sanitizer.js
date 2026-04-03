/**
 * Input Sanitization Middleware
 * Prevents XSS attacks by sanitizing user inputs
 * 
 * SECURITY: Critical for production deployment
 * Used on: Dispute notes, user comments, violation descriptions
 * 
 * PRODUCTION: Lightweight implementation without DOM dependencies
 * Compatible with Node 20.x LTS (no jsdom required)
 */

import logger from '../utils/logger.js';

/**
 * Strip all HTML tags and dangerous characters from text
 * Production-safe regex-based approach (no DOM simulation needed)
 * 
 * @param {string} text - Input text to sanitize
 * @returns {string} - Sanitized plain text
 */
const stripHtmlTags = (text) => {
  return text
    // Remove HTML tags
    .replace(/<[^>]*>/g, '')
    // Remove script tags and content
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    // Remove style tags and content
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    // Remove HTML entities
    .replace(/&[a-z]+;/gi, '')
    // Remove dangerous protocols
    .replace(/javascript:/gi, '')
    .replace(/data:/gi, '')
    .replace(/vbscript:/gi, '')
    // Normalize whitespace
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Sanitize text input to prevent XSS attacks
 * Removes all HTML tags and dangerous content
 * 
 * @param {string} text - Input text to sanitize
 * @returns {string} - Sanitized text (plain text only)
 */
export const sanitizeText = (text) => {
  if (!text || typeof text !== 'string') {
    return text;
  }
  
  try {
    // Strip HTML and dangerous content
    const sanitized = stripHtmlTags(text);
    
    return sanitized;
  } catch (error) {
    logger.error('Sanitization error:', error);
    // Fallback: Return empty string on error (fail-safe)
    return '';
  }
};

/**
 * Middleware to sanitize specified fields in request body
 * 
 * @param {Array<string>} fields - Array of field names to sanitize
 * @returns {Function} Express middleware function
 * 
 * @example
 * router.post('/disputes', sanitizeInputMiddleware(['description', 'notes']), handler);
 */
export const sanitizeInputMiddleware = (fields = []) => {
  return (req, res, next) => {
    if (!req.body || typeof req.body !== 'object') {
      return next();
    }
    
    try {
      fields.forEach(field => {
        if (req.body[field] !== undefined) {
          const original = req.body[field];
          req.body[field] = sanitizeText(req.body[field]);
          
          // Log if content was modified (potential XSS attempt)
          if (original !== req.body[field]) {
            logger.warn(`[Security] Potentially malicious input sanitized in field: ${field}`, {
              userId: req.userId || 'anonymous',
              ip: req.ip,
              originalLength: original?.length,
              sanitizedLength: req.body[field]?.length
            });
          }
        }
      });
      
      next();
    } catch (error) {
      logger.error('Sanitization middleware error:', error);
      // Continue even if sanitization fails (fail-open for availability)
      next();
    }
  };
};

/**
 * Sanitize all string fields in an object recursively
 * WARNING: Use with caution, may be expensive for large objects
 * 
 * @param {Object} obj - Object to sanitize
 * @returns {Object} - Sanitized object
 */
export const sanitizeObject = (obj) => {
  if (!obj || typeof obj !== 'object') {
    return obj;
  }
  
  const sanitized = Array.isArray(obj) ? [] : {};
  
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeText(value);
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value);
    } else {
      sanitized[key] = value;
    }
  }
  
  return sanitized;
};

export default {
  sanitizeText,
  sanitizeInputMiddleware,
  sanitizeObject
};
