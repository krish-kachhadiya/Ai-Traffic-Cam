import express from 'express';
import authController from '../controllers/authController.js';
import { 
  loginValidator, 
  registerValidator, 
  refreshTokenValidator, 
  changePasswordValidator,
  signupValidator,
  verifyOTPValidator,
  resendOTPValidator,
  otpStatusValidator
} from '../validators/index.js';
import { validate } from '../utils/helpers.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { trackAuthentication } from '../middleware/auditMiddleware.js';

const router = express.Router();

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new citizen
 * @access  Public
 */
router.post('/register', authLimiter, registerValidator, validate, authController.register);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Login user (unified login - auto-detects role)
 * @access  Public
 */
router.post('/login', authLimiter, loginValidator, validate, trackAuthentication(), authController.login);

/**
 * @route   POST /api/v1/auth/refresh-token
 * @desc    Refresh access token
 * @access  Public
 */
router.post('/refresh-token', refreshTokenValidator, validate, authController.refreshToken);

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Logout user
 * @access  Private
 */
router.post('/logout', authenticate, authController.logout);

/**
 * @route   GET /api/v1/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', authenticate, authController.getMe);

/**
 * @route   POST /api/v1/auth/change-password
 * @desc    Change user password
 * @access  Private
 */
router.post('/change-password', authenticate, changePasswordValidator, validate, authController.changePassword);

// ==================== OTP-BASED SIGNUP ROUTES ====================

/**
 * @route   POST /api/v1/auth/signup
 * @desc    Signup with OTP verification (for male users)
 * @access  Public
 */
router.post('/signup', authLimiter, signupValidator, validate, authController.signup);

/**
 * @route   POST /api/v1/auth/verify-otp
 * @desc    Verify OTP and activate account
 * @access  Public
 */
router.post('/verify-otp', authLimiter, verifyOTPValidator, validate, authController.verifyOTP);

/**
 * @route   POST /api/v1/auth/resend-otp
 * @desc    Resend OTP verification code
 * @access  Public
 */
router.post('/resend-otp', authLimiter, resendOTPValidator, validate, authController.resendOTP);

/**
 * @route   POST /api/v1/auth/otp-status
 * @desc    Get OTP status for an email
 * @access  Public
 */
router.post('/otp-status', otpStatusValidator, validate, authController.getOTPStatus);

/**
 * @route   POST /api/v1/auth/reset-password
 * @desc    Reset password using token from email
 * @access  Public
 */
router.post('/reset-password', authLimiter, authController.resetPassword);

export default router;
