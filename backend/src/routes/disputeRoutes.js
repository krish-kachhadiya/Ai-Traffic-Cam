import express from 'express';
import disputeController from '../controllers/disputeController.js';
import { disputeValidator, disputeReviewValidator, paginationValidator, dateRangeValidator } from '../validators/index.js';
import { validate } from '../utils/helpers.js';
import { authenticate, isPolice, isAdmin } from '../middleware/auth.js';
import { uploadMultipleDocuments, handleMulterError } from '../middleware/fileUpload.js';
import { trackDisputeResolution } from '../middleware/auditMiddleware.js';
import { sanitizeInputMiddleware } from '../middleware/sanitizer.js';
const router = express.Router();

// All routes require authentication
router.use(authenticate);

// ==================== CITIZEN ROUTES ====================

/**
 * @route   POST /api/v1/disputes
 * @desc    File a new dispute
 * @access  Private (Citizen)
 * @security Input sanitization applied to detailedExplanation
 */
router.post(
  '/',
  handleMulterError(uploadMultipleDocuments),
  sanitizeInputMiddleware(['detailedExplanation']), // Prevent XSS attacks
  disputeValidator,
  validate,
  disputeController.fileDispute
);

/**
 * @route   GET /api/v1/disputes/my-disputes
 * @desc    Get citizen's disputes
 * @access  Private (Citizen)
 */
router.get('/my-disputes', paginationValidator, validate, disputeController.getMyDisputes);

// ==================== POLICE/ADMIN ROUTES ====================
// IMPORTANT: Specific routes must come BEFORE parameterized routes (like /:id)

/**
 * @route   GET /api/v1/disputes
 * @desc    Get all disputes
 * @access  Private (Police/Admin)
 */
router.get('/', isPolice, paginationValidator, dateRangeValidator, validate, disputeController.getAllDisputes);

/**
 * @route   GET /api/v1/disputes/pending
 * @desc    Get pending disputes
 * @access  Private (Police/Admin)
 */
router.get('/pending', isPolice, paginationValidator, validate, disputeController.getPendingDisputes);

/**
 * @route   GET /api/v1/disputes/statistics
 * @desc    Get dispute statistics
 * @access  Private (Admin)
 */
router.get('/statistics/overview', isAdmin, dateRangeValidator, validate, disputeController.getDisputeStats);

/**
 * @route   GET /api/v1/disputes/:id
 * @desc    Get single dispute details
 * @access  Private (All authenticated users)  * NOTE: This comes AFTER specific routes to avoid matching paths like /pending as IDs
 */
router.get('/:id', disputeController.getDispute);

/**
 * @route   POST /api/v1/disputes/:id/review
 * @desc    Review dispute (complex review with fine adjustments)
 * @access  Private (Police/Admin)
 */
router.post('/:id/review', isPolice, disputeReviewValidator, validate, disputeController.reviewDispute);

/**
 * @route   PUT /api/v1/disputes/:id/resolve
 * @desc    Resolve dispute (simple accept/reject)
 * @access  Private (Police/Admin)
 * @security Input sanitization applied to resolutionNote
 */
router.put('/:id/resolve', 
  isPolice, 
  sanitizeInputMiddleware(['resolutionNote']), // Prevent XSS attacks
  trackDisputeResolution(), 
  disputeController.resolveDispute
);

export default router;
