/**
 * Cloudinary Storage Service
 * Handles uploading videos and evidence images to the cloud.
 * 
 * Folder Structure:
 *   /ai-trafficcam/videos/{videoId}/        - CCTV clips
 *   /ai-trafficcam/violations/{violationId}/ - Violation evidence
 *   /ai-trafficcam/frames/{videoId}/        - Extracted frames
 * 
 * Security: Credentials from environment variables ONLY
 */

import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import logger from '../utils/logger.js';

/**
 * Parse Cloudinary configuration from environment
 * Supports unified CLOUDINARY_URL format: cloudinary://api_key:api_secret@cloud_name
 * Falls back to individual env vars for backward compatibility
 */
function getCloudinaryConfig() {
  // Priority 1: CLOUDINARY_URL (unified format)
  if (process.env.CLOUDINARY_URL) {
    try {
      const url = new URL(process.env.CLOUDINARY_URL);
      return {
        cloud_name: url.hostname,
        api_key: url.username,
        api_secret: url.password
      };
    } catch (err) {
      logger.error('[Cloudinary] Invalid CLOUDINARY_URL format:', err.message);
    }
  }

  // Priority 2: Individual environment variables (backward compatibility)
  if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
    return {
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET
    };
  }

  return null;
}

// Configure Cloudinary from environment variables (no hardcoded secrets)
const cloudinaryConfig = getCloudinaryConfig();
if (cloudinaryConfig) {
  cloudinary.config(cloudinaryConfig);
}

// Folder prefixes for organization
const FOLDER_PREFIX = 'ai-trafficcam';
const FOLDERS = {
  VIDEOS: `${FOLDER_PREFIX}/videos`,
  VIOLATIONS: `${FOLDER_PREFIX}/violations`,
  FRAMES: `${FOLDER_PREFIX}/frames`,
  PLATES: `${FOLDER_PREFIX}/plates`
};

class CloudinaryService {
  
  constructor() {
    this.isConfigured = !!cloudinaryConfig;
    
    if (!this.isConfigured) {
      logger.warn('[Cloudinary] Missing credentials - uploads will be skipped');
      logger.warn('[Cloudinary] Set CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name');
    }
  }

  /**
   * Check if Cloudinary is properly configured
   * @returns {boolean}
   */
  isAvailable() {
    return this.isConfigured;
  }

  /**
   * Upload a VIDEO file to Cloudinary using streaming for large files
   * Non-blocking, async operation
   * 
   * @param {string} filePath - Path to video file
   * @param {object} metadata - { videoId, originalName, cameraId, location }
   * @param {object} options - Additional Cloudinary options
   * @returns {Promise<object|null>} - Cloudinary result or null on failure
   */
  async uploadVideo(filePath, metadata = {}, options = {}) {
    if (!this.isConfigured) {
      logger.warn('[Cloudinary] Not configured - skipping video upload');
      return null;
    }

    try {
      if (!fs.existsSync(filePath)) {
        logger.warn(`[Cloudinary] Video file not found: ${filePath}`);
        return null;
      }

      const stats = fs.statSync(filePath);
      const folder = metadata.videoId 
        ? `${FOLDERS.VIDEOS}/${metadata.videoId}` 
        : FOLDERS.VIDEOS;

      const uploadOptions = {
        resource_type: 'video',
        folder: folder,
        use_filename: true,
        unique_filename: true,
        chunk_size: 10 * 1024 * 1024, // 10MB chunks for large videos
        eager_async: true, // Non-blocking transformations
        tags: [
          'traffic-cam',
          metadata.cameraId || 'unknown-camera',
          metadata.location || 'unknown-location'
        ].filter(Boolean),
        context: {
          videoId: metadata.videoId || '',
          originalName: metadata.originalName || path.basename(filePath),
          cameraId: metadata.cameraId || '',
          location: metadata.location || '',
          uploadedAt: new Date().toISOString()
        },
        ...options
      };

      logger.info(`[Cloudinary] Uploading video (${Math.round(stats.size / 1024 / 1024)}MB) to ${folder}...`);

      // Use streaming upload for large videos (> 100MB)
      let result;
      if (stats.size > 100 * 1024 * 1024) {
        result = await this._streamUpload(filePath, uploadOptions);
      } else {
        result = await cloudinary.uploader.upload(filePath, uploadOptions);
      }

      logger.info(`[Cloudinary] Video upload success: ${result.public_id}`);

      // Return normalized result
      return this._normalizeResult(result, 'video');

    } catch (error) {
      logger.error(`[Cloudinary] Video upload failed: ${error.message}`);
      // Non-blocking: return null instead of throwing
      return null;
    }
  }

