// Video Service - Handles video processing and AI trigger
import { TrafficVideo, AuditLog, User } from '../models/index.js';
import { deleteFile } from '../middleware/fileUpload.js';
import { Op } from 'sequelize';
import videoQueue from '../queues/videoQueue.js';
import logger from '../utils/logger.js';
import fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// Minimum valid video size (1MB)
const MIN_VIDEO_SIZE = 1 * 1024 * 1024;

// In-memory status cache for polling optimization
// Reduces DB hits during rapid frontend polling (3s intervals)
const statusCache = new Map();
const STATUS_CACHE_TTL_MS = 1000; // 1 second cache - prevents duplicate queries within 1s

class VideoService {
  /**
   * Get cached video status or fetch from DB
   * @param {string} videoId - Video ID
   * @returns {Promise<Object|null>}
   */
  getCachedStatus(videoId) {
    const cached = statusCache.get(videoId);
    if (cached && (Date.now() - cached.timestamp < STATUS_CACHE_TTL_MS)) {
      return cached.data;
    }
    return null;
  }

  /**
   * Cache video status
   * @param {string} videoId - Video ID
   * @param {Object} statusData - Status data to cache
   */
  setCachedStatus(videoId, statusData) {
    statusCache.set(videoId, { data: statusData, timestamp: Date.now() });
    // Auto-clear completed videos from cache after 10s
    if (statusData.processingStatus === 'completed' || statusData.processingStatus === 'failed') {
      setTimeout(() => statusCache.delete(videoId), 10000);
    }
  }

  /**
   * Create video record in database
   * @param {Object} videoData - Video metadata
   * @param {string} userId - Uploader user ID
   * @returns {Promise<TrafficVideo>}
   */
  async createVideoRecord(videoData, userId) {
    const video = await TrafficVideo.create({
      uploadedBy: userId,
      fileName: videoData.fileName,
      originalName: videoData.originalName,
      filePath: videoData.filePath,
      fileSize: videoData.fileSize,
      mimeType: videoData.mimeType,
      duration: videoData.duration || null,
      location: videoData.location || null,
      cameraId: videoData.cameraId || null,
      latitude: videoData.latitude || null,
      longitude: videoData.longitude || null,
      capturedAt: videoData.capturedAt || new Date(),
      processingStatus: 'pending'
    });

    // Log the upload action
    await this.logAction(userId, 'VIDEO_UPLOAD', video.id, {
      fileName: video.fileName,
      fileSize: video.fileSize,
      mimeType: video.mimeType
    });

    return video;
  }

  /**
   * Validate video file before processing (FAIL FAST)
   * Checks: file exists, size > 1MB, ffprobe can read it
   * @param {string} videoPath - Path to video file
   * @returns {Promise<{valid: boolean, error?: string, duration?: number}>}
   */
  async validateVideoFile(videoPath) {
    try {
      // 1. Check file exists
      if (!fs.existsSync(videoPath)) {
        logger.error(`[VideoService] Video file not found: ${videoPath}`);
        return { valid: false, error: 'Video file not found on disk' };
      }

      // 2. Check file size > 1MB
      const stats = fs.statSync(videoPath);
      if (stats.size < MIN_VIDEO_SIZE) {
        logger.error(`[VideoService] Video file too small: ${stats.size} bytes (min: ${MIN_VIDEO_SIZE})`);
        return { valid: false, error: `Video file too small (${Math.round(stats.size / 1024)}KB < 1MB minimum)` };
      }

      // 3. Try ffprobe to validate video stream
      try {
        const { stdout } = await execAsync(
          `ffprobe -v error -select_streams v:0 -show_entries stream=duration,codec_name -of json "${videoPath}"`,
          { timeout: 5000 } // 5 second timeout
        );
        const probeData = JSON.parse(stdout);
        const stream = probeData.streams?.[0];
        
        if (!stream || !stream.codec_name) {
          logger.error(`[VideoService] ffprobe found no video stream in: ${videoPath}`);
          return { valid: false, error: 'No valid video stream found' };
        }
        
        logger.info(`[VideoService] Video validated: ${stream.codec_name}, ${stream.duration || 'unknown'}s`);
        return { 
          valid: true, 
          duration: stream.duration ? parseFloat(stream.duration) : null,
          codec: stream.codec_name
        };
      } catch (ffprobeError) {
        // ffprobe not available or failed - try basic file header check
        logger.warn(`[VideoService] ffprobe failed, using basic validation: ${ffprobeError.message}`);
        
        // Read first 12 bytes to check for MP4/MOV signature
        const fd = fs.openSync(videoPath, 'r');
        const buffer = Buffer.alloc(12);
        fs.readSync(fd, buffer, 0, 12, 0);
        fs.closeSync(fd);
        
        // Check for common video signatures
        const isMp4 = buffer.toString('hex', 4, 8) === '66747970'; // 'ftyp'
        const isAvi = buffer.toString('ascii', 0, 4) === 'RIFF';
        const isMkv = buffer.toString('hex', 0, 4) === '1a45dfa3'; // EBML
        
        if (isMp4 || isAvi || isMkv) {
          logger.info(`[VideoService] Video header check passed (basic validation)`);
          return { valid: true };
        }
        
        logger.error(`[VideoService] Invalid video file header`);
        return { valid: false, error: 'Invalid video file format (header check failed)' };
      }
    } catch (error) {
      logger.error(`[VideoService] Video validation error: ${error.message}`);
      return { valid: false, error: `Validation error: ${error.message}` };
    }
  }

