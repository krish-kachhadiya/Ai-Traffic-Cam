/**
 * OTP Service
 * Handles OTP generation, validation, and security features
 * 
 * Security Features:
 * - Cryptographically secure random OTP generation
 * - Hashing OTP before storage (bcrypt)
 * - Expiry validation (configurable, default 5 minutes)
 * - Attempt limiting (max 3 attempts)
 * - Auto-cleanup of expired OTPs
 * - Protection against brute force attacks
 */

import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Op } from 'sequelize';
import OTP from '../models/OTP.js';
import { User } from '../models/index.js';
import emailService from './emailService.js';
import config from '../config/index.js';
import logger from '../utils/logger.js';
import { AppError } from '../middleware/errorHandler.js';

class OTPService {
  /**
   * Generate cryptographically secure 6-digit OTP
   */
  generateOTP() {
    // Use crypto.randomInt for cryptographically secure random numbers
    const otp = crypto.randomInt(100000, 999999).toString();
    return otp;
  }

  /**
   * Hash OTP before storing in database
   */
  async hashOTP(otp) {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(otp, salt);
  }

  /**
   * Verify OTP against hash
   */
  async verifyOTPHash(plainOTP, hashedOTP) {
    return bcrypt.compare(plainOTP, hashedOTP);
  }

  /**
   * Calculate OTP expiry time
   */
  calculateExpiryTime(minutes = null) {
    const expiryMinutes = minutes || config.otp.expiryMinutes;
    return new Date(Date.now() + expiryMinutes * 60 * 1000);
  }

  /**
   * Create and send OTP for user
   */
  async createAndSendOTP(userId, email, name, purpose = 'signup') {
    try {
      // Check rate limiting - prevent spam
      const recentOTP = await OTP.findOne({
        where: {
          email,
          purpose,
          createdAt: {
            [Op.gte]: new Date(Date.now() - 60 * 1000) // Within last 1 minute
          }
        },
        order: [['createdAt', 'DESC']]
      });

      if (recentOTP) {
        const timeSinceCreation = Date.now() - new Date(recentOTP.createdAt).getTime();
        const waitTime = Math.ceil((60000 - timeSinceCreation) / 1000);
        
        throw new AppError(
          `Please wait ${waitTime} seconds before requesting a new verification code`,
          429,
          'RATE_LIMIT_EXCEEDED'
        );
      }

      // Generate OTP
      const otp = this.generateOTP();
      const otpHash = await this.hashOTP(otp);
      const expiresAt = this.calculateExpiryTime();

      // Delete any existing OTPs for this user/email combination
      await OTP.destroy({
        where: {
          [Op.or]: [
            { userId },
            { email }
          ],
          purpose
        }
      });

      // Create new OTP record
      const otpRecord = await OTP.create({
        userId,
        email,
        otpHash,
        expiresAt,
        attempts: 0,
        isUsed: false,
        purpose
      });

      // Send OTP via email (non-blocking - don't fail if email fails)
      let emailSent = false;
      let emailError = null;
      
      try {
        emailSent = await emailService.sendOTPEmail({
          to: email,
          otp: otp,
          name: name,
          expiryMinutes: config.otp.expiryMinutes
        });
        
        if (!emailSent) {
          emailError = 'Email service unavailable';
          logger.warn('OTP email failed but user signup continues:', {
            userId,
            email
          });
        }
      } catch (error) {
        emailError = error.message;
        logger.error('OTP email sending failed (non-fatal):', {
          userId,
          email,
          error: error.message
        });
        // Continue - don't block signup
      }

      logger.info(`OTP created successfully`, {
        userId,
        email,
        purpose,
        expiresAt,
        emailSent
      });

      return {
        success: true,
        otpId: otpRecord.id,
        expiresAt,
        expiryMinutes: config.otp.expiryMinutes,
        emailSent,
        ...(emailError && { emailError })
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      logger.error('Failed to create and send OTP:', error);
      throw new AppError('Failed to send verification code. Please try again.', 500);
    }
  }

  /**
   * Verify OTP submitted by user
   */
  async verifyOTP(email, plainOTP, purpose = 'signup') {
    try {
      // Find active OTP for this email
      const otpRecord = await OTP.findOne({
        where: {
          email,
          purpose,
          isUsed: false
        },
        order: [['createdAt', 'DESC']]
      });

      if (!otpRecord) {
        throw new AppError('No active verification code found. Please request a new code.', 404, 'OTP_NOT_FOUND');
      }

      // Check if OTP has expired
      if (new Date() > new Date(otpRecord.expiresAt)) {
        await otpRecord.destroy(); // Clean up expired OTP
        throw new AppError('Verification code has expired. Please request a new code.', 400, 'OTP_EXPIRED');
      }

      // Check if max attempts exceeded
      if (otpRecord.attempts >= config.otp.maxAttempts) {
        await otpRecord.destroy(); // Clean up after max attempts
        throw new AppError('Maximum verification attempts exceeded. Please request a new code.', 400, 'MAX_ATTEMPTS_EXCEEDED');
      }

      // Increment attempt counter
      otpRecord.attempts += 1;
      await otpRecord.save();

      // Verify OTP
      const isValid = await this.verifyOTPHash(plainOTP, otpRecord.otpHash);

      if (!isValid) {
        const remainingAttempts = config.otp.maxAttempts - otpRecord.attempts;
        
        if (remainingAttempts === 0) {
          await otpRecord.destroy();
          throw new AppError('Invalid verification code. Maximum attempts exceeded.', 400, 'INVALID_OTP_MAX_ATTEMPTS');
        }

        throw new AppError(
          `Invalid verification code. ${remainingAttempts} attempt${remainingAttempts === 1 ? '' : 's'} remaining.`,
          400,
          'INVALID_OTP'
        );
      }

      // OTP is valid - mark as used
      otpRecord.isUsed = true;
      await otpRecord.save();

      // Update user email verification status
      await User.update(
        { isEmailVerified: true },
        { where: { id: otpRecord.userId } }
      );

      logger.info(`OTP verified successfully`, {
        userId: otpRecord.userId,
        email,
        purpose
      });

      // Clean up the used OTP
      await otpRecord.destroy();

      return {
        success: true,
        userId: otpRecord.userId,
        message: 'Email verified successfully!'
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      logger.error('OTP verification failed:', error);
      throw new AppError('Verification failed. Please try again.', 500);
    }
  }

  /**
   * Resend OTP (invalidates old OTP)
   */
  async resendOTP(email, purpose = 'signup') {
    try {
      // Find user by email
      const user = await User.findOne({ where: { email } });

      if (!user) {
        throw new AppError('User not found', 404);
      }

      // Check if already verified
      if (user.isEmailVerified && purpose === 'signup') {
        throw new AppError('Email is already verified', 400);
      }

      // Check rate limiting - prevent spam
      const recentOTP = await OTP.findOne({
        where: {
          email,
          purpose,
          createdAt: {
            [Op.gte]: new Date(Date.now() - 60 * 1000) // Within last 1 minute
          }
        }
      });

      if (recentOTP) {
        throw new AppError(
          'Please wait 60 seconds before requesting a new verification code',
          429,
          'RATE_LIMIT_EXCEEDED'
        );
      }

      // Create and send new OTP
      const result = await this.createAndSendOTP(
        user.id,
        user.email,
        `${user.firstName} ${user.lastName}`,
        purpose
      );

      return result;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      logger.error('Failed to resend OTP:', error);
      throw new AppError('Failed to resend verification code. Please try again.', 500);
    }
  }

  /**
   * Clean up expired OTPs (run periodically)
   */
  async cleanupExpiredOTPs() {
    try {
      const deleted = await OTP.destroy({
        where: {
          [Op.or]: [
            {
              expiresAt: {
                [Op.lt]: new Date()
              }
            },
            {
              isUsed: true
            }
          ]
        }
      });

      if (deleted > 0) {
        logger.info(`Cleaned up ${deleted} expired/used OTP records`);
      }

      return deleted;
    } catch (error) {
      logger.error('Failed to cleanup expired OTPs:', error);
    }
  }

  /**
   * Get OTP statistics for a user
   */
  async getOTPStats(email) {
    try {
      const otpRecord = await OTP.findOne({
        where: {
          email,
          isUsed: false
        },
        order: [['createdAt', 'DESC']]
      });

      if (!otpRecord) {
        return {
          hasActiveOTP: false
        };
      }

      const now = new Date();
      const expiresAt = new Date(otpRecord.expiresAt);
      const isExpired = now > expiresAt;
      const remainingTime = isExpired ? 0 : Math.floor((expiresAt - now) / 1000);
      const remainingAttempts = config.otp.maxAttempts - otpRecord.attempts;

      return {
        hasActiveOTP: !isExpired,
        expiresAt: otpRecord.expiresAt,
        remainingTime,
        remainingAttempts,
        isExpired
      };
    } catch (error) {
      logger.error('Failed to get OTP stats:', error);
      return { hasActiveOTP: false };
    }
  }
}

export default new OTPService();
