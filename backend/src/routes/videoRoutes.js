// Video Routes - Traffic video upload and management
import { Router } from 'express';
import * as videoController from '../controllers/videoController.js';
import { authenticate, isPolice } from '../middleware/auth.js';
import { uploadVideo, handleMulterError } from '../middleware/fileUpload.js';
import { trackEvidenceAccess } from '../middleware/auditMiddleware.js';

const router = Router();

// Helper middleware to allow authentication via query parameter
// This is required for HTML5 video players which cannot send custom headers
const allowQueryToken = (req, res, next) => {
  if (req.query.token && !req.headers.authorization) {
    req.headers.authorization = `Bearer ${req.query.token}`;
  }
  next();
};

/**
 * @route   GET /api/videos/stats
 * @desc    Get video processing statistics
 * @access  Police, Admin
 */
router.get('/stats', authenticate, isPolice, videoController.getStats);

/**
 * @route   GET /api/videos/dashboard
 * @desc    Get police dashboard overview data
 * @access  Police, Admin
 */
router.get('/dashboard', authenticate, isPolice, async (req, res) => {
  try {
    const { Violation, Dispute, Payment, TrafficVideo } = await import('../models/index.js');
    const sequelize = (await import('../config/database.js')).default;

    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfDay = new Date(new Date().setHours(0, 0, 0, 0));

    // Violation counts
    const violationStats = await Violation.findOne({
      attributes: [
        [sequelize.fn('COUNT', sequelize.col('id')), 'total'],
        [sequelize.fn('COUNT', sequelize.literal("CASE WHEN status = 'pending_review' THEN 1 END")), 'pending'],
        [sequelize.fn('COUNT', sequelize.literal(`CASE WHEN created_at >= '${startOfDay.toISOString()}' THEN 1 END`)), 'today'],
        [sequelize.fn('COUNT', sequelize.literal(`CASE WHEN created_at >= '${startOfMonth.toISOString()}' THEN 1 END`)), 'thisMonth']
      ]
    });

    // Dispute counts
    const disputeStats = await Dispute.findOne({
      attributes: [
        [sequelize.fn('COUNT', sequelize.col('id')), 'total'],
        [sequelize.fn('COUNT', sequelize.literal("CASE WHEN status IN ('pending', 'under_review') THEN 1 END")), 'pending']
      ]
    });

    // Payment stats
    const paymentStats = await Payment.findOne({
      where: { status: 'completed' },
      attributes: [
        [sequelize.fn('COUNT', sequelize.col('id')), 'totalPayments'],
        [sequelize.fn('SUM', sequelize.col('total_amount')), 'totalCollection']
      ]
    });

    // Video processing stats
    const videoStats = await TrafficVideo.findOne({
      attributes: [
        [sequelize.fn('COUNT', sequelize.col('id')), 'total'],
        [sequelize.fn('COUNT', sequelize.literal("CASE WHEN processing_status = 'processing' THEN 1 END")), 'processing'],
        [sequelize.fn('COUNT', sequelize.literal("CASE WHEN processing_status = 'pending' THEN 1 END")), 'pending']
      ]
    });

    res.status(200).json({
      success: true,
      data: {
        violations: {
          total: parseInt(violationStats?.dataValues?.total || 0),
          pending: parseInt(violationStats?.dataValues?.pending || 0),
          today: parseInt(violationStats?.dataValues?.today || 0),
          thisMonth: parseInt(violationStats?.dataValues?.thisMonth || 0)
        },
        disputes: {
          total: parseInt(disputeStats?.dataValues?.total || 0),
          pending: parseInt(disputeStats?.dataValues?.pending || 0)
        },
        payments: {
          total: parseInt(paymentStats?.dataValues?.totalPayments || 0),
          collection: parseFloat(paymentStats?.dataValues?.totalCollection || 0)
        },
        videos: {
          total: parseInt(videoStats?.dataValues?.total || 0),
          processing: parseInt(videoStats?.dataValues?.processing || 0),
          pending: parseInt(videoStats?.dataValues?.pending || 0)
        }
      }
    });
  } catch (error) {
    console.error('Police dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data'
    });
  }
});



/**
 * @route   POST /api/videos/upload
 * @desc    Upload a new traffic video for AI processing
 * @access  Police, Admin
 * @body    multipart/form-data
 * - video: Video file (required, MP4/AVI/MOV/MKV/WebM, max 100MB)
 * - location: Location description (optional)
 * - cameraId: Camera identifier (optional)
 * - latitude: GPS latitude (optional, -90 to 90)
 * - longitude: GPS longitude (optional, -180 to 180)
 * - capturedAt: When video was captured (optional, ISO date)
 * - duration: Video duration in seconds (optional)
 */
router.post(
  '/upload',
  authenticate,
  isPolice,
  handleMulterError(uploadVideo),
  videoController.uploadVideo
);

/**
 * @route   GET /api/videos
 * @desc    Get all uploaded videos with pagination
 * @access  Police (own videos), Admin (all videos)
 * @query   page: Page number (default: 1)
 * limit: Items per page (default: 10)
 * status: Filter by processing status (pending/processing/completed/failed)
 * startDate: Filter by start date (ISO date)
 * endDate: Filter by end date (ISO date)
 */
router.get('/', authenticate, isPolice, videoController.getVideos);

/**
 * @route   GET /api/videos/:id
 * @desc    Get a single video by ID
 * @access  Police (own videos), Admin (all videos)
 */
router.get('/:id', authenticate, isPolice, videoController.getVideo);

/**
 * @route   GET /api/videos/:id/status
 * @desc    Get video processing status
 * @access  Police (own videos), Admin (all videos)
 */
router.get('/:id/status', authenticate, isPolice, videoController.getVideoStatus);

/**
 * @route   POST /api/videos/:id/retry
 * @desc    Retry failed video processing
 * @access  Police (own videos), Admin (all videos)
 */
router.post('/:id/retry', authenticate, isPolice, videoController.retryProcessing);

/**
 * @route   DELETE /api/videos/:id
 * @desc    Delete a video (admin only)
 * @access  Admin
 */
router.delete('/:id', authenticate, isPolice, videoController.deleteVideo);

/**
 * @route   GET /api/videos/:id/stream
 * @desc    Stream video file for playback
 * @access  Police (own videos), Admin (all videos)
 * @note    Uses allowQueryToken middleware to support HTML5 video players
 */
router.get('/:id/stream', allowQueryToken, authenticate, isPolice, trackEvidenceAccess('EVIDENCE_VIEWED'), videoController.streamVideo);

/**
 * @route   GET /api/videos/:id/detections
 * @desc    Get AI detection data for video overlay visualization
 * @access  Police (own videos), Admin (all videos)
 */
router.get('/:id/detections', authenticate, isPolice, videoController.getVideoDetections);


export default router;