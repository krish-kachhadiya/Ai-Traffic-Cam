/**
 * Evidence Cleanup Service
 * Deletes old evidence files based on retention policy
 * Respects safety rules: never delete evidence linked to active cases
 */

import fs from 'fs';
import path from 'path';
import { Violation } from '../models/index.js';
import cloudinaryService from './cloudinaryService.js';
import logger from '../utils/logger.js';
import { Op } from 'sequelize';

// Dry-run mode flag from environment
const DRY_RUN = process.env.EVIDENCE_CLEANUP_DRY_RUN === 'true';

class EvidenceCleanupService {
  constructor() {
    this.stats = {
      scanned: 0,
      eligible: 0,
      protected: 0,
      deletedLocal: 0,
      deletedCloudinary: 0,
      failedLocal: 0,
      failedCloudinary: 0,
      startTime: null,
      endTime: null
    };
  }

  /**
   * Main cleanup function - runs the full cleanup process
   * @returns {Promise<object>} Cleanup statistics
   */
  async runCleanup() {
    this.stats = {
      scanned: 0,
      eligible: 0,
      protected: 0,
      deletedLocal: 0,
      deletedCloudinary: 0,
      failedLocal: 0,
      failedCloudinary: 0,
      startTime: new Date(),
      endTime: null
    };

    logger.info(`[Evidence Cleanup] Starting cleanup job${DRY_RUN ? ' (DRY RUN MODE)' : ''}...`);

    try {
      const retentionDays = 365;
      logger.info(`[Evidence Cleanup] Retention policy: ${retentionDays} days`);

      // 2. Calculate cutoff date
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
      logger.info(`[Evidence Cleanup] Cutoff date: ${cutoffDate.toISOString()}`);

      // 3. Find old violations
      const oldViolations = await this.findOldViolations(cutoffDate);
      this.stats.scanned = oldViolations.length;
      logger.info(`[Evidence Cleanup] Found ${oldViolations.length} old violations`);

      // 4. Process each violation
      for (const violation of oldViolations) {
        await this.processViolation(violation, enableCloudinary);
      }

      this.stats.endTime = new Date();
      const duration = (this.stats.endTime - this.stats.startTime) / 1000;

      logger.info(`[Evidence Cleanup] Completed in ${duration}s`);
      logger.info(`[Evidence Cleanup] Stats: ${JSON.stringify(this.stats, null, 2)}`);

      return this.stats;
    } catch (error) {
      logger.error(`[Evidence Cleanup] Fatal error: ${error.message}`, error);
      this.stats.endTime = new Date();
      return this.stats;
    }
  }

  /**
   * Find violations older than cutoff date
   * @param {Date} cutoffDate - Delete evidence older than this
   * @returns {Promise<Array>} List of old violations
   */
  async findOldViolations(cutoffDate) {
    try {
      const violations = await Violation.findAll({
        where: {
          detectedAt: {
            [Op.lt]: cutoffDate
          }
        }
      });

      return violations;
    } catch (error) {
      logger.error(`[Evidence Cleanup] Error finding old violations: ${error.message}`);
      return [];
    }
  }

  /**
   * Process a single violation - check safety rules and delete evidence
   * @param {object} violation - Violation model instance
   * @param {boolean} enableCloudinary - Whether to delete from Cloudinary
   */
  async processViolation(violation, enableCloudinary) {
    try {
      // Safety check: Is this violation protected?
      if (this.isProtected(violation)) {
        this.stats.protected++;
        logger.debug(`[Evidence Cleanup] Protected: violation ${violation.id} (${this.getProtectionReason(violation)})`);
        return;
      }

      this.stats.eligible++;

      // Delete local evidence files
      await this.deleteLocalEvidence(violation);

      // Delete Cloudinary evidence if enabled
      if (enableCloudinary) {
        await this.deleteCloudinaryEvidence(violation);
      }

    } catch (error) {
      logger.error(`[Evidence Cleanup] Error processing violation ${violation.id}: ${error.message}`);
      // Continue with next violation - don't let one failure stop the job
    }
  }

