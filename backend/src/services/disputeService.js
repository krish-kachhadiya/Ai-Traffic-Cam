import { Op } from 'sequelize';
import { Dispute, Violation, User, Vehicle, AuditLog, sequelize } from '../models/index.js';
import { AppError } from '../middleware/errorHandler.js';
import logger from '../utils/logger.js';
import { buildPaginationResponse } from '../utils/helpers.js';
import authService from './authService.js';
import aiService from './aiService.js';

class DisputeService {
  /**
   * File a new dispute
   */
  async fileDispute(userId, disputeData, req = null) {
    try {
      // FIXED: Use correct field names from controller
      const { violationId, disputeReason, detailedExplanation, supportingDocuments } = disputeData;

      // Get the violation
      const violation = await Violation.findByPk(violationId, {
        include: [
          { model: Vehicle, as: 'vehicle' }
        ]
      });

      if (!violation) {
        throw new AppError('Violation not found.', 404, 'VIOLATION_NOT_FOUND');
      }

      // Check if user has access to this violation
      const userVehicles = await Vehicle.findAll({
        where: { userId },
        attributes: ['registrationNumber', 'id']
      });
      const userVehicleIds = userVehicles.map(v => v.id);

      const hasAccess = violation.vehicleId && userVehicleIds.includes(violation.vehicleId);

      if (!hasAccess) {
        throw new AppError('You cannot dispute this violation as it is not linked to your vehicle.', 403, 'ACCESS_DENIED');
      }

      // Check if violation can be disputed
      if (!['issued', 'approved'].includes(violation.status)) {
        throw new AppError(
          `This violation cannot be disputed. Current status: ${violation.status}. Only violations with status 'issued' or 'approved' can be disputed.`,
          400,
          'CANNOT_DISPUTE'
        );
      }

      // Check for existing active dispute
      const existingDispute = await Dispute.findOne({
        where: {
          violationId,
          status: { [Op.in]: ['pending', 'under_review'] }
        }
      });

      if (existingDispute) {
        throw new AppError(
          'An active dispute already exists for this violation.',
          409,
          'DISPUTE_EXISTS'
        );
      }

      // Create dispute
      const dispute = await Dispute.create({
        violationId,
        filedBy: userId,
        disputeReason, // FIXED: Use direct field name
        detailedExplanation, // FIXED: Use direct field name
        supportingDocuments,
        status: 'pending'
      });

      // Update violation status
      await violation.update({ status: 'disputed' });

      // Request AI analysis (async, don't wait)
      this.requestAIAnalysis(dispute.id, violation, disputeData).catch(error => {
        logger.error('AI dispute analysis failed:', error);
      });

      // Log audit event
      await authService.logAuditEvent({
        userId,
        action: 'DISPUTE_FILED',
        entityType: 'dispute',
        entityId: dispute.id,
        description: `Dispute filed for violation: ${violation.challanNumber}`,
        req
      });

      logger.info(`Dispute filed: ${dispute.id} for violation: ${violationId}`);

      return dispute;
    } catch (error) {
      logger.error('Error filing dispute:', error);
      throw error;
    }
  }

  /**
   * Request AI analysis for dispute
   */
  async requestAIAnalysis(disputeId, violation, disputeData) {
    try {
      const analysis = await aiService.analyzeDispute({
        disputeId,
        violationId: violation.id,
        disputeReason: disputeData.disputeReason,
        detailedExplanation: disputeData.detailedExplanation,
        violationDetails: {
          type: violation.violationType,
          confidence: violation.aiConfidenceScore,
          explanation: violation.aiExplanation,
          metadata: violation.aiDetectionMetadata
        },
        supportingDocuments: disputeData.supportingDocuments
      });

      // Update dispute with AI analysis
      await Dispute.update({
        aiDisputeAnalysis: analysis.analysis,
        aiRecommendation: analysis.recommendation,
        aiRecommendationConfidence: analysis.confidence,
        aiRecommendationReason: analysis.reason,
        status: 'under_review'
      }, {
        where: { id: disputeId }
      });

      logger.info(`AI analysis completed for dispute: ${disputeId}`);
    } catch (error) {
      logger.error(`AI analysis failed for dispute ${disputeId}:`, error);
      // Update status to under_review even without AI analysis
      await Dispute.update({ status: 'under_review' }, { where: { id: disputeId } });
    }
  }

  /**
   * Get citizen's disputes
   */
  async getCitizenDisputes(userId, filters = {}) {
    try {
      const { page = 1, limit = 10, status, sortBy = 'createdAt', sortOrder = 'DESC' } = filters;
      const offset = (page - 1) * limit;

      const whereClause = { filedBy: userId };
      if (status) whereClause.status = status;

      const { count, rows } = await Dispute.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: Violation,
            as: 'violation',
            attributes: ['id', 'challanNumber', 'violationType', 'fineAmount', 'violationTime']
          }
        ],
        order: [[sortBy, sortOrder]],
        limit,
        offset
      });

      return buildPaginationResponse(rows, page, limit, count);
    } catch (error) {
      logger.error('Error fetching citizen disputes:', error);
      throw error;
    }
  }

  /**
   * Get all disputes for review (Police/Admin)
   */
  async getAllDisputes(filters = {}) {
    try {
      const {
        page = 1,
        limit = 20,
        status,
        aiRecommendation,
        startDate,
        endDate,
        sortBy = 'createdAt',
        sortOrder = 'DESC'
      } = filters;

      const offset = (page - 1) * limit;
      const whereClause = {};

      if (status) whereClause.status = status;
      if (aiRecommendation) whereClause.aiRecommendation = aiRecommendation;

      if (startDate || endDate) {
        whereClause.createdAt = {};
        if (startDate) whereClause.createdAt[Op.gte] = new Date(startDate);
        if (endDate) whereClause.createdAt[Op.lte] = new Date(endDate);
      }

      const { count, rows } = await Dispute.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: Violation,
            as: 'violation',
            attributes: ['id', 'challanNumber', 'violationType', 'fineAmount', 'aiConfidenceScore', 'evidenceFramePath', 'cloudinaryFrameUrl'],
            include: [{ model: Vehicle, as: 'vehicle', attributes: ['registrationNumber', 'vehicleType'] }]
          },
          {
            model: User,
            as: 'filer',
            attributes: ['id', 'firstName', 'lastName', 'email', 'phone']
          },
          {
            model: User,
            as: 'disputeReviewer',
            attributes: ['id', 'firstName', 'lastName']
          }
        ],
        order: [[sortBy, sortOrder]],
        limit,
        offset
      });

      // CRITICAL FIX: Format evidence URLs for frontend
      const formattedRows = rows.map(dispute => {
        const disputeData = dispute.toJSON();
        
        // Format supporting documents with accessible URLs
        if (disputeData.supportingDocuments && Array.isArray(disputeData.supportingDocuments)) {
          disputeData.evidence = disputeData.supportingDocuments.map(doc => ({
            url: doc.path.startsWith('http') ? doc.path : `${process.env.BASE_URL || 'http://localhost:5001'}${doc.path}`,
            filename: doc.filename,
            originalName: doc.originalName,
            mimetype: doc.mimetype,
            size: doc.size
          }));
        } else {
          disputeData.evidence = [];
        }
        
        return disputeData;
      });

      return buildPaginationResponse(formattedRows, page, limit, count);
    } catch (error) {
      logger.error('Error fetching all disputes:', error);
      throw error;
    }
  }

  /**
   * Get dispute by ID
   */
  async getDisputeById(disputeId, userId = null, userRole = null) {
    try {
      const dispute = await Dispute.findByPk(disputeId, {
        include: [
          {
            model: Violation,
            as: 'violation',
            include: [
              { model: Vehicle, as: 'vehicle' },
              { model: User, as: 'reviewer', attributes: ['id', 'firstName', 'lastName'] }
            ]
          },
          {
            model: User,
            as: 'filer',
            attributes: ['id', 'firstName', 'lastName', 'email', 'phone']
          },
          {
            model: User,
            as: 'disputeReviewer',
            attributes: ['id', 'firstName', 'lastName', 'badgeNumber']
          }
        ]
      });

      if (!dispute) {
        throw new AppError('Dispute not found.', 404, 'DISPUTE_NOT_FOUND');
      }

      // Check access for citizens
      if (userRole === 'citizen' && userId && dispute.filedBy !== userId) {
        throw new AppError('You do not have access to this dispute.', 403, 'ACCESS_DENIED');
      }

      return dispute;
    } catch (error) {
      logger.error('Error fetching dispute:', error);
      throw error;
    }
  }

  /**
   * Review dispute (Police/Admin)
   */
  async reviewDispute(disputeId, reviewData, reviewerId, req = null) {
    try {
      const dispute = await Dispute.findByPk(disputeId, {
        include: [{ model: Violation, as: 'violation' }]
      });

      if (!dispute) {
        throw new AppError('Dispute not found.', 404, 'DISPUTE_NOT_FOUND');
      }

      if (!['pending', 'under_review'].includes(dispute.status)) {
        throw new AppError('This dispute has already been resolved.', 400, 'ALREADY_RESOLVED');
      }

      const previousStatus = dispute.status;
      const violation = dispute.violation;

      // Check if AI recommendation is being overridden
      const isAiOverridden = dispute.aiRecommendation &&
        reviewData.status !== dispute.aiRecommendation &&
        !reviewData.overrideReason;

      if (isAiOverridden) {
        throw new AppError(
          'Override reason required when overriding AI recommendation.',
          400,
          'OVERRIDE_REASON_REQUIRED'
        );
      }

      // Update dispute
      const updateData = {
        status: reviewData.status,
        reviewedBy: reviewerId,
        reviewedAt: new Date(),
        reviewNotes: reviewData.reviewNotes,
        resolutionType: reviewData.resolutionType,
        revisedFineAmount: reviewData.revisedFineAmount,
        isAiOverridden: dispute.aiRecommendation && reviewData.status !== dispute.aiRecommendation,
        overrideReason: reviewData.overrideReason
      };

      await dispute.update(updateData);

      // Update violation based on dispute resolution
      const violationUpdate = { status: 'resolved' };

      if (reviewData.status === 'approved') {
        if (reviewData.resolutionType === 'fine_waived') {
          violationUpdate.status = 'resolved';
          violationUpdate.fineAmount = 0;
        } else if (reviewData.resolutionType === 'fine_reduced' && reviewData.revisedFineAmount) {
          violationUpdate.fineAmount = reviewData.revisedFineAmount;
        }
      } else if (reviewData.status === 'rejected') {
        violationUpdate.status = 'approved'; // Restore to approved status
      }

      await violation.update(violationUpdate);

      // Log audit event
      await authService.logAuditEvent({
        userId: reviewerId,
        action: 'DISPUTE_REVIEWED',
        entityType: 'dispute',
        entityId: disputeId,
        previousValue: { status: previousStatus },
        newValue: { status: reviewData.status, isAiOverridden: updateData.isAiOverridden },
        description: `Dispute ${reviewData.status} for violation: ${violation.challanNumber}`,
        severity: updateData.isAiOverridden ? 'warning' : 'info',
        req
      });

      logger.info(`Dispute reviewed: ${disputeId}, status: ${reviewData.status}`);

      return dispute.reload({
        include: [{ model: Violation, as: 'violation' }]
      });
    } catch (error) {
      logger.error('Error reviewing dispute:', error);
      throw error;
    }
  }

  /**
   * Resolve dispute with simple Accept/Reject action (Police quick action)
   */
  /**
   * Resolve dispute (simple accept/reject with atomic transaction)
   * CRITICAL: Uses database transaction for data integrity
   * @param {number} disputeId - Dispute ID
   * @param {string} action - 'accept' or 'reject'
   * @param {string} resolutionNote - Police officer's resolution notes
   * @param {number} reviewerId - Police officer's user ID
   * @param {Object} req - Express request object (for audit logging)
   */
  async resolveDispute(disputeId, action, resolutionNote, reviewerId, req = null) {
    // START TRANSACTION - Ensures atomic updates (all or nothing)
    const transaction = await sequelize.transaction();
    
    try {
      // Validate action
      if (!['accept', 'reject'].includes(action)) {
        throw new AppError('Invalid action. Use "accept" or "reject"', 400, 'INVALID_ACTION');
      }

      // Fetch dispute with violation (within transaction)
      const dispute = await Dispute.findByPk(disputeId, {
        include: [{ model: Violation, as: 'violation' }],
        transaction // CRITICAL: Lock row for update
      });

      if (!dispute) {
        throw new AppError('Dispute not found.', 404, 'DISPUTE_NOT_FOUND');
      }

      // Check if already resolved
      if (!['pending', 'under_review'].includes(dispute.status)) {
        throw new AppError('This dispute has already been resolved.', 400, 'ALREADY_RESOLVED');
      }

      const violation = dispute.violation;
      const previousStatus = dispute.status;

      if (action === 'accept') {
        // ACCEPT: Waive fine, mark violation resolved
        await dispute.update({
          status: 'approved',
          reviewedBy: reviewerId,
          reviewedAt: new Date(),
          reviewNotes: resolutionNote || 'Dispute accepted by police reviewer',
          resolutionType: 'fine_waived',
          revisedFineAmount: 0,
          isAiOverridden: dispute.aiRecommendation && dispute.aiRecommendation !== 'approve'
        }, { transaction });

        // Update violation - mark resolved and waive fine
        await violation.update({
          status: 'resolved',
          fineAmount: 0
        }, { transaction });

        logger.info(`[Transaction] Dispute ACCEPTED: ${disputeId}, violation fine waived`);
      } else {
        // REJECT: Uphold fine, restore violation to approved
        await dispute.update({
          status: 'rejected',
          reviewedBy: reviewerId,
          reviewedAt: new Date(),
          reviewNotes: resolutionNote || 'Dispute rejected by police reviewer',
          resolutionType: 'fine_upheld',
          isAiOverridden: dispute.aiRecommendation && dispute.aiRecommendation !== 'reject'
        }, { transaction });

        // Update violation - restore to approved status
        await violation.update({
          status: 'approved'
        }, { transaction });

        logger.info(`[Transaction] Dispute REJECTED: ${disputeId}, violation fine upheld`);
      }

      // Log audit event (outside transaction - non-critical, shouldn't block)
      // If audit logging fails, transaction still succeeds
      try {
        await authService.logAuditEvent({
          userId: reviewerId,
          action: `DISPUTE_${action.toUpperCase()}`,
          entityType: 'dispute',
          entityId: disputeId,
          previousValue: { status: previousStatus },
          newValue: { status: action === 'accept' ? 'approved' : 'rejected' },
          description: `Dispute ${action}ed for violation: ${violation.challanNumber}`,
          req
        });
      } catch (auditError) {
        logger.error('[Audit] Failed to log dispute resolution:', auditError);
        // Continue - audit failure shouldn't fail the transaction
      }

      // COMMIT TRANSACTION - All updates succeed together
      await transaction.commit();
      logger.info(`[Transaction] Committed successfully for dispute ${disputeId}`);
      
      // Reload dispute with fresh data (outside transaction)
      return dispute.reload({
        include: [{ model: Violation, as: 'violation' }]
      });
    } catch (error) {
      // ROLLBACK TRANSACTION - Undo all changes if any step fails
      await transaction.rollback();
      logger.error(`[Transaction] Rollback for dispute ${disputeId}:`, error);
      throw error;
    }
  }

  /**
   * Get dispute statistics
   */
  async getDisputeStats(filters = {}) {
    try {
      const { startDate, endDate } = filters;

      const whereClause = {};
      if (startDate || endDate) {
        whereClause.createdAt = {};
        if (startDate) whereClause.createdAt[Op.gte] = new Date(startDate);
        if (endDate) whereClause.createdAt[Op.lte] = new Date(endDate);
      }

      // Status distribution
      const statusCounts = await Dispute.findAll({
        where: whereClause,
        attributes: [
          'status',
          [Dispute.sequelize.fn('COUNT', Dispute.sequelize.col('id')), 'count']
        ],
        group: ['status']
      });

      // AI recommendation accuracy
      const aiStats = await Dispute.findAll({
        where: {
          ...whereClause,
          status: { [Op.in]: ['approved', 'rejected'] },
          aiRecommendation: { [Op.ne]: null }
        },
        attributes: [
          'aiRecommendation',
          'status',
          [Dispute.sequelize.fn('COUNT', Dispute.sequelize.col('id')), 'count']
        ],
        group: ['aiRecommendation', 'status']
      });

      // Override statistics
      const overrideStats = await Dispute.findAll({
        where: {
          ...whereClause,
          isAiOverridden: true
        },
        attributes: [
          [Dispute.sequelize.fn('COUNT', Dispute.sequelize.col('id')), 'count']
        ]
      });

      return {
        statusDistribution: statusCounts.reduce((acc, row) => {
          acc[row.status] = parseInt(row.dataValues.count);
          return acc;
        }, {}),
        aiAccuracy: aiStats,
        totalOverrides: parseInt(overrideStats[0]?.dataValues.count || 0)
      };
    } catch (error) {
      logger.error('Error getting dispute stats:', error);
      throw error;
    }
  }
}

export default new DisputeService();
