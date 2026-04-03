/**
 * Environment Variable Validator
 * Validates required environment variables at startup
 * Fails fast if critical variables are missing
 */

import logger from '../utils/logger.js';

const REQUIRED_ENV_VARS = {
  // Database
  DATABASE_URL: 'PostgreSQL connection string',
  
  // JWT Authentication
  JWT_ACCESS_SECRET: 'JWT access token secret (min 32 chars)',
  JWT_REFRESH_SECRET: 'JWT refresh token secret (min 32 chars)',
  
  // Internal Service Auth
  AI_SERVICE_API_KEY: 'AI service API key (min 32 chars)',
  
  // Email Service (Resend API)
  RESEND_API_KEY: 'Resend API key for email delivery',
  
  // Frontend URL (for CORS and email links)
  FRONTEND_URL: 'Frontend application URL',
  
  // Node Environment
  NODE_ENV: 'Environment (development/production/test)'
};

const CONDITIONAL_ENV_VARS = {
  // Cloudinary (if cloud storage enabled)
  CLOUDINARY_CLOUD_NAME: { condition: 'ENABLE_CLOUDINARY', description: 'Cloudinary cloud name' },
  CLOUDINARY_API_KEY: { condition: 'ENABLE_CLOUDINARY', description: 'Cloudinary API key' },
  CLOUDINARY_API_SECRET: { condition: 'ENABLE_CLOUDINARY', description: 'Cloudinary API secret' },
  

};

const MIN_KEY_LENGTH = 32;

/**
 * Validate that environment variable exists and is not empty
 */
const validateExists = (varName) => {
  const value = process.env[varName];
  return value && value.trim().length > 0;
};

/**
 * Validate that key meets minimum length requirement
 */
const validateKeyLength = (varName, minLength = MIN_KEY_LENGTH) => {
  const value = process.env[varName];
  if (!value) return false;
  return value.length >= minLength;
};

/**
 * Check if a conditional requirement is active
 */
const isConditionalActive = (conditionVar) => {
  const value = process.env[conditionVar];
  return value === 'true' || value === '1';
};

/**
 * Validate all required environment variables
 */
export const validateEnvironment = () => {
  logger.info('🔍 Validating environment variables...');
  
  const errors = [];
  const warnings = [];
  
  // Check required variables
  for (const [varName, description] of Object.entries(REQUIRED_ENV_VARS)) {
    if (!validateExists(varName)) {
      errors.push(`❌ Missing required env var: ${varName} (${description})`);
    } else {
      logger.info(`✅ ${varName}: Present`);
      
      // Validate key length for security-critical variables
      if (varName.includes('SECRET') || varName.includes('API_KEY')) {
        if (!validateKeyLength(varName)) {
          errors.push(`❌ ${varName} must be at least ${MIN_KEY_LENGTH} characters (current: ${process.env[varName]?.length || 0})`);
        } else {
          logger.info(`✅ ${varName}: Length validated (${process.env[varName].length} chars)`);
        }
      }
    }
  }
  
  // Check conditional variables
  for (const [varName, config] of Object.entries(CONDITIONAL_ENV_VARS)) {
    if (isConditionalActive(config.condition)) {
      if (!validateExists(varName)) {
        errors.push(`❌ Missing conditional env var: ${varName} (${config.description}) - Required because ${config.condition}=true`);
      } else {
        logger.info(`✅ ${varName}: Present (required by ${config.condition})`);
      }
    }
  }
  
  // Environment-specific validations
  const nodeEnv = process.env.NODE_ENV;
  
  if (nodeEnv === 'production') {
    // Production-specific checks - FAIL FAST for security issues
    if (process.env.JWT_ACCESS_SECRET === 'development-secret') {
      errors.push('❌ Cannot use default JWT secret in production');
    }
    
    if (process.env.AI_SERVICE_API_KEY === 'backend-internal-key' || 
        process.env.AI_SERVICE_API_KEY === 'ai-trafficcam-secure-key-2024') {
      errors.push('❌ Cannot use default/weak API key in production. Must be 96+ characters.');
    }
    
    if (!process.env.DB_SSL || process.env.DB_SSL !== 'true') {
      errors.push('❌ Database SSL MUST be enabled in production (set DB_SSL=true)');
    }
    
    // Verify DATABASE_URL uses secure SSL mode
    if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('sslmode=verify-full')) {
      errors.push('❌ Production DATABASE_URL must use sslmode=verify-full (not sslmode=require)');
    }
  }
  
  // Log warnings
  if (warnings.length > 0) {
    logger.warn('⚠️  Environment validation warnings:');
    warnings.forEach(warning => logger.warn(warning));
  }
  
  // Fail fast if errors
  if (errors.length > 0) {
    logger.error('❌ Environment validation failed:');
    errors.forEach(error => logger.error(error));
    logger.error('\n💡 Fix missing environment variables in .env file and restart.');
    
    // Exit in production, warn in development
    if (nodeEnv === 'production') {
      process.exit(1);
    } else {
      logger.warn('⚠️  Continuing in development mode despite errors...');
    }
  }
  
  logger.info('✅ Environment validation complete');
  
  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
};

/**
 * Validate specific environment variable at runtime
 */
export const validateEnvVar = (varName, options = {}) => {
  const { minLength, required = true, description = '' } = options;
  
  if (!validateExists(varName)) {
    if (required) {
      throw new Error(`Missing required environment variable: ${varName}${description ? ` (${description})` : ''}`);
    }
    return false;
  }
  
  if (minLength && !validateKeyLength(varName, minLength)) {
    throw new Error(`${varName} must be at least ${minLength} characters (current: ${process.env[varName]?.length || 0})`);
  }
  
  return true;
};

export default {
  validateEnvironment,
  validateEnvVar,
  MIN_KEY_LENGTH
};
