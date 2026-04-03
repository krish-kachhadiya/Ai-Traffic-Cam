import violationService from '../services/violationService.js';
import evidenceService from '../services/evidenceService.js';
import aiService from '../services/aiService.js';
import pdfService from '../services/pdfService.js';
import { TrafficVideo } from '../models/index.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import authService from '../services/authService.js';
import logger from '../utils/logger.js';
import path from 'path';
import fs from 'fs';

/**
 * Resolve evidence URL with fallback handling
 * Backend is single source of truth for evidence files
 * 
 * @param {string} cloudinaryUrl - Cloudinary URL if uploaded (can also be relative path)
 * @param {string} localPath - Local file path (relative to uploads/)
 * @param {object} req - Express request object
 * @returns {string|null} - Resolved URL or null if evidence unavailable
 */
function resolveEvidenceUrl(cloudinaryUrl, localPath, req) {
  try {
    // Priority 1: Cloudinary URL exists and is valid absolute URL
    if (cloudinaryUrl && (cloudinaryUrl.startsWith('http://') || cloudinaryUrl.startsWith('https://'))) {
      return cloudinaryUrl;
    }
    
    // Priority 2: cloudinaryUrl is actually a relative path (common pattern)
    // This handles cases where the demo data stores paths in cloudinary_frame_url field
    if (cloudinaryUrl && !cloudinaryUrl.startsWith('http')) {
      localPath = cloudinaryUrl; // Treat it as local path
    }
    
    // Priority 3: Check if local file exists in backend storage
    if (localPath) {
      // Clean path - remove 'uploads/' or 'evidence/' prefixes
      let cleanPath = localPath
        .replace(/\\/g, '/')
        .replace(/^uploads\//, '')
        .replace(/^evidence\//, '');
      
      // Build absolute file path in backend uploads directory
      const absolutePath = path.join(process.cwd(), 'uploads', 'evidence', cleanPath);
      
      // Check file existence
      if (fs.existsSync(absolutePath)) {
        // File exists, return backend-served URL
        return `${req.protocol}://${req.get('host')}/uploads/evidence/${cleanPath}`;
      } else {
        logger.warn(`[Evidence Resolver] Evidence file not found: ${absolutePath}`);
      }
    }
    
    // No evidence available
    return null;
  } catch (error) {
    // Never throw - graceful degradation
    logger.error(`[Evidence Resolver] Error resolving evidence: ${error.message}`);
    return null;
  }
}

/**
 * Format violation(s) with proper evidence URLs
 * @param {Object|Array} data - Single violation or array of violations
 * @param {Object} req - Express request object
 * @returns {Object|Array} - Formatted violation(s)
 */
function formatViolationsWithEvidence(data, req) {
  const formatSingle = (violation) => {
    if (!violation) return violation;
    
    // Convert to plain object if Sequelize model
    const v = violation.toJSON ? violation.toJSON() : violation;
    
    // Resolve evidence URLs
    let evidenceImageUrl = null;
    let evidenceClipUrl = null;
    
    // CRITICAL FIX: Prioritize evidence_image_url from AI (already uploaded)
    // Priority chain: metadata.evidence_image_url > cloudinaryFrameUrl > annotated_path > snapshot_path > evidenceFramePath
    if (v.aiDetectionMetadata?.evidence_image_url) {
      // AI service uploaded directly - prefer this (most reliable)
      evidenceImageUrl = resolveEvidenceUrl(v.aiDetectionMetadata.evidence_image_url, null, req);
    } else if (v.cloudinaryFrameUrl) {
      // Backend uploaded to Cloudinary after processing
      evidenceImageUrl = resolveEvidenceUrl(v.cloudinaryFrameUrl, null, req);
    } else if (v.aiDetectionMetadata?.annotated_path) {
      // Relative path from AI - resolve to backend URL
      evidenceImageUrl = resolveEvidenceUrl(null, v.aiDetectionMetadata.annotated_path, req);
    } else if (v.aiDetectionMetadata?.snapshot_path) {
      // Fallback to snapshot
      evidenceImageUrl = resolveEvidenceUrl(null, v.aiDetectionMetadata.snapshot_path, req);
    } else if (v.evidenceFramePath) {
      // Legacy field
      evidenceImageUrl = resolveEvidenceUrl(null, v.evidenceFramePath, req);
    }
    
    // Priority for clip evidence: metadata.evidence_video_clip_path > cloudinaryClipUrl > evidenceVideoClipPath
    if (v.aiDetectionMetadata?.evidence_video_clip_path) {
      evidenceClipUrl = resolveEvidenceUrl(v.aiDetectionMetadata.evidence_video_clip_path, null, req);
    } else if (v.cloudinaryClipUrl) {
      evidenceClipUrl = resolveEvidenceUrl(v.cloudinaryClipUrl, null, req);
    } else if (v.evidenceVideoClipPath) {
      evidenceClipUrl = resolveEvidenceUrl(null, v.evidenceVideoClipPath, req);
    }
    
    // Add resolved URLs + coordinate metadata to response
    return {
      ...v,
      evidenceImageUrl,
      evidenceClipUrl,
      hasEvidence: !!(evidenceImageUrl || evidenceClipUrl),
      // Pass through coordinate metadata for frontend
      frameWidth: v.aiDetectionMetadata?.frame_width,
      frameHeight: v.aiDetectionMetadata?.frame_height,
      bboxCoordinateSpace: v.aiDetectionMetadata?.bbox_coordinate_space || 'original_frame'
    };
  };
  
  // Handle array or single object
  if (Array.isArray(data)) {
    return data.map(formatSingle);
  } else if (data && typeof data === 'object') {
    // Check if it's paginated response
    if (data.data && Array.isArray(data.data)) {
      return {
        ...data,
        data: data.data.map(formatSingle)
      };
    }
    // Single violation
    return formatSingle(data);
  }
  
  return data;
}

/**
 * Get citizen's violations
 * GET /api/v1/violations/my-violations
 */
export const getMyViolations = asyncHandler(async (req, res) => {
  const result = await violationService.getCitizenViolations(req.userId, req.query);
  
  // Format violations with evidence URLs
  const formattedResult = formatViolationsWithEvidence(result, req);
  
  res.status(200).json({
    success: true,
    data: formattedResult
  });
});

/**
 * Get single violation details
 * GET /api/v1/violations/:id
 */
export const getViolation = asyncHandler(async (req, res) => {
  const violation = await violationService.getViolationById(
    req.params.id,
    req.userId,
    req.userRole
  );
  
  // Format violation with evidence URLs
  const formattedViolation = formatViolationsWithEvidence(violation, req);
  
  res.status(200).json({
    success: true,
    data: { violation: formattedViolation }
  });
});

/**
 * Get all violations (Police/Admin)
 * GET /api/v1/violations
 */
export const getAllViolations = asyncHandler(async (req, res) => {
  const result = await violationService.getAllViolations(req.query);
  
  // Format violations with evidence URLs
  const formattedResult = formatViolationsWithEvidence(result, req);
  
  res.status(200).json({
    success: true,
    data: formattedResult
  });
});

/**
 * Get pending review violations (Police/Admin)
 * GET /api/v1/violations/pending-review
 */
export const getPendingReview = asyncHandler(async (req, res) => {
  const result = await violationService.getAllViolations({
    ...req.query,
    status: 'pending_review'
  });
  
  // Format violations with evidence URLs
  const formattedResult = formatViolationsWithEvidence(result, req);
  
  res.status(200).json({
    success: true,
    data: formattedResult
  });
});

/**
 * Review violation (Police/Admin)
 * POST /api/v1/violations/:id/review
 */
export const reviewViolation = asyncHandler(async (req, res) => {
  const violation = await violationService.reviewViolation(
    req.params.id,
    req.body,
    req.userId,
    req
  );
  
  res.status(200).json({
    success: true,
    message: `Violation ${req.body.status} successfully.`,
    data: { violation }
  });
});

/**
 * Upload traffic video (Police)
 * POST /api/v1/violations/upload-video
 */
export const uploadTrafficVideo = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please upload a video file.', 400, 'NO_FILE');
  }

  const { location, cameraId, latitude, longitude, recordingStartTime, recordingEndTime } = req.body;

  // Create video record
  const video = await TrafficVideo.create({
    uploadedBy: req.userId,
    fileName: req.file.filename,
    originalName: req.file.originalname,
    filePath: req.file.path,
    fileSize: req.file.size,
    mimeType: req.file.mimetype,
    location,
    cameraId,
    latitude: latitude ? parseFloat(latitude) : null,
    longitude: longitude ? parseFloat(longitude) : null,
    recordingStartTime: recordingStartTime ? new Date(recordingStartTime) : null,
    recordingEndTime: recordingEndTime ? new Date(recordingEndTime) : null,
    processingStatus: 'pending'
  });

  // Log upload
  await authService.logAuditEvent({
    userId: req.userId,
    action: 'VIDEO_UPLOADED',
    entityType: 'traffic_video',
    entityId: video.id,
    description: `Traffic video uploaded: ${req.file.originalname}`,
    req
  });

  logger.info(`Traffic video uploaded: ${video.id}`);

  res.status(201).json({
    success: true,
    message: 'Video uploaded successfully. Processing will begin shortly.',
    data: { video }
  });
});

/**
 * Trigger AI processing for video (Police)
 * POST /api/v1/violations/process-video/:videoId
 */
export const processVideo = asyncHandler(async (req, res) => {
  const video = await TrafficVideo.findByPk(req.params.videoId);

  if (!video) {
    throw new AppError('Video not found.', 404, 'VIDEO_NOT_FOUND');
  }

  if (video.processingStatus === 'processing') {
    throw new AppError('Video is already being processed.', 400, 'ALREADY_PROCESSING');
  }

  if (video.processingStatus === 'completed') {
    throw new AppError('Video has already been processed.', 400, 'ALREADY_PROCESSED');
  }

  // Log processing start
  await authService.logAuditEvent({
    userId: req.userId,
    action: 'AI_PROCESSING_STARTED',
    entityType: 'traffic_video',
    entityId: video.id,
    description: `AI processing started for video: ${video.originalName}`,
    req
  });

  // Start AI processing (async)
  res.status(202).json({
    success: true,
    message: 'AI processing initiated. You will be notified when complete.',
    data: { videoId: video.id, status: 'processing' }
  });

  // Process in background
  aiService.processVideo(video.id, video.filePath, {
    location: video.location,
    cameraId: video.cameraId,
    latitude: video.latitude,
    longitude: video.longitude,
    recordingStartTime: video.recordingStartTime
  }).catch(error => {
    logger.error(`Background video processing failed: ${video.id}`, error);
  });
});

