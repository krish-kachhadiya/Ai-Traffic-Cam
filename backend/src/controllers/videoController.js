// Video Controller - Fixed for "Broken Image" Issue
import videoService from '../services/videoService.js';
import { deleteFile } from '../middleware/fileUpload.js';
// Explicitly import Violation model
import { Violation } from '../models/index.js'; 
import path from 'path';
import fs from 'fs';

// --- VIOLATION TYPE LABEL MAPPING ---
// Maps backend violation types to human-readable labels
const VIOLATION_LABELS = {
  'red_light': 'RED LIGHT JUMP',
  'signal_jump': 'SIGNAL JUMP',
  'wrong_way': 'WRONG WAY',
  'no_helmet': 'NO HELMET',
  'no_seatbelt': 'NO SEATBELT',
  'speed_violation': 'SPEEDING',
  'triple_riding': 'TRIPLE RIDING',
  'lane_violation': 'LANE VIOLATION',
  'illegal_parking': 'ILLEGAL PARKING',
  'parking_violation': 'PARKING VIOLATION',
  'zebra_crossing': 'ZEBRA CROSSING VIOLATION',
  'no_license_plate': 'NO LICENSE PLATE',
  'mobile_phone_use': 'MOBILE PHONE USE',
  'other': 'OTHER VIOLATION'
};

/**
 * Get human-readable label for violation type
 * CRITICAL: Never override the actual violation_type, only provide display label
 */
function getViolationLabel(violationType) {
  if (!violationType) return 'UNKNOWN';
  const normalized = violationType.toLowerCase().trim();
  return VIOLATION_LABELS[normalized] || violationType.toUpperCase().replace(/_/g, ' ');
}

/**
 * Convert a path to a fully qualified URL
 * Handles: Cloudinary URLs, absolute URLs, local paths
 * CRITICAL: Backward safety - never return empty string, return null if invalid
 */
function makeFullUrl(pathOrUrl, req) {
  if (!pathOrUrl) return null;
  
  // Normalize slashes
  let normalized = pathOrUrl.replace(/\\/g, '/');
  
  // Already a full URL (Cloudinary, S3, etc.)
  if (normalized.startsWith('http://') || normalized.startsWith('https://')) {
    return normalized;
  }
  
  // Clean up path
  let cleanPath = normalized.replace(/^uploads\//, '');
  
  // Build full URL from local path
  return `${req.protocol}://${req.get('host')}/uploads/${cleanPath}`;
}

/**
 * Resolve evidence URL with fallback handling
 * Priority: Cloudinary URL > Local file (if exists) > null
 * 
 * @param {string} cloudinaryUrl - Cloudinary URL if uploaded
 * @param {string} localPath - Local file path (relative to uploads/)
 * @param {object} req - Express request object
 * @returns {string|null} - Resolved URL or null if evidence unavailable
 */
function resolveEvidenceUrl(cloudinaryUrl, localPath, req) {
  try {
    // Priority 1: Cloudinary URL exists and is valid
    if (cloudinaryUrl && (cloudinaryUrl.startsWith('http://') || cloudinaryUrl.startsWith('https://'))) {
      return cloudinaryUrl;
    }
    
    // Priority 2: Check if local file exists
    if (localPath) {
      // Clean up path
      let cleanPath = localPath.replace(/\\/g, '/').replace(/^uploads\//, '').replace(/^evidence\//, '');
      
      // Build absolute file path
      const absolutePath = path.join(process.cwd(), 'uploads', 'evidence', cleanPath);
      
      // Check file existence (synchronous for simplicity, minimal performance impact)
      if (fs.existsSync(absolutePath)) {
        // File exists, return backend-served URL
        return `${req.protocol}://${req.get('host')}/uploads/evidence/${cleanPath}`;
      }
    }
    
    // No evidence available
    return null;
  } catch (error) {
    // Never throw - graceful degradation
    console.error(`[Evidence Resolver] Error resolving evidence: ${error.message}`);
    return null;
  }
}

/**
 * Upload a new traffic video
 * POST /api/videos/upload
 */
export const uploadVideo = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No video file provided',
        error: { code: 'NO_FILE', details: 'Please upload a video file' }
      });
    }

    const allowedTypes = ['video/mp4', 'video/avi', 'video/mov', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska', 'video/mkv', 'video/webm'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      await deleteFile(req.file.path);
      return res.status(400).json({
        success: false,
        message: 'Invalid file type',
        error: { code: 'INVALID_FILE_TYPE', details: `File type ${req.file.mimetype} is not allowed.` }
      });
    }

    const { location, cameraId, latitude, longitude, capturedAt, duration } = req.body;
    // Normalize path to use forward slashes immediately
    const normalizedPath = req.file.path.split(path.sep).join('/');

    const videoData = {
      fileName: req.file.filename,
      originalName: req.file.originalname,
      filePath: normalizedPath, 
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      duration: duration ? parseFloat(duration) : null,
      location: location || null,
      cameraId: cameraId || null,
      latitude: latitude ? parseFloat(latitude) : null,
      longitude: longitude ? parseFloat(longitude) : null,
      capturedAt: capturedAt ? new Date(capturedAt) : new Date()
    };

    const video = await videoService.createVideoRecord(videoData, req.user.id);

    // Trigger AI processing
    const aiResult = await videoService.triggerAIProcessing(video.id, video.filePath, {
      uploadedBy: req.user.id,
      uploaderBadge: req.user.badgeNumber,
      location: video.location,
      cameraId: video.cameraId,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    const processingStatus = aiResult.status || 'queued';
    const httpStatus = processingStatus === 'invalid_video' ? 422 : 202;

    res.status(httpStatus).json({
      success: processingStatus !== 'invalid_video',
      message: processingStatus === 'invalid_video' ? `Validation failed: ${aiResult.error}` : 'Video uploaded. AI processing initiated.',
      data: {
        video: {
          id: video.id,
          fileName: video.fileName,
          processingStatus: processingStatus,
          createdAt: video.createdAt
        }
      }
    });

  } catch (error) {
    console.error('[VideoController] Upload error:', error);
    if (req.file) await deleteFile(req.file.path);
    res.status(500).json({ success: false, message: 'Failed to upload video' });
  }
};

