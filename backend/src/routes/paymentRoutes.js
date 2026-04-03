import express from 'express';
import paymentController from '../controllers/paymentController.js';
import { paymentInitValidator, paginationValidator, dateRangeValidator } from '../validators/index.js';
import { validate } from '../utils/helpers.js';
import { authenticate, isAdmin } from '../middleware/auth.js';
import { paymentLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// PRODUCTION SECURITY: Rate limit payment operations
router.use(paymentLimiter);

// ==================== CITIZEN ROUTES ====================

/**
 * @route   POST /api/v1/payments/initiate
 * @desc    Initialize payment for a violation (body contains violationId)
 * @access  Private (Citizen)
 */
router.post('/initiate', paymentInitValidator, validate, paymentController.initiatePayment);

/**
 * @route   POST /api/v1/payments/violation/:violationId/initiate
 * @desc    Initialize payment for a violation (URL param)
 * @access  Private (Citizen)
 */
router.post('/violation/:violationId/initiate', async (req, res, next) => {
  // Add violationId from URL param to body for compatibility
  req.body.violationId = req.params.violationId;
  next();
}, paymentController.initiatePayment);

/**
 * @route   POST /api/v1/payments/:id/confirm
 * @desc    Confirm payment completion
 * @access  Private (Citizen)
 */
router.post('/:id/confirm', paymentController.confirmPayment);

/**
 * @route   GET /api/v1/payments/my-payments
 * @desc    Get citizen's payment history
 * @access  Private (Citizen)
 */
router.get('/my-payments', paginationValidator, validate, paymentController.getMyPayments);

/**
 * @route   GET /api/v1/payments/:id
 * @desc    Get single payment details
 * @access  Private (All authenticated users)
 */
router.get('/:id', paymentController.getPayment);

// ==================== ADMIN ROUTES ====================

/**
 * @route   GET /api/v1/payments
 * @desc    Get all payments
 * @access  Private (Admin)
 */
router.get('/', isAdmin, paginationValidator, dateRangeValidator, validate, paymentController.getAllPayments);

/**
 * @route   GET /api/v1/payments/statistics
 * @desc    Get payment statistics
 * @access  Private (Admin)
 */
router.get('/statistics/overview', isAdmin, dateRangeValidator, validate, paymentController.getPaymentStats);

export default router;