/**
 * Get video processing status
 * GET /api/v1/violations/video-status/:videoId
 */
export const getVideoStatus = asyncHandler(async (req, res) => {
  const video = await TrafficVideo.findByPk(req.params.videoId, {
    include: [{
      model: (await import('../models/index.js')).Violation,
      as: 'violations',
      attributes: ['id', 'violationType', 'aiConfidenceScore', 'status', 'challanNumber']
    }]
  });

  if (!video) {
    throw new AppError('Video not found.', 404, 'VIDEO_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: { video }
  });
});

/**
 * Get violation statistics (Police/Admin)
 * GET /api/v1/violations/statistics
 */
export const getViolationStats = asyncHandler(async (req, res) => {
  const stats = await violationService.getViolationStats(req.query);
  
  res.status(200).json({
    success: true,
    data: { stats }
  });
});

/**
 * Get repeat offenders (Admin)
 * GET /api/v1/violations/repeat-offenders
 */
export const getRepeatOffenders = asyncHandler(async (req, res) => {
  const { minViolations = 3, limit = 20 } = req.query;
  const offenders = await violationService.getRepeatOffenders(
    parseInt(minViolations),
    parseInt(limit)
  );
  
  res.status(200).json({
    success: true,
    data: { offenders }
  });
});

/**
 * Get uploaded videos (Police)
 * GET /api/v1/violations/videos
 */