  /**
   * Upload an IMAGE file to Cloudinary (violation frames, plates)
   * Non-blocking, async operation
   * 
   * @param {string} filePath - Path to image file
   * @param {object} metadata - { videoId, violationId, frameNumber, type }
   * @param {object} options - Additional Cloudinary options
   * @returns {Promise<object|null>} - Cloudinary result or null on failure
   */
  async uploadImage(filePath, metadata = {}, options = {}) {
    if (!this.isConfigured) {
      logger.warn('[Cloudinary] Not configured - skipping image upload');
      return null;
    }

    try {
      if (!fs.existsSync(filePath)) {
        logger.warn(`[Cloudinary] Image file not found: ${filePath}`);
        return null;
      }

      // Determine folder based on metadata type
      let folder = FOLDERS.FRAMES;
      if (metadata.violationId) {
        folder = `${FOLDERS.VIOLATIONS}/${metadata.violationId}`;
      } else if (metadata.type === 'plate') {
        folder = `${FOLDERS.PLATES}/${metadata.videoId || 'misc'}`;
      } else if (metadata.videoId) {
        folder = `${FOLDERS.FRAMES}/${metadata.videoId}`;
      }

      const uploadOptions = {
        resource_type: 'image',
        folder: folder,
        use_filename: true,
        unique_filename: true,
        tags: [
          'traffic-cam',
          metadata.type || 'frame',
          metadata.violationType || ''
        ].filter(Boolean),
        context: {
          videoId: metadata.videoId || '',
          violationId: metadata.violationId || '',
          frameNumber: String(metadata.frameNumber || ''),
          type: metadata.type || 'frame',
          uploadedAt: new Date().toISOString()
        },
        ...options
      };

      logger.info(`[Cloudinary] Uploading image to ${folder}...`);

      const result = await cloudinary.uploader.upload(filePath, uploadOptions);

      logger.info(`[Cloudinary] Image upload success: ${result.public_id}`);

      return this._normalizeResult(result, 'image');

    } catch (error) {
      logger.error(`[Cloudinary] Image upload failed: ${error.message}`);
      // Non-blocking: return null instead of throwing
      return null;
    }
  }

  /**
   * Upload a violation evidence frame
   * Convenience wrapper for uploadImage with violation context
   * 
   * @param {string} filePath - Path to evidence image
   * @param {string} violationId - Violation UUID
   * @param {object} metadata - Additional metadata
   * @returns {Promise<object|null>}
   */
  async uploadViolationEvidence(filePath, violationId, metadata = {}) {
    return this.uploadImage(filePath, {
      ...metadata,
      violationId,
      type: 'violation-evidence'
    });
  }

  /**
   * Upload a license plate image
   * Convenience wrapper for uploadImage with plate context
   * 
   * @param {string} filePath - Path to plate image
   * @param {string} videoId - Video UUID
   * @param {object} metadata - Additional metadata
   * @returns {Promise<object|null>}
   */
  async uploadPlateImage(filePath, videoId, metadata = {}) {
    return this.uploadImage(filePath, {
      ...metadata,
      videoId,
      type: 'plate'
    });
  }

  /**
   * Streaming upload for large files (> 100MB)
   * Uses pipe for memory efficiency
   * 
   * @private
   */
  async _streamUpload(filePath, options) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        options,
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );

      const fileStream = fs.createReadStream(filePath);
      fileStream.pipe(uploadStream);
      
      fileStream.on('error', (err) => {
        logger.error(`[Cloudinary] Stream read error: ${err.message}`);
        reject(err);
      });
    });
  }

  /**
   * Normalize Cloudinary result to standard format
   * @private
   */
  _normalizeResult(result, resourceType) {
    return {
      secure_url: result.secure_url,
      public_id: result.public_id,
      resource_type: resourceType,
      bytes: result.bytes,
      format: result.format,
      width: result.width || null,
      height: result.height || null,
      duration: result.duration || null, // For videos
      created_at: result.created_at,
      // Full result for debugging if needed
      _raw: result
    };
  }

  /**
   * Delete a file from Cloudinary
   * 
   * @param {string} publicId - Cloudinary public_id
   * @param {string} resourceType - 'image' or 'video'
   * @returns {Promise<boolean>}
   */
  async deleteFile(publicId, resourceType = 'image') {
    if (!this.isConfigured) return false;

    try {
      await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
      logger.info(`[Cloudinary] Deleted: ${publicId}`);
      return true;
    } catch (error) {
      logger.error(`[Cloudinary] Delete failed: ${error.message}`);
      return false;
    }
  }

  /**
   * Delete file from Cloudinary by public ID (alias for deleteFile)
   * 
   * @param {string} publicId - The public ID of the file to delete
   * @param {string} resourceType - Type of resource ('image', 'video', 'raw')
   * @returns {Promise<boolean>} - True if deleted successfully
   */
  async deleteByPublicId(publicId, resourceType = 'image') {
    return this.deleteFile(publicId, resourceType);
  }

  /**
   * Delete local file after successful upload (optional cleanup)
   * 
   * @param {string} filePath - Path to local file
   * @param {boolean} force - Delete even if file is large
   * @returns {boolean}
   */
  cleanupLocalFile(filePath, force = false) {
    try {
      if (!fs.existsSync(filePath)) return true;
      
      const stats = fs.statSync(filePath);
      // Safety: don't delete files > 1GB unless forced
      if (stats.size > 1024 * 1024 * 1024 && !force) {
        logger.warn(`[Cloudinary] Skipping cleanup of large file: ${filePath}`);
        return false;
      }

      fs.unlinkSync(filePath);
      logger.info(`[Cloudinary] Cleaned up local file: ${filePath}`);
      return true;
    } catch (err) {
      logger.warn(`[Cloudinary] Cleanup failed: ${err.message}`);
      return false;
    }
  }

  /**
   * Get upload URL for client-side uploads (if needed in future)
   * @returns {object} - Signature and config for direct uploads
   */
  getUploadSignature(folder, resourceType = 'auto') {
    if (!this.isConfigured || !cloudinaryConfig) return null;

    const timestamp = Math.round(new Date().getTime() / 1000);
    const signature = cloudinary.utils.api_sign_request(
      { timestamp, folder },
      cloudinaryConfig.api_secret
    );

    return {
      signature,
      timestamp,
      cloud_name: cloudinaryConfig.cloud_name,
      api_key: cloudinaryConfig.api_key,
      folder
    };
  }
}

export default new CloudinaryService();