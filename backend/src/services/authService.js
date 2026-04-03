import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import systemSettingService from './systemSettingService.js';
import { User, AuditLog } from '../models/index.js';
import { AppError } from '../middleware/errorHandler.js';
import logger from '../utils/logger.js';
import { getClientIP } from '../utils/helpers.js';

class AuthService {
  /**
   * Generate access and refresh tokens
   */
  generateTokens(user) {
    const accessToken = jwt.sign(
      { 
        userId: user.id, 
        email: user.email, 
        role: user.role 
      },
      config.jwt.accessSecret,
      { expiresIn: config.jwt.accessExpiresIn }
    );

    const refreshToken = jwt.sign(
      { 
        userId: user.id,
        tokenType: 'refresh'
      },
      config.jwt.refreshSecret,
      { expiresIn: config.jwt.refreshExpiresIn }
    );

    return { accessToken, refreshToken };
  }

  /**
   * Register a new user
   */
  async register(userData, req = null) {
    try {
      // Check if user already exists
      const existingUser = await User.findOne({
        where: { email: userData.email.toLowerCase() }
      });

      if (existingUser) {
        throw new AppError('An account with this email already exists.', 409, 'USER_EXISTS');
      }

      // Check license number uniqueness if provided
      if (userData.licenseNumber) {
        const existingLicense = await User.findOne({
          where: { licenseNumber: userData.licenseNumber }
        });

        if (existingLicense) {
          throw new AppError('This license number is already registered.', 409, 'LICENSE_EXISTS');
        }
      }

      // Create user (password is hashed in model hook)
      const user = await User.create({
        ...userData,
        email: userData.email.toLowerCase(),
        role: 'citizen' // Default role for registration
      });

      // Generate tokens
      const tokens = this.generateTokens(user);

      // Save refresh token
      await user.update({ refreshToken: tokens.refreshToken });

      // Log registration
      await this.logAuditEvent({
        userId: user.id,
        action: 'USER_REGISTERED',
        entityType: 'user',
        entityId: user.id,
        description: `New user registered: ${user.email}`,
        req
      });

      logger.info(`User registered successfully: ${user.email}`);

      return {
        user: user.toJSON(),
        ...tokens
      };
    } catch (error) {
      logger.error('Registration error:', error);
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(email, password, req = null) {
    try {
      const user = await User.findOne({
        where: { email: email.toLowerCase() }
      });

      if (!user) {
        throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
      }

      // Check if account is locked
      if (user.lockoutUntil && new Date(user.lockoutUntil) > new Date()) {
        const remainingTime = Math.ceil((new Date(user.lockoutUntil) - new Date()) / 60000);
        throw new AppError(
          `Account is locked. Please try again in ${remainingTime} minutes.`,
          403,
          'ACCOUNT_LOCKED'
        );
      }

      // Check if account is active
      if (!user.isActive) {
        throw new AppError(
          'Your account has been deactivated. Please contact support.',
          403,
          'ACCOUNT_DEACTIVATED'
        );
      }

      // Validate password
      const isPasswordValid = await user.validatePassword(password);

      if (!isPasswordValid) {
        // Get max login attempts from system settings
        const maxAttempts = await systemSettingService.get('security.max_login_attempts');
        
        // Increment failed attempts
        const failedAttempts = user.failedLoginAttempts + 1;
        const updateData = { failedLoginAttempts: failedAttempts };

        // Lock account after max failed attempts (enforced from settings)
        if (failedAttempts >= maxAttempts) {
          updateData.lockoutUntil = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
          logger.warn(`Account locked due to ${failedAttempts} failed attempts: ${user.email}`);
        }

        await user.update(updateData);

        throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
      }

      // Reset failed attempts on successful login
      await user.update({
        failedLoginAttempts: 0,
        lockoutUntil: null,
        lastLogin: new Date()
      });

      // Generate tokens
      const tokens = this.generateTokens(user);

      // Save refresh token
      await user.update({ refreshToken: tokens.refreshToken });

      // Log login
      await this.logAuditEvent({
        userId: user.id,
        action: 'USER_LOGIN',
        entityType: 'user',
        entityId: user.id,
        description: `User logged in: ${user.email}`,
        req
      });

      logger.info(`User logged in: ${user.email}`);

      return {
        user: user.toJSON(),
        ...tokens
      };
    } catch (error) {
      logger.error('Login error:', error);
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken, req = null) {
    try {
      if (!refreshToken) {
        throw new AppError('Refresh token is required.', 400, 'REFRESH_TOKEN_REQUIRED');
      }

      // Verify refresh token
      let decoded;
      try {
        decoded = jwt.verify(refreshToken, config.jwt.refreshSecret);
      } catch (error) {
        throw new AppError('Invalid or expired refresh token.', 401, 'INVALID_REFRESH_TOKEN');
      }

      // Find user with this refresh token
      const user = await User.findOne({
        where: { 
          id: decoded.userId,
          refreshToken: refreshToken
        }
      });

      if (!user) {
        throw new AppError('Invalid refresh token.', 401, 'INVALID_REFRESH_TOKEN');
      }

      if (!user.isActive) {
        throw new AppError('Account has been deactivated.', 403, 'ACCOUNT_DEACTIVATED');
      }

      // Generate new tokens
      const tokens = this.generateTokens(user);

      // Update refresh token
      await user.update({ refreshToken: tokens.refreshToken });

      logger.info(`Token refreshed for user: ${user.email}`);

      return {
        user: user.toJSON(),
        ...tokens
      };
    } catch (error) {
      logger.error('Token refresh error:', error);
      throw error;
    }
  }

  /**
   * Logout user
   */
  async logout(userId, req = null) {
    try {
      const user = await User.findByPk(userId);

      if (!user) {
        throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
      }

      // Clear refresh token
      await user.update({ refreshToken: null });

      // Log logout
      await this.logAuditEvent({
        userId: user.id,
        action: 'USER_LOGOUT',
        entityType: 'user',
        entityId: user.id,
        description: `User logged out: ${user.email}`,
        req
      });

      logger.info(`User logged out: ${user.email}`);

      return true;
    } catch (error) {
      logger.error('Logout error:', error);
      throw error;
    }
  }

  /**
   * Change password
   */
  async changePassword(userId, currentPassword, newPassword, req = null) {
    try {
      const user = await User.findByPk(userId);

      if (!user) {
        throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
      }

      // Verify current password
      const isCurrentPasswordValid = await user.validatePassword(currentPassword);

      if (!isCurrentPasswordValid) {
        throw new AppError('Current password is incorrect.', 401, 'INVALID_PASSWORD');
      }

      // Update password (hashing is done in model hook)
      await user.update({ 
        password: newPassword,
        refreshToken: null // Invalidate all sessions
      });

      // Log password change
      await this.logAuditEvent({
        userId: user.id,
        action: 'PASSWORD_CHANGED',
        entityType: 'user',
        entityId: user.id,
        description: `Password changed for user: ${user.email}`,
        severity: 'warning',
        req
      });

      logger.info(`Password changed for user: ${user.email}`);

      // Generate new tokens
      const tokens = this.generateTokens(user);
      await user.update({ refreshToken: tokens.refreshToken });

      return {
        message: 'Password changed successfully.',
        ...tokens
      };
    } catch (error) {
      logger.error('Password change error:', error);
      throw error;
    }
  }

  /**
   * Log audit event
   */
  async logAuditEvent({ userId, action, entityType, entityId, description, previousValue, newValue, severity = 'info', req }) {
    try {
      await AuditLog.create({
        userId,
        action,
        entityType,
        entityId,
        description,
        previousValue,
        newValue,
        severity,
        ipAddress: req ? getClientIP(req) : null,
        userAgent: req ? req.get('User-Agent') : null,
        requestPath: req ? req.originalUrl : null,
        requestMethod: req ? req.method : null
      });
    } catch (error) {
      logger.error('Failed to log audit event:', error);
      // Don't throw - audit logging shouldn't break the flow
    }
  }

  /**
   * Create admin user (for initial setup)
   */
  async createAdminUser() {
    try {
      const existingAdmin = await User.findOne({
        where: { role: 'admin' }
      });

      if (existingAdmin) {
        logger.info('Admin user already exists');
        return existingAdmin;
      }

      const adminUser = await User.create({
        email: config.admin.email,
        password: config.admin.password,
        firstName: 'System',
        lastName: 'Administrator',
        role: 'admin',
        isActive: true,
        isEmailVerified: true
      });

      logger.info(`Admin user created: ${adminUser.email}`);
      return adminUser;
    } catch (error) {
      logger.error('Error creating admin user:', error);
      throw error;
    }
  }
}

export default new AuthService();