  /**
   * Check if violation evidence should be protected from deletion
   * @param {object} violation - Violation model instance
   * @returns {boolean} True if evidence should be protected
   */
  isProtected(violation) {
    // Rule 1: Protect if challan is issued (approved with challan number)
    if (violation.challanNumber) {
      return true;
    }

    // Rule 2: Protect if status is approved
    if (violation.status === 'approved') {
      return true;
    }

    // Rule 3: Protect if linked to active court case
    // (Assuming courtCaseStatus field exists, or status indicates court involvement)
    if (violation.courtCaseStatus && violation.courtCaseStatus !== 'resolved') {
      return true;
    }

    return false;
  }

  /**
   * Get reason why violation is protected (for logging)
   * @param {object} violation - Violation model instance
   * @returns {string} Protection reason
   */
  getProtectionReason(violation) {
    if (violation.challanNumber) {
      return `challan issued (${violation.challanNumber})`;
    }
    if (violation.status === 'approved') {
      return 'status=approved';
    }
    if (violation.courtCaseStatus && violation.courtCaseStatus !== 'resolved') {
      return `court case (${violation.courtCaseStatus})`;
    }
    return 'unknown';
  }

  /**
   * Delete local evidence files for a violation
   * @param {object} violation - Violation model instance
   */
  async deleteLocalEvidence(violation) {
    const filesToDelete = [];

    // Collect all possible local file paths
    if (violation.evidenceFramePath) {
      filesToDelete.push(violation.evidenceFramePath);
    }
    if (violation.evidenceVideoClipPath) {
      filesToDelete.push(violation.evidenceVideoClipPath);
    }
    if (violation.aiDetectionMetadata?.annotated_path) {
      filesToDelete.push(violation.aiDetectionMetadata.annotated_path);
    }
    if (violation.aiDetectionMetadata?.snapshot_path) {
      filesToDelete.push(violation.aiDetectionMetadata.snapshot_path);
    }

    for (const filePath of filesToDelete) {
      try {
        // Clean up path
        const cleanPath = filePath.replace(/\\/g, '/').replace(/^uploads\//, '').replace(/^evidence\//, '');
        const absolutePath = path.join(process.cwd(), 'uploads', 'evidence', cleanPath);

        // Check if file exists
        if (fs.existsSync(absolutePath)) {
          if (DRY_RUN) {
            logger.info(`[Evidence Cleanup] [DRY RUN] Would delete: ${absolutePath}`);
            this.stats.deletedLocal++;
          } else {
            // Delete the file
            fs.unlinkSync(absolutePath);
            logger.info(`[Evidence Cleanup] Deleted local file: ${absolutePath}`);
            this.stats.deletedLocal++;
          }
        }
      } catch (error) {
        logger.error(`[Evidence Cleanup] Failed to delete local file ${filePath}: ${error.message}`);
        this.stats.failedLocal++;
        // Continue with next file
      }
    }
  }

  /**
   * Delete Cloudinary evidence for a violation
   * @param {object} violation - Violation model instance
   */
  async deleteCloudinaryEvidence(violation) {
    const cloudinaryIds = [];

    // Collect Cloudinary public IDs
    if (violation.cloudinaryFramePublicId) {
      cloudinaryIds.push({ id: violation.cloudinaryFramePublicId, type: 'image' });
    }
    if (violation.cloudinaryClipPublicId) {
      cloudinaryIds.push({ id: violation.cloudinaryClipPublicId, type: 'video' });
    }

    for (const { id, type } of cloudinaryIds) {
      try {
        if (DRY_RUN) {
          logger.info(`[Evidence Cleanup] [DRY RUN] Would delete from Cloudinary: ${id} (${type})`);
          this.stats.deletedCloudinary++;
        } else {
          // Delete from Cloudinary
          const result = await cloudinaryService.deleteByPublicId(id, type);
          if (result) {
            logger.info(`[Evidence Cleanup] Deleted from Cloudinary: ${id} (${type})`);
            this.stats.deletedCloudinary++;
          } else {
            logger.warn(`[Evidence Cleanup] Cloudinary delete returned null: ${id}`);
            this.stats.failedCloudinary++;
          }
        }
      } catch (error) {
        logger.error(`[Evidence Cleanup] Failed to delete from Cloudinary ${id}: ${error.message}`);
        this.stats.failedCloudinary++;
        // Continue with next file
      }
    }
  }

  /**
   * Get cleanup statistics
   * @returns {object} Current statistics
   */
  getStats() {
    return this.stats;
  }
}

// Export singleton instance
export default new EvidenceCleanupService();