export const getUploadedVideos = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, sortBy = 'createdAt', sortOrder = 'DESC' } = req.query;
  const offset = (page - 1) * limit;

  const whereClause = {};
  
  // Police can only see their own uploads, admin sees all
  if (req.userRole === 'police') {
    whereClause.uploadedBy = req.userId;
  }

  if (status) {
    whereClause.processingStatus = status;
  }

  const { Op } = await import('sequelize');
  const { count, rows } = await TrafficVideo.findAndCountAll({
    where: whereClause,
    include: [{
      model: (await import('../models/index.js')).User,
      as: 'uploader',
      attributes: ['id', 'firstName', 'lastName', 'badgeNumber']
    }],
    order: [[sortBy, sortOrder]],
    limit: parseInt(limit),
    offset
  });

  const { buildPaginationResponse } = await import('../utils/helpers.js');

  res.status(200).json({
    success: true,
    data: buildPaginationResponse(rows, parseInt(page), parseInt(limit), count)
  });
});

/**
 * Upload evidence for a violation (Police/Admin)
 * POST /api/v1/violations/:id/evidence
 */
export const uploadEvidence = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const files = req.files;

  if (!files || files.length === 0) {
    throw new AppError('No files uploaded', 400, 'NO_FILES');
  }

  logger.info(`[Evidence Upload] Uploading ${files.length} file(s) for violation ${id}`);

  // Upload multiple files
  const result = await evidenceService.uploadMultipleEvidence(id, files);

  res.status(200).json({
    success: true,
    message: `Successfully uploaded ${result.totalUploaded} file(s)`,
    data: {
      violation: result.violation,
      results: result.results,
      errors: result.errors,
      summary: {
        totalUploaded: result.totalUploaded,
        totalFailed: result.totalFailed,
        hasFrameEvidence: !!result.violation.cloudinaryFrameUrl,
        hasClipEvidence: !!result.violation.cloudinaryClipUrl
      }
    }
  });
});

/**
 * Get evidence URLs for a violation
 * GET /api/v1/violations/:id/evidence
 */
export const getEvidence = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  const evidenceData = await evidenceService.getEvidenceUrls(id);

  res.status(200).json({
    success: true,
    data: evidenceData
  });
});

/**
 * Delete evidence from a violation (Police/Admin)
 * DELETE /api/v1/violations/:id/evidence/:type
 */
export const deleteEvidence = asyncHandler(async (req, res) => {
  const { id, type } = req.params;

  if (!['frame', 'clip'].includes(type)) {
    throw new AppError('Invalid evidence type. Must be "frame" or "clip"', 400, 'INVALID_TYPE');
  }

  const violation = await evidenceService.deleteEvidence(id, type);

  res.status(200).json({
    success: true,
    message: `Evidence ${type} deleted successfully`,
    data: { violation }
  });
});

/**
 * Download E-Challan PDF
 * GET /api/v1/violations/:id/pdf
 */
export const downloadEChallanPDF = asyncHandler(async (req, res) => {
  // Get violation with all associations
  const violation = await violationService.getViolationById(
    req.params.id,
    req.userId,
    req.userRole
  );

  // Generate PDF
  const pdfDoc = await pdfService.generateEChallan(violation);

  // Set response headers for PDF download
  const filename = `e-challan_${violation.challanNumber || req.params.id}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  
  // Pipe PDF to response
  pdfDoc.pipe(res);
});

export default {
  getMyViolations,
  getViolation,
  getAllViolations,
  getPendingReview,
  reviewViolation,
  uploadTrafficVideo,
  processVideo,
  getVideoStatus,
  getViolationStats,
  getRepeatOffenders,
  getUploadedVideos,
  uploadEvidence,
  getEvidence,
  deleteEvidence,
  downloadEChallanPDF
};
