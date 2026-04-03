/**
 * Evidence Service
 * Handles uploading and managing evidence files (images/videos) for violations
 */

import cloudinaryService from './cloudinaryService.js';
import { Violation } from '../models/index.js';
import { AppError } from '../middleware/errorHandler.js';
import logger from '../utils/logger.js';
import path from 'path';
import fs from 'fs';

class EvidenceService {
  /**
   * Upload evidence for a violation
   * @param {string} violationId - Violation UUID
   * @param {Express.Multer.File} file - Uploaded file object
   * @param {string} evidenceType - 'frame' or 'clip'
   * @returns {Promise<object>} Updated violation with cloudinary URLs
   */
  async uploadEvidence(violationId, file, evidenceType = 'frame') {
    try {
      // 1. Find violation
      const violation = await Violation.findByPk(violationId);
      if (!violation) {
        throw new AppError('Violation not found', 404, 'VIOLATION_NOT_FOUND');
      }

      // 2. Determine if it's an image or video
      const isVideo = file.mimetype.startsWith('video/');
      const isImage = file.mimetype.startsWith('image/');

      if (!isImage && !isVideo) {
        throw new AppError('Invalid file type. Only images and videos are allowed', 400, 'INVALID_FILE_TYPE');
      }

      logger.info(`[Evidence] Uploading ${isVideo ? 'video' : 'image'} evidence for violation ${violationId}`);

      // 3. Upload to Cloudinary
      const metadata = {
        violationId: violation.id,
        videoId: violation.videoId,
        vehicleNumber: violation.detectedVehicleNumber,
        violationType: violation.violationType,
        type: evidenceType
      };

      let cloudinaryResult;
      if (isVideo) {
        cloudinaryResult = await cloudinaryService.uploadVideo(file.path, metadata);
      } else {
        cloudinaryResult = await cloudinaryService.uploadImage(file.path, metadata);
      }

      if (!cloudinaryResult) {
        throw new AppError('Failed to upload evidence to cloud storage', 500, 'CLOUDINARY_UPLOAD_FAILED');
      }

      // 4. Update violation with cloudinary URLs
      const updateData = {};
      
      if (evidenceType === 'frame' || isImage) {
        updateData.cloudinaryFrameUrl = cloudinaryResult.secure_url;
        updateData.cloudinaryFramePublicId = cloudinaryResult.public_id;
        updateData.evidenceFramePath = file.path; // Keep local backup
      } else if (evidenceType === 'clip' || isVideo) {
        updateData.cloudinaryClipUrl = cloudinaryResult.secure_url;
        updateData.cloudinaryClipPublicId = cloudinaryResult.public_id;
        updateData.evidenceVideoClipPath = file.path; // Keep local backup
      }

      // Store cloudinary metadata
      updateData.cloudinaryMetadata = {
        ...(violation.cloudinaryMetadata || {}),
        [`${evidenceType}_${isVideo ? 'clip' : 'frame'}`]: {
          url: cloudinaryResult.secure_url,
          publicId: cloudinaryResult.public_id,
          format: cloudinaryResult.format,
          size: cloudinaryResult.bytes,
          width: cloudinaryResult.width,
          height: cloudinaryResult.height,
          uploadedAt: new Date().toISOString(),
          fileName: file.filename,
          originalName: file.originalname,
          mimeType: file.mimetype
        }
      };

      await violation.update(updateData);

      logger.info(`[Evidence] Successfully uploaded ${evidenceType} for violation ${violationId}`);

      return {
        violation: await Violation.findByPk(violationId),
        cloudinaryUrl: cloudinaryResult.secure_url,
        publicId: cloudinaryResult.public_id,
        evidenceType: isVideo ? 'video' : 'image'
      };

    } catch (error) {
      logger.error(`[Evidence] Upload failed for violation ${violationId}:`, error);
      throw error;
    }
  }