/**
 * Get AI detection data
 * GET /api/videos/:id/detections
 * * FIX: Normalizes backslashes to forward slashes for URLs
 */
export const getVideoDetections = async (req, res) => {
  try {
    const { id } = req.params;
    
    // 1. Get Video Metadata
    const video = await videoService.getVideoById(id);
    if (!video) {
      return res.status(404).json({ success: false, message: 'Video not found' });
    }
    
    const aiMetadata = video.aiProcessingMetadata || {};
    const storedDetections = aiMetadata.detections || [];
    
    // 2. Fetch Violations
    const violations = await Violation.findAll({
      where: { videoId: id },
      order: [['frameNumber', 'ASC']]
    });
    
    // 3. Format for Frontend - Clean API Response Shape
    const formattedViolations = violations.map(v => {
      // --- EVIDENCE URL RESOLUTION (with fallback handling) ---
      // Priority: Cloudinary URL > Local file check > null
      let evidenceImageUrl = null;
      
      if (v.cloudinaryFrameUrl) {
        // Priority 1: Cloudinary URL (always use if available)
        evidenceImageUrl = resolveEvidenceUrl(v.cloudinaryFrameUrl, null, req);
      } else if (v.aiDetectionMetadata?.annotated_path) {
        // Priority 2: Annotated path from AI metadata
        evidenceImageUrl = resolveEvidenceUrl(null, v.aiDetectionMetadata.annotated_path, req);
      } else if (v.aiDetectionMetadata?.snapshot_path) {
        // Priority 3: Snapshot path from AI metadata
        evidenceImageUrl = resolveEvidenceUrl(null, v.aiDetectionMetadata.snapshot_path, req);
      } else if (v.evidenceFramePath) {
        // Priority 4: Legacy evidence frame path
        evidenceImageUrl = resolveEvidenceUrl(null, v.evidenceFramePath, req);
      }
      // If no evidence found or file missing, evidenceImageUrl will be null
      
      // --- CLIP URL (Secondary evidence) ---
      let evidenceClipUrl = null;
      if (v.cloudinaryClipUrl) {
        evidenceClipUrl = resolveEvidenceUrl(v.cloudinaryClipUrl, null, req);
      } else if (v.evidenceVideoClipPath) {
        evidenceClipUrl = resolveEvidenceUrl(null, v.evidenceVideoClipPath, req);
      }
      
      // --- TIMESTAMP HANDLING (CRITICAL) ---
      // Only include timestamp if it exists and is non-zero
      const timestamp = v.frameTimestamp;
      const hasValidTimestamp = timestamp !== null && timestamp !== undefined && timestamp > 0;
      
      // --- BUILD CLEAN RESPONSE OBJECT ---
      const violation = {
        id: v.id,
        violation_type: v.violationType,  // CRITICAL: Exact DB value, never override
        violationLabel: getViolationLabel(v.violationType),  // Human-readable label
        frameNumber: v.frameNumber,
        vehicle_number: v.detectedVehicleNumber,
        confidence: v.aiConfidenceScore,
        fineAmount: v.fineAmount,
        status: v.status,
        
        // Evidence (single canonical field)
        evidenceImageUrl: evidenceImageUrl,  // CRITICAL: Single source of truth
        evidenceClipUrl: evidenceClipUrl,
        
        // AI Metadata
        track_id: v.aiDetectionMetadata?.track_id,
        bbox: v.aiDetectionMetadata?.bounding_box,
        
        // Additional Info
        challanNumber: v.challanNumber,
        dueDate: v.dueDate,
        aiExplanation: v.aiExplanation
      };
      
      // CRITICAL: Only add timestamp if valid (not null, not 0)
      if (hasValidTimestamp) {
        violation.frame_timestamp = timestamp;
        violation.timestamp = timestamp;  // Alias for backward compatibility
      }
      
      return violation;
    });
    
    res.status(200).json({
      success: true,
      data: {
        videoId: id,
        detections: storedDetections,
        violations: formattedViolations,
        violationCount: violations.length,
        hasDetectionData: violations.length > 0 || storedDetections.length > 0,
        metadata: aiMetadata
      }
    });
    
  } catch (error) {
    console.error('[VideoController] Get detections error:', error);
    res.status(500).json({ success: false, message: 'Failed to get detection data' });
  }
};

/**
 * Stream video file for playback
 * GET /api/videos/:id/stream
 * Prioritizes Cloudinary URL, falls back to local file
 */
export const streamVideo = async (req, res) => {
  try {
    const { id } = req.params;
    const video = await videoService.getVideoById(id);
    
    if (!video) return res.status(404).json({ success: false, message: 'Video not found' });
    
    // 1. Cloudinary URL redirect (preferred)
    if (video.cloudinaryUrl) {
      return res.redirect(video.cloudinaryUrl);
    }
    
    // 2. Legacy Cloudinary path redirect
    if (video.filePath && video.filePath.startsWith('http')) {
        return res.redirect(video.filePath);
    }
    
    // 3. Local File Stream (fallback)
    let storedPath = video.filePath;
    if (storedPath) {
       // Normalize slashes for file system read
       storedPath = storedPath.replace(/\\/g, '/');
    }
    const videoPath = path.resolve(storedPath);
    
    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({ success: false, message: 'Video file not found on disk' });
    }
    
    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;
    const range = req.headers.range;
    
    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunkSize = (end - start) + 1;
      const file = fs.createReadStream(videoPath, { start, end });
      
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': video.mimeType || 'video/mp4'
      });
      file.pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': video.mimeType || 'video/mp4',
        'Accept-Ranges': 'bytes'
      });
      fs.createReadStream(videoPath).pipe(res);
    }
  } catch (error) {
    console.error('[VideoController] Stream error:', error);
    if (!res.headersSent) res.status(500).json({ success: false, message: 'Failed to stream video' });
  }
};

// ... Keep existing exports ...
export const getVideos = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const uploadedBy = req.user.role === 'admin' ? null : req.user.id;
    const result = await videoService.getVideos({ page: parseInt(page), limit: parseInt(limit), status, uploadedBy });
    res.status(200).json({ success: true, data: result });
  } catch (error) { res.status(500).json({ success: false, message: 'Error retrieving videos' }); }
};

export const getVideo = async (req, res) => {
  try {
    const video = await videoService.getVideoById(req.params.id);
    if (!video) return res.status(404).json({ success: false, message: 'Video not found' });
    res.status(200).json({ success: true, data: { video } });
  } catch (error) { res.status(500).json({ success: false, message: 'Error retrieving video' }); }
};

export const getVideoStatus = async (req, res) => {
  try {
    // Use lightweight status check - no User JOIN for polling performance
    const video = await videoService.getVideoStatusOnly(req.params.id);
    if (!video) return res.status(404).json({ success: false, message: 'Video not found' });
    res.status(200).json({
      success: true,
      data: {
        videoId: video.id,
        processingStatus: video.processingStatus,
        processingError: video.processingError,
        violationsDetected: video.violationsDetected,
        framesExtracted: video.framesExtracted
      }
    });
  } catch (error) { res.status(500).json({ success: false, message: 'Error retrieving status' }); }
};

export const retryProcessing = async (req, res) => {
  try {
    const result = await videoService.retryProcessing(req.params.id, req.user.id);
    res.status(200).json({ success: true, message: result.message });
  } catch (error) { res.status(500).json({ success: false, message: 'Retry failed' }); }
};

export const deleteVideo = async (req, res) => {
  try {
    await videoService.deleteVideo(req.params.id, req.user.id);
    res.status(200).json({ success: true, message: 'Video deleted' });
  } catch (error) { res.status(500).json({ success: false, message: 'Delete failed' }); }
};

export const getStats = async (req, res) => {
  try {
    const stats = await videoService.getStats();
    res.status(200).json({ success: true, data: { stats } });
  } catch (error) { res.status(500).json({ success: false, message: 'Error retrieving stats' }); }
};

export default {
  uploadVideo,
  getVideos,
  getVideo,
  getVideoStatus,
  retryProcessing,
  deleteVideo,
  getStats,
  streamVideo,
  getVideoDetections
};