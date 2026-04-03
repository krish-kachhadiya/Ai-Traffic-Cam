import express from 'express';
import violationController from '../controllers/violationController.js';
import { violationReviewValidator, videoUploadValidator, paginationValidator, dateRangeValidator } from '../validators/index.js';
import { validate } from '../utils/helpers.js';
import { authenticate, authorize, isPolice, isAdmin } from '../middleware/auth.js';
import { uploadVideo, uploadEvidence, handleMulterError } from '../middleware/fileUpload.js';
import { uploadLimiter, aiProcessingLimiter } from '../middleware/rateLimiter.js';
import { trackEvidenceAccess, trackViolationReview, trackChallanIssuance } from '../middleware/auditMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// ==================== CITIZEN ROUTES ====================

/**
 * @route   GET /api/v1/violations/my-violations
 * @desc    Get citizen's violations
 * @access  Private (Citizen)
 */
router.get('/my-violations', paginationValidator, validate, violationController.getMyViolations);

/**
 * @route   GET /api/v1/violations/:id
 * @desc    Get single violation details
 * @access  Private (All authenticated users)
 */
router.get('/:id', trackEvidenceAccess('EVIDENCE_VIEWED'), violationController.getViolation);

/**
 * @route   GET /api/v1/violations/:id/pdf
 * @desc    Download E-Challan PDF
 * @access  Private (All authenticated users)
 */
router.get('/:id/pdf', violationController.downloadEChallanPDF);

// ==================== POLICE ROUTES ====================

/**
 * @route   POST /api/v1/violations/upload-video
 * @desc    Upload traffic camera video
 * @access  Private (Police/Admin)
 */
router.post(
  '/upload-video',
  isPolice,
  uploadLimiter,
  handleMulterError(uploadVideo),
  videoUploadValidator,
  validate,
  violationController.uploadTrafficVideo
);

/**
 * @route   POST /api/v1/violations/process-video/:videoId
 * @desc    Trigger AI processing for video
 * @access  Private (Police/Admin)
 */
router.post(
  '/process-video/:videoId',
  isPolice,
  aiProcessingLimiter,
  violationController.processVideo
);

/**
 * @route   GET /api/v1/violations/video-status/:videoId
 * @desc    Get video processing status
 * @access  Private (Police/Admin)
 */
router.get('/video-status/:videoId', isPolice, violationController.getVideoStatus);

/**
 * @route   GET /api/v1/violations/videos
 * @desc    Get uploaded videos
 * @access  Private (Police/Admin)
 */
router.get('/videos/list', isPolice, paginationValidator, validate, violationController.getUploadedVideos);

/**
 * @route   GET /api/v1/violations/pending-review
 * @desc    Get violations pending review
 * @access  Private (Police/Admin)
 */
router.get('/pending-review/list', isPolice, paginationValidator, validate, violationController.getPendingReview);

/**
 * @route   POST /api/v1/violations/:id/review
 * @desc    Review and approve/reject violation
 * @access  Private (Police/Admin)
 */
router.post('/:id/review', isPolice, violationReviewValidator, validate, trackViolationReview(), trackChallanIssuance(), violationController.reviewViolation);

/**
 * @route   POST /api/v1/violations/:id/evidence
 * @desc    Upload evidence (image/video) for a violation
 * @access  Private (Police/Admin)
 */
router.post(
  '/:id/evidence',
  isPolice,
  handleMulterError(uploadEvidence),
  trackEvidenceAccess('EVIDENCE_UPLOADED'),
  violationController.uploadEvidence
);

/**
 * @route   GET /api/v1/violations/:id/evidence
 * @desc    Get evidence URLs for a violation
 * @access  Private (All authenticated users)
 */
router.get(
  '/:id/evidence',
  trackEvidenceAccess('EVIDENCE_VIEWED'),
  violationController.getEvidence
);

/**
 * @route   DELETE /api/v1/violations/:id/evidence/:type
 * @desc    Delete evidence (type: frame or clip)
 * @access  Private (Police/Admin)
 */
router.delete(
  '/:id/evidence/:type',
  isPolice,
  trackEvidenceAccess('EVIDENCE_DELETED'),
  violationController.deleteEvidence
);

// ==================== ADMIN ROUTES ====================

/**
 * @route   GET /api/v1/violations
 * @desc    Get all violations
 * @access  Private (Police/Admin)
 */
router.get('/', isPolice, paginationValidator, dateRangeValidator, validate, violationController.getAllViolations);

/**
 * @route   GET /api/v1/violations/statistics
 * @desc    Get violation statistics
 * @access  Private (Police/Admin)
 */
router.get('/statistics/overview', isPolice, dateRangeValidator, validate, violationController.getViolationStats);

/**
 * @route   GET /api/v1/violations/repeat-offenders
 * @desc    Get repeat offenders list
 * @access  Private (Admin)
 */
router.get('/repeat-offenders/list', isAdmin, violationController.getRepeatOffenders);

export default router;
