import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import { User } from '../models/index.js';
import { AppError } from './errorHandler.js';
import logger from '../utils/logger.js';
import auditService from '../services/auditService.js';

/**
 * Authenticate user via JWT access token
 * Accepts token from Authorization header OR query parameter (for video streaming)
 */
export const authenticate = async (req, res, next) => {
  try {
    // Get token from header or query parameter (for video streaming in HTML video elements)
    const authHeader = req.headers.authorization;
    let token = null;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.query.token) {
      // Allow token in query string for video streaming
      token = req.query.token;
    }
    
    if (!token) {
      throw new AppError('Authentication required. Please provide a valid token.', 401);
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, config.jwt.accessSecret);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new AppError('Token has expired. Please refresh your token.', 401);
      }
      if (error.name === 'JsonWebTokenError') {
        throw new AppError('Invalid token. Please login again.', 401);
      }
      throw new AppError('Token verification failed.', 401);
    }

    // Find user
    const user = await User.findByPk(decoded.userId, {
      attributes: { exclude: ['password', 'refreshToken'] }
    });

    if (!user) {
      throw new AppError('User not found. Account may have been deleted.', 401);
    }

    // Check if user is active
    if (!user.isActive) {
      throw new AppError('Your account has been deactivated. Please contact support.', 403);
    }

    // Check if user is locked out
    if (user.lockoutUntil && new Date(user.lockoutUntil) > new Date()) {
      throw new AppError('Account temporarily locked due to multiple failed login attempts.', 403);
    }

    // Check if password was changed after token was issued
    if (user.passwordChangedAt) {
      const passwordChangedTimestamp = parseInt(user.passwordChangedAt.getTime() / 1000, 10);
      if (decoded.iat < passwordChangedTimestamp) {
        throw new AppError('Password recently changed. Please login again.', 401);
      }
    }

    // Attach user to request
    req.user = user;
    req.userId = user.id;
    req.userRole = user.role;

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Authorize based on user roles
 * @param  {...string} allowedRoles - Roles that are allowed to access the route
 */
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required.', 401);
      }

      if (!allowedRoles.includes(req.user.role)) {
        logger.warn(`Unauthorized access attempt by user ${req.user.id} with role ${req.user.role}`);
        
        // Log denied access to audit service
        auditService.log({
          action: 'ACCESS_DENIED',
          userId: req.user.id,
          userRole: req.user.role,
          userName: `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email,
          entityType: 'route',
          entityId: req.path,
          success: false,
          metadata: {
            ip: req.ip || req.headers?.['x-forwarded-for'] || req.connection?.remoteAddress,
            userAgent: req.headers?.['user-agent'],
            requestId: req.id,
          },
          details: {
            method: req.method,
            path: req.path,
            requiredRoles: allowedRoles,
            attemptedRole: req.user.role,
          },
        }).catch(err => {
          // Never block on audit failure
          logger.error('[Auth] Audit logging failed:', err.message);
        });
        
        throw new AppError(
          `Access denied. This resource requires one of the following roles: ${allowedRoles.join(', ')}`,
          403
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Optional authentication - attaches user if token exists but doesn't fail if not
 */
export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return next();
    }

    try {
      const decoded = jwt.verify(token, config.jwt.accessSecret);
      const user = await User.findByPk(decoded.userId, {
        attributes: { exclude: ['password', 'refreshToken'] }
      });

      if (user && user.isActive) {
        req.user = user;
        req.userId = user.id;
        req.userRole = user.role;
      }
    } catch (error) {
      // Token invalid or expired, continue without user
      logger.debug('Optional auth failed:', error.message);
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Role-specific middleware shortcuts
 */
export const isCitizen = authorize('citizen', 'police', 'admin');
export const isPolice = authorize('police', 'admin');
export const isAdmin = authorize('admin');

export default {
  authenticate,
  authorize,
  optionalAuth,
  isCitizen,
  isPolice,
  isAdmin
};
