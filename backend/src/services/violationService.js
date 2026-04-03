import { Op } from 'sequelize';
import { Violation, Vehicle, TrafficVideo, User, Dispute, Payment, ViolationRule, AuditLog } from '../models/index.js';
import { AppError } from '../middleware/errorHandler.js';
import logger from '../utils/logger.js';
import { generateChallanNumber, calculateDueDate, buildPaginationResponse, getClientIP } from '../utils/helpers.js';
import authService from './authService.js';
import auditService from './auditService.js';

class ViolationService {
  /**
   * Get violations for a citizen (their vehicles only)
   * CRITICAL: Strict ownership verification via vehicle relationship
   */
  async getCitizenViolations(userId, filters = {}) {
    try {
      const { page = 1, limit = 10, status, violationType, sortBy = 'createdAt', sortOrder = 'DESC' } = filters;
      const offset = (page - 1) * limit;

      // Get user's vehicles with explicit ownership
      const userVehicles = await Vehicle.findAll({
        where: { userId },
        attributes: ['id', 'registrationNumber']
      });

      if (userVehicles.length === 0) {
        // No vehicles = no violations
        return buildPaginationResponse([], page, limit, 0);
      }

      const vehicleIds = userVehicles.map(v => v.id);

      // Build where clause - STRICT: Only vehicleId, no detectedVehicleNumber fallback
      const whereClause = {
        vehicleId: { [Op.in]: vehicleIds }, // CRITICAL: Only match by actual vehicle ownership
        status: { [Op.ne]: 'pending_review' } // Only show approved/processed violations
      };

      if (status) {
        whereClause.status = status;
      }

      if (violationType) {
        whereClause.violationType = violationType;
      }

      const { count, rows } = await Violation.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: Vehicle,
            as: 'vehicle',
            attributes: ['id', 'registrationNumber', 'vehicleType', 'make', 'model', 'userId'],
            where: { userId }, // CRITICAL: Double-verify vehicle belongs to user
            required: true // CRITICAL: INNER JOIN enforces ownership
          },
          {
            model: Dispute,
            as: 'disputes',
            attributes: ['id', 'status', 'createdAt']
          },
          {
            model: Payment,
            as: 'payments',
            attributes: ['id', 'status', 'amount', 'paidAt']
          }
        ],
        order: [[sortBy, sortOrder]],
        limit,
        offset
      });

      return buildPaginationResponse(rows, page, limit, count);
    } catch (error) {
      logger.error('Error fetching citizen violations:', error);
      throw error;
    }
  }

  /**
   * Get single violation details
   */
  async getViolationById(violationId, userId = null, userRole = null) {
    try {
      const violation = await Violation.findByPk(violationId, {
        include: [
          {
            model: Vehicle,
            as: 'vehicle',
            include: [{
              model: User,
              as: 'owner',
              attributes: ['id', 'firstName', 'lastName', 'email', 'phone']
            }]
          },
          {
            model: TrafficVideo,
            as: 'video',
            attributes: ['id', 'location', 'cameraId', 'recordingStartTime']
          },
          {
            model: User,
            as: 'reviewer',
            attributes: ['id', 'firstName', 'lastName', 'badgeNumber']
          },
          {
            model: Dispute,
            as: 'disputes'
          },
          {
            model: Payment,
            as: 'payments'
          }
        ]
      });

      if (!violation) {
        throw new AppError('Violation not found.', 404, 'VIOLATION_NOT_FOUND');
      }

      // Check access for citizens - STRICT ownership verification
      if (userRole === 'citizen' && userId) {
        // CRITICAL: Only check vehicle ownership via vehicle.owner.id
        // Do NOT use detectedVehicleNumber as it can cause cross-user leaks
        const hasAccess = violation.vehicle?.owner?.id === userId;

        if (!hasAccess) {
          // Log unauthorized access attempt
          auditService.log({
            action: 'ACCESS_DENIED',
            userId,
            userRole: 'citizen',
            userName: violation.vehicle?.owner ? 
              `${violation.vehicle.owner.firstName} ${violation.vehicle.owner.lastName}` : 
              'Unknown Citizen',
            entityType: 'violation',
            entityId: violationId,
            success: false,
            details: {
              attemptedViolationId: violationId,
              actualOwnerId: violation.vehicle?.owner?.id,
              attemptedUserId: userId,
              vehicleNumber: violation.detectedVehicleNumber,
            },
          }).catch(err => {
            logger.error('[ViolationService] Audit logging failed:', err.message);
          });
          
          throw new AppError('You do not have access to this violation.', 403, 'ACCESS_DENIED');
        }
      }

      return violation;
    } catch (error) {
      logger.error('Error fetching violation:', error);
      throw error;
    }
  }

  /**
   * Get all violations for police/admin review
   */
  async getAllViolations(filters = {}) {
    try {
      const {
        page = 1,
        limit = 20,
        status,
        violationType,
        vehicleNumber,
        location,
        startDate,
        endDate,
        minConfidence,
        maxConfidence,
        sortBy = 'createdAt',
        sortOrder = 'DESC'
      } = filters;

      const offset = (page - 1) * limit;
      const whereClause = {};

      if (status) {
        whereClause.status = status;
      }

      if (violationType) {
        whereClause.violationType = violationType;
      }

      if (vehicleNumber) {
        whereClause.detectedVehicleNumber = { [Op.iLike]: `%${vehicleNumber}%` };
      }

      if (location) {
        whereClause.location = { [Op.iLike]: `%${location}%` };
      }

      if (startDate || endDate) {
        whereClause.violationTime = {};
        if (startDate) whereClause.violationTime[Op.gte] = new Date(startDate);
        if (endDate) whereClause.violationTime[Op.lte] = new Date(endDate);
      }

      if (minConfidence || maxConfidence) {
        whereClause.aiConfidenceScore = {};
        if (minConfidence) whereClause.aiConfidenceScore[Op.gte] = minConfidence;
        if (maxConfidence) whereClause.aiConfidenceScore[Op.lte] = maxConfidence;
      }

      const { count, rows } = await Violation.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: Vehicle,
            as: 'vehicle',
            attributes: ['id', 'registrationNumber', 'vehicleType']
          },
          {
            model: TrafficVideo,
            as: 'video',
            attributes: ['id', 'location', 'cameraId']
          },
          {
            model: User,
            as: 'reviewer',
            attributes: ['id', 'firstName', 'lastName']
          }
        ],
        order: [[sortBy, sortOrder]],
        limit,
        offset
      });

      return buildPaginationResponse(rows, page, limit, count);
    } catch (error) {
      logger.error('Error fetching all violations:', error);
      throw error;
    }
  }

  /**
   * Review and approve/reject violation (Police/Admin)
   */
  async reviewViolation(violationId, reviewData, reviewerId, req = null) {
    try {
      const violation = await Violation.findByPk(violationId);

      if (!violation) {
        throw new AppError('Violation not found.', 404, 'VIOLATION_NOT_FOUND');
      }

      if (!['pending_review', 'disputed'].includes(violation.status)) {
        throw new AppError('This violation cannot be reviewed in its current state.', 400, 'INVALID_STATUS');
      }

      const previousStatus = violation.status;

      // Update violation
      const updateData = {
        status: reviewData.status,
        reviewedBy: reviewerId,
        reviewedAt: new Date(),
        reviewNotes: reviewData.reviewNotes
      };

      if (reviewData.isManualOverride) {
        if (!reviewData.overrideReason) {
          throw new AppError('Override reason is required for manual overrides.', 400, 'OVERRIDE_REASON_REQUIRED');
        }
        updateData.isManualOverride = true;
        updateData.overrideReason = reviewData.overrideReason;
      }

      // If approved, generate challan
      if (reviewData.status === 'approved' && !violation.challanNumber) {
        updateData.challanNumber = generateChallanNumber();
        updateData.challanGeneratedAt = new Date();
        
        const rule = await ViolationRule.findOne({
          where: { violationType: violation.violationType }
        });
        updateData.dueDate = calculateDueDate(rule?.gracePeriodDays || 30);
      }

      await violation.update(updateData);

      // Log audit event
      await authService.logAuditEvent({
        userId: reviewerId,
        action: reviewData.status === 'approved' ? 'VIOLATION_APPROVED' : 'VIOLATION_REJECTED',
        entityType: 'violation',
        entityId: violationId,
        previousValue: { status: previousStatus },
        newValue: { status: reviewData.status, isManualOverride: updateData.isManualOverride },
        description: `Violation ${reviewData.status}: ${violation.challanNumber || violationId}`,
        severity: updateData.isManualOverride ? 'warning' : 'info',
        req
      });

      logger.info(`Violation reviewed: ${violationId}, status: ${reviewData.status}`);

      return violation.reload();
    } catch (error) {
      logger.error('Error reviewing violation:', error);
      throw error;
    }
  }

  /**
   * Get violation statistics
   */
  async getViolationStats(filters = {}) {
    try {
      const { startDate, endDate, groupBy = 'day' } = filters;

      const whereClause = {};
      if (startDate || endDate) {
        whereClause.violationTime = {};
        if (startDate) whereClause.violationTime[Op.gte] = new Date(startDate);
        if (endDate) whereClause.violationTime[Op.lte] = new Date(endDate);
      }

      // Total counts by status
      const statusCounts = await Violation.findAll({
        where: whereClause,
        attributes: [
          'status',
          [sequelize.fn('COUNT', sequelize.col('id')), 'count']
        ],
        group: ['status']
      });

      // Total counts by type
      const typeCounts = await Violation.findAll({
        where: whereClause,
        attributes: [
          'violationType',
          [sequelize.fn('COUNT', sequelize.col('id')), 'count']
        ],
        group: ['violationType']
      });

      // Total fine amounts - use snake_case column names for raw SQL
      const fineStats = await Violation.findOne({
        where: { ...whereClause, status: { [Op.in]: ['approved', 'paid'] } },
        attributes: [
          [sequelize.fn('SUM', sequelize.col('fine_amount')), 'totalFines'],
          [sequelize.fn('AVG', sequelize.col('fine_amount')), 'avgFine'],
          [sequelize.fn('COUNT', sequelize.col('id')), 'count']
        ]
      });

      // AI confidence stats - use snake_case column names for raw SQL
      const confidenceStats = await Violation.findOne({
        where: whereClause,
        attributes: [
          [sequelize.fn('AVG', sequelize.col('ai_confidence_score')), 'avgConfidence'],
          [sequelize.fn('MIN', sequelize.col('ai_confidence_score')), 'minConfidence'],
          [sequelize.fn('MAX', sequelize.col('ai_confidence_score')), 'maxConfidence']
        ]
      });

      return {
        statusCounts: statusCounts.reduce((acc, row) => {
          acc[row.status] = parseInt(row.dataValues.count);
          return acc;
        }, {}),
        typeCounts: typeCounts.reduce((acc, row) => {
          acc[row.violationType] = parseInt(row.dataValues.count);
          return acc;
        }, {}),
        fineStats: {
          totalFines: parseFloat(fineStats?.dataValues.totalFines || 0),
          avgFine: parseFloat(fineStats?.dataValues.avgFine || 0),
          count: parseInt(fineStats?.dataValues.count || 0)
        },
        confidenceStats: {
          avg: parseFloat(confidenceStats?.dataValues.avgConfidence || 0),
          min: parseFloat(confidenceStats?.dataValues.minConfidence || 0),
          max: parseFloat(confidenceStats?.dataValues.maxConfidence || 0)
        }
      };
    } catch (error) {
      logger.error('Error getting violation stats:', error);
      throw error;
    }
  }

  /**
   * Get repeat offenders
   */
  async getRepeatOffenders(minViolations = 3, limit = 20) {
    try {
      const offenders = await Violation.findAll({
        where: {
          status: { [Op.in]: ['approved', 'paid'] },
          detectedVehicleNumber: { [Op.ne]: null }
        },
        attributes: [
          'detectedVehicleNumber',
          [sequelize.fn('COUNT', sequelize.col('id')), 'violationCount'],
          [sequelize.fn('SUM', sequelize.col('fineAmount')), 'totalFines']
        ],
        group: ['detectedVehicleNumber'],
        having: sequelize.literal(`COUNT(id) >= ${minViolations}`),
        order: [[sequelize.literal('COUNT(id)'), 'DESC']],
        limit
      });

      return offenders.map(o => ({
        vehicleNumber: o.detectedVehicleNumber,
        violationCount: parseInt(o.dataValues.violationCount),
        totalFines: parseFloat(o.dataValues.totalFines)
      }));
    } catch (error) {
      logger.error('Error getting repeat offenders:', error);
      throw error;
    }
  }
}

// Import sequelize for raw queries
import sequelize from '../config/database.js';

export default new ViolationService();