  /**
   * Upload multiple evidence files (both frame and clip)
   * @param {string} violationId - Violation UUID
   * @param {Express.Multer.File[]} files - Array of uploaded files
   * @returns {Promise<object>} Updated violation with all evidence URLs
   */
  async uploadMultipleEvidence(violationId, files) {
    try {
      const violation = await Violation.findByPk(violationId);
      if (!violation) {
        throw new AppError('Violation not found', 404, 'VIOLATION_NOT_FOUND');
      }

      const results = [];
      const errors = [];

      for (const file of files) {
        try {
          const isVideo = file.mimetype.startsWith('video/');
          const evidenceType = isVideo ? 'clip' : 'frame';
          
          const result = await this.uploadEvidence(violationId, file, evidenceType);
          results.push({
            file: file.originalname,
            success: true,
            url: result.cloudinaryUrl,
            type: result.evidenceType
          });
        } catch (error) {
          logger.error(`[Evidence] Failed to upload ${file.originalname}:`, error);
          errors.push({
            file: file.originalname,
            success: false,
            error: error.message
          });
        }
      }

      return {
        violation: await Violation.findByPk(violationId),
        results,
        errors,
        totalUploaded: results.length,
        totalFailed: errors.length
      };

    } catch (error) {
      logger.error(`[Evidence] Bulk upload failed:`, error);
      throw error;
    }
  }

  /**
   * Delete evidence from violation
   * @param {string} violationId - Violation UUID
   * @param {string} evidenceType - 'frame' or 'clip'
   * @returns {Promise<object>} Updated violation
   */
  async deleteEvidence(violationId, evidenceType) {
    try {
      const violation = await Violation.findByPk(violationId);
      if (!violation) {
        throw new AppError('Violation not found', 404, 'VIOLATION_NOT_FOUND');
      }

      const updateData = {};

      if (evidenceType === 'frame') {
        // Delete from Cloudinary if public_id exists
        if (violation.cloudinaryFramePublicId) {
          await cloudinaryService.deleteFile(violation.cloudinaryFramePublicId, 'image');
        }
        
        // Delete local file if exists
        if (violation.evidenceFramePath && fs.existsSync(violation.evidenceFramePath)) {
          await fs.promises.unlink(violation.evidenceFramePath);
        }

        updateData.cloudinaryFrameUrl = null;
        updateData.cloudinaryFramePublicId = null;
        updateData.evidenceFramePath = null;

      } else if (evidenceType === 'clip') {
        // Delete from Cloudinary
        if (violation.cloudinaryClipPublicId) {
          await cloudinaryService.deleteFile(violation.cloudinaryClipPublicId, 'video');
        }
        
        // Delete local file
        if (violation.evidenceVideoClipPath && fs.existsSync(violation.evidenceVideoClipPath)) {
          await fs.promises.unlink(violation.evidenceVideoClipPath);
        }

        updateData.cloudinaryClipUrl = null;
        updateData.cloudinaryClipPublicId = null;
        updateData.evidenceVideoClipPath = null;
      }

      await violation.update(updateData);

      logger.info(`[Evidence] Deleted ${evidenceType} evidence for violation ${violationId}`);

      return await Violation.findByPk(violationId);

    } catch (error) {
      logger.error(`[Evidence] Delete failed:`, error);
      throw error;
    }
  }

  /**
   * Get evidence URLs for a violation
   * @param {string} violationId - Violation UUID
   * @returns {Promise<object>} Evidence URLs and metadata
   */
  async getEvidenceUrls(violationId) {
    try {
      const violation = await Violation.findByPk(violationId, {
        attributes: [
          'id',
          'cloudinaryFrameUrl',
          'cloudinaryFramePublicId',
          'cloudinaryClipUrl',
          'cloudinaryClipPublicId',
          'cloudinaryMetadata',
          'evidenceFramePath',
          'evidenceVideoClipPath'
        ]
      });

      if (!violation) {
        throw new AppError('Violation not found', 404, 'VIOLATION_NOT_FOUND');
      }

      return {
        violationId: violation.id,
        frame: {
          url: violation.cloudinaryFrameUrl,
          publicId: violation.cloudinaryFramePublicId,
          localPath: violation.evidenceFramePath
        },
        clip: {
          url: violation.cloudinaryClipUrl,
          publicId: violation.cloudinaryClipPublicId,
          localPath: violation.evidenceVideoClipPath
        },
        metadata: violation.cloudinaryMetadata,
        hasEvidence: !!(violation.cloudinaryFrameUrl || violation.cloudinaryClipUrl)
      };

    } catch (error) {
      logger.error(`[Evidence] Get URLs failed:`, error);
      throw error;
    }
  }
}

export default new EvidenceService();