  /**
   * Trigger AI processing via job queue (production-grade)
   * This method returns immediately - processing happens asynchronously
   * VALIDATES video before queueing - fails fast on invalid videos
   * 
   * @param {string} videoId - Video record ID
   * @param {string} videoPath - Path to video file
   * @param {Object} metadata - Additional metadata for AI
   * @returns {Promise<Object>} - Job info
   */
  async triggerAIProcessing(videoId, videoPath, metadata = {}) {
    try {
      logger.info(`[VideoService] AI trigger requested for video ${videoId}, path: ${videoPath}`);
      
      // STEP 1: Validate video file BEFORE queueing (FAIL FAST)
      const validation = await this.validateVideoFile(videoPath);
      
      if (!validation.valid) {
        logger.error(`[VideoService] Video ${videoId} failed validation: ${validation.error}`);
        
        // Mark as invalid_video - DO NOT queue for AI
        await TrafficVideo.update(
          {
            processingStatus: 'invalid_video',
            processingError: validation.error,
            processingCompletedAt: new Date()
          },
          { where: { id: videoId } }
        );
        
        return {
          success: false,
          error: validation.error,
          status: 'invalid_video',
          message: 'Video validation failed - not queued for processing'
        };
      }
      
      // STEP 2: Update status to 'queued' BEFORE adding to queue
      await TrafficVideo.update(
        { processingStatus: 'queued' },
        { where: { id: videoId } }
      );
      
      // STEP 3: Add job to queue - this is FIRE AND FORGET
      // The addVideoJob returns immediately after queueing
      const result = await videoQueue.addVideoJob(videoId, videoPath, {
        ...metadata,
        validatedAt: new Date().toISOString(),
        videoDuration: validation.duration,
        videoCodec: validation.codec
      });
      
      logger.info(`[VideoService] AI job started for video_id=${videoId}`);
      
      return {
        ...result,
        validationPassed: true,
        status: 'queued'
      };
    } catch (error) {
      logger.error(`[VideoService] Failed to queue video ${videoId}: ${error.message}`);
      
      // Update video status to reflect queue failure
      await this.updateVideoStatus(videoId, 'failed', `Queue error: ${error.message}`);
      
      // Don't throw - return failure status so upload can complete
      return {
        success: false,
        error: error.message,
        status: 'failed',
        message: 'Failed to queue for processing'
      };
    }
  }

  /**
   * Get video processing status (checks queue if available)
   * @param {string} videoId - Video ID
   * @returns {Promise<Object>} - Processing status
   */
  async getProcessingStatus(videoId) {
    return videoQueue.getJobStatus(videoId);
  }

  /**
   * Update video processing status
   * @param {string} videoId - Video ID
   * @param {string} status - New status
   * @param {string} errorMessage - Error message if failed
   */
  async updateVideoStatus(videoId, status, errorMessage = null) {
    const updateData = { processingStatus: status };
    
    if (status === 'processing') {
      updateData.processingStartedAt = new Date();
    } else if (status === 'completed') {
      updateData.processingCompletedAt = new Date();
    } else if (status === 'failed') {
      updateData.processingError = errorMessage;
    }

    await TrafficVideo.update(updateData, {
      where: { id: videoId }
    });

    // Invalidate status cache so next poll gets fresh data
    statusCache.delete(videoId);

    logger.info(`[VideoService] Video ${videoId} status updated to: ${status}`);
  }

  /**
   * Get video by ID with uploader info
   * @param {string} videoId - Video ID
   * @returns {Promise<TrafficVideo|null>}
   */
  async getVideoById(videoId) {
    return TrafficVideo.findByPk(videoId, {
      include: [{
        model: User,
        as: 'uploader',
        attributes: ['id', 'firstName', 'lastName', 'email', 'badgeNumber']
      }]
    });
  }

  /**
   * Lightweight status check - minimal DB query for polling
   * Uses in-memory cache to reduce DB hits during rapid polling
   * @param {string} videoId - Video ID
   * @returns {Promise<Object|null>} - Status fields only
   */
  async getVideoStatusOnly(videoId) {
    // Check cache first
    const cached = this.getCachedStatus(videoId);
    if (cached) {
      return cached;
    }
    
    // Fetch from DB with minimal fields
    const video = await TrafficVideo.findByPk(videoId, {
      attributes: ['id', 'processingStatus', 'processingError', 'violationsDetected', 'framesExtracted']
    });
    
    if (video) {
      // Cache the result
      this.setCachedStatus(videoId, video.toJSON());
    }
    
    return video;
  }

  /**
   * Get videos with pagination and filters
   * @param {Object} options - Query options
   * @returns {Promise<{videos: TrafficVideo[], total: number, page: number, totalPages: number}>}
   */
  async getVideos(options = {}) {
    const {
      page = 1,
      limit = 10,
      status = null,
      uploadedBy = null,
      startDate = null,
      endDate = null
    } = options;

    const where = {};

    if (status) {
      where.processingStatus = status;
    }

    if (uploadedBy) {
      where.uploadedBy = uploadedBy;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt[Op.gte] = new Date(startDate);
      }
      if (endDate) {
        where.createdAt[Op.lte] = new Date(endDate);
      }
    }

    const offset = (page - 1) * limit;

    const { count, rows } = await TrafficVideo.findAndCountAll({
      where,
      include: [{
        model: User,
        as: 'uploader',
        attributes: ['id', 'firstName', 'lastName', 'email', 'badgeNumber']
      }],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    return {
      videos: rows,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / limit)
    };
  }

  /**
   * Delete video and its file
   * @param {string} videoId - Video ID
   * @param {string} userId - User performing deletion
   * @returns {Promise<boolean>}
   */
  async deleteVideo(videoId, userId) {
    const video = await TrafficVideo.findByPk(videoId);
    
    if (!video) {
      return false;
    }

    // Delete physical file
    await deleteFile(video.filePath);

    // Log deletion before removing record
    await this.logAction(userId, 'VIDEO_DELETED', videoId, {
      fileName: video.fileName,
      processingStatus: video.processingStatus
    });

    // Delete database record
    await video.destroy();

    return true;
  }

  /**
   * Get video processing statistics
   * @returns {Promise<Object>}
   */
  async getStats() {
    const stats = await TrafficVideo.findAll({
      attributes: [
        'processingStatus',
        [TrafficVideo.sequelize.fn('COUNT', TrafficVideo.sequelize.col('id')), 'count']
      ],
      group: ['processingStatus']
    });

    const result = {
      pending: 0,
      processing: 0,
      completed: 0,
      failed: 0,
      total: 0
    };

    stats.forEach(stat => {
      const status = stat.get('processingStatus');
      const count = parseInt(stat.get('count'));
      result[status] = count;
      result.total += count;
    });

    // Add queue stats if available
    const queueStats = await videoQueue.getQueueStats();
    if (queueStats.available) {
      result.queue = queueStats.stats;
    }

    return result;
  }

  /**
   * Log action to audit log
   * @param {string} userId - User ID
   * @param {string} action - Action type
   * @param {string} resourceId - Resource ID
   * @param {Object} metadata - Additional metadata
   */
  async logAction(userId, action, resourceId, metadata = {}) {
    try {
      await AuditLog.create({
        userId,
        action,
        resourceType: 'TrafficVideo',
        resourceId,
        metadata,
        ipAddress: metadata.ipAddress || null,
        userAgent: metadata.userAgent || null
      });
    } catch (error) {
      logger.error('[VideoService] Failed to create audit log:', error.message);
    }
  }

  /**
   * Retry failed video processing
   * @param {string} videoId - Video ID
   * @param {string} userId - User requesting retry
   * @returns {Promise<Object>}
   */
  async retryProcessing(videoId, userId) {
    const video = await TrafficVideo.findByPk(videoId);
    
    if (!video) {
      throw new Error('Video not found');
    }

    if (video.processingStatus !== 'failed') {
      throw new Error('Can only retry failed videos');
    }

    // Reset status and clear error
    await TrafficVideo.update({
      processingStatus: 'pending',
      processingError: null,
      processingStartedAt: null,
      processingCompletedAt: null
    }, {
      where: { id: videoId }
    });

    // Log retry action
    await this.logAction(userId, 'VIDEO_PROCESSING_RETRY', videoId, {
      previousError: video.processingError
    });

    // Trigger AI processing
    await this.triggerAIProcessing(videoId, video.filePath, {
      retry: true,
      retryBy: userId
    });

    return {
      success: true,
      message: 'Video processing retry initiated',
      videoId
    };
  }
}

export default new VideoService();
