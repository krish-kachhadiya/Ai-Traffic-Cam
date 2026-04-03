import authService from '../services/authService.js';
import otpService from '../services/otpService.js';
import emailService from '../services/emailService.js';
import { User } from '../models/index.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { AppError } from '../middleware/errorHandler.js';
import logger from '../utils/logger.js';
import crypto from 'crypto';
import { Op } from 'sequelize';

/**
 * Register new user
 * POST /api/v1/auth/register
 */
export const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body, req);
  
  res.status(201).json({
    success: true,
    message: 'Registration successful. Welcome to AI TrafficCam!',
    data: {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken
    }
  });
});

/**
 * Login user
 * POST /api/v1/auth/login
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login(email, password, req);
  
  // Determine redirect path based on role
  const redirectPaths = {
    citizen: '/user/dashboard',
    police: '/police/dashboard',
    admin: '/admin/dashboard'
  };
  
  res.status(200).json({
    success: true,
    message: 'Login successful.',
    data: {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      redirectPath: redirectPaths[result.user.role] || '/user/dashboard'
    }
  });
});

/**
 * Refresh access token
 * POST /api/v1/auth/refresh-token
 */
export const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  const result = await authService.refreshToken(refreshToken, req);
  
  res.status(200).json({
    success: true,
    message: 'Token refreshed successfully.',
    data: {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken
    }
  });
});

/**
 * Logout user
 * POST /api/v1/auth/logout
 */
export const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.userId, req);
  
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.'
  });
});

/**
 * Get current user profile
 * GET /api/v1/auth/me
 */
export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user
    }
  });
});

/**
 * Change password
 * POST /api/v1/auth/change-password
 */
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, password } = req.body;
  const result = await authService.changePassword(req.userId, currentPassword, password, req);
  
  res.status(200).json({
    success: true,
    message: result.message,
    data: {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken
    }
  });
});

/**
 * Signup with OTP verification (New flow for male users)
 * POST /api/v1/auth/signup
 */
export const signup = asyncHandler(async (req, res) => {
  const { email, password, firstName, lastName, gender, phone } = req.body;

  // Validate gender (only male users for now as per requirements)
  if (gender !== 'male') {
    throw new AppError('Currently, signup is only available for male users', 400);
  }

  // Check if user already exists
  const existingUser = await User.findOne({ where: { email } });
  
  if (existingUser) {
    // Case 1: User exists AND email is verified
    if (existingUser.isEmailVerified) {
      throw new AppError('An account with this email already exists and is verified', 409, 'USER_EXISTS');
    }
    
    // Case 2: User exists BUT email is NOT verified
    // Generate new OTP and resend (with cooldown check)
    try {
      const otpResult = await otpService.createAndSendOTP(
        existingUser.id,
        existingUser.email,
        `${existingUser.firstName} ${existingUser.lastName}`,
        'signup'
      );

      logger.info(`OTP resent for unverified user`, {
        userId: existingUser.id,
        email: existingUser.email,
        emailSent: otpResult.emailSent
      });

      const message = otpResult.emailSent
        ? 'OTP resent. Please check your email for the verification code.'
        : 'OTP generated but email delivery failed. Please try again or contact support.';

      return res.status(200).json({
        success: true,
        message,
        data: {
          userId: existingUser.id,
          email: existingUser.email,
          otpSent: otpResult.emailSent,
          expiresAt: otpResult.expiresAt,
          expiryMinutes: otpResult.expiryMinutes,
          ...(otpResult.emailError && { emailWarning: 'Email could not be sent' })
        }
      });
    } catch (error) {
      // If rate limit error, throw with proper details
      if (error.errorCode === 'RATE_LIMIT_EXCEEDED') {
        throw error;
      }
      throw error;
    }
  }

  // Case 3: User does not exist - create new user
  const user = await User.create({
    email,
    password,
    firstName,
    lastName,
    gender,
    phone,
    role: 'citizen',
    isEmailVerified: false,
    isActive: false // Activate only after email verification
  });

  // Generate and send OTP
  const otpResult = await otpService.createAndSendOTP(
    user.id,
    user.email,
    `${user.firstName} ${user.lastName}`,
    'signup'
  );

  logger.info(`User signed up, OTP ${otpResult.emailSent ? 'sent' : 'failed'}`, {
    userId: user.id,
    email: user.email,
    emailSent: otpResult.emailSent
  });

  // Build response message based on email delivery status
  const message = otpResult.emailSent
    ? 'Account created successfully! Please check your email for the verification code.'
    : 'Account created! Email delivery failed - please use the resend OTP option or contact support.';

  res.status(201).json({
    success: true,
    message,
    data: {
      userId: user.id,
      email: user.email,
      otpSent: otpResult.emailSent,
      expiresAt: otpResult.expiresAt,
      expiryMinutes: otpResult.expiryMinutes,
      ...(otpResult.emailError && { emailWarning: 'Email could not be sent. Please use resend OTP.' })
    }
  });
});

/**
 * Verify OTP and activate account
 * POST /api/v1/auth/verify-otp
 */
export const verifyOTP = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    throw new AppError('Email and OTP are required', 400);
  }

  // Verify OTP
  const result = await otpService.verifyOTP(email, otp, 'signup');

  // Get user details
  const user = await User.findByPk(result.userId, {
    attributes: { exclude: ['password', 'refreshToken'] }
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Activate user account
  await user.update({ isActive: true });

  // Generate tokens
  const tokens = await authService.generateTokens(user.id);

  // Send welcome email
  emailService.sendWelcomeEmail(user.email, `${user.firstName} ${user.lastName}`).catch(err => {
    logger.error('Failed to send welcome email:', err);
  });

  logger.info(`Email verified and account activated`, {
    userId: user.id,
    email: user.email
  });

  res.status(200).json({
    success: true,
    message: 'Email verified successfully! Your account is now active.',
    data: {
      user,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      redirectPath: '/citizen/dashboard'
    }
  });
});

/**
 * Resend OTP
 * POST /api/v1/auth/resend-otp
 */
export const resendOTP = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    throw new AppError('Email is required', 400);
  }

  // Resend OTP
  const result = await otpService.resendOTP(email, 'signup');

  logger.info(`OTP resend ${result.emailSent ? 'successful' : 'failed'}`, { 
    email,
    emailSent: result.emailSent 
  });

  const message = result.emailSent
    ? 'Verification code sent successfully! Please check your email.'
    : 'Verification code generated but email delivery failed. Please try again or contact support.';

  res.status(200).json({
    success: true,
    message,
    data: {
      email,
      otpSent: result.emailSent,
      expiresAt: result.expiresAt,
      expiryMinutes: result.expiryMinutes,
      ...(result.emailError && { emailWarning: 'Email could not be sent' })
    }
  });
});

/**
 * Get OTP status
 * POST /api/v1/auth/otp-status
 */
export const getOTPStatus = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    throw new AppError('Email is required', 400);
  }

  const stats = await otpService.getOTPStats(email);

  res.status(200).json({
    success: true,
    data: stats
  });
});

/**
 * Reset password using token from email
 * POST /api/v1/auth/reset-password
 * Public (token-based auth)
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  if (!token || !password) {
    throw new AppError('Token and password are required', 400, 'MISSING_FIELDS');
  }

  // Validate password strength
  if (password.length < 8) {
    throw new AppError('Password must be at least 8 characters long', 400, 'WEAK_PASSWORD');
  }

  // Hash the token to compare with stored hash
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  // Find user with valid reset token
  const user = await User.findOne({
    where: {
      passwordResetToken: hashedToken,
      passwordResetExpires: {
        [Op.gt]: new Date() // Token not expired
      }
    }
  });

  if (!user) {
    throw new AppError('Invalid or expired reset token', 400, 'INVALID_TOKEN');
  }

  // Update password (will trigger beforeUpdate hook to hash)
  user.password = password;
  user.passwordResetToken = null;
  user.passwordResetExpires = null;
  await user.save();

  // Log password reset
  await authService.logAuditEvent({
    userId: user.id,
    action: 'PASSWORD_RESET',
    entityType: 'user',
    entityId: user.id,
    description: `Password reset successfully via email token`,
    severity: 'info'
  });

  logger.info(`Password reset successfully for user: ${user.email}`);

  res.status(200).json({
    success: true,
    message: 'Password reset successfully. You can now log in with your new password.'
  });
});

export default {
  register,
  login,
  refreshToken,
  logout,
  getMe,
  changePassword,
  signup,
  verifyOTP,
  resendOTP,
  getOTPStatus,
  resetPassword
};
