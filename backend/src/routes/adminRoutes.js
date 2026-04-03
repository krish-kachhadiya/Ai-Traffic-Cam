import express from 'express';
import userController from '../controllers/userController.js';
import { AuditLog, SystemConfig, ViolationRule, User } from '../models/index.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { authenticate, isAdmin } from '../middleware/auth.js';
import { authenticateInternalService } from '../middleware/internalAuth.js';
import { paginationValidator, dateRangeValidator } from '../validators/index.js';
import { validate } from '../utils/helpers.js';
import { buildPaginationResponse } from '../utils/helpers.js';
import authService from '../services/authService.js';
import aiService from '../services/aiService.js';
import auditService from '../services/auditService.js';
import { clearConfigCache, getAIConfig } from '../utils/configHelper.js';
import systemSettingService from '../services/systemSettingService.js';

const router = express.Router();

// ==================== AI SERVICE CONFIG (PUBLIC WITH API KEY) ====================
/**
 * @route   GET /api/v1/admin/config/ai
 * @desc    Get AI-specific configurations (for AI service)
 * @access  Internal services with API key OR Admin with JWT
 * NOTE: This route is defined BEFORE the global auth middleware to allow API key auth
 */
router.get('/config/ai', authenticateInternalService, asyncHandler(async (req, res) => {
  const aiConfig = await getAIConfig();
  
  res.status(200).json({
    success: true,
    data: aiConfig
  });
}));

// All admin routes require authentication and admin role
router.use(authenticate, isAdmin);

// ==================== USER MANAGEMENT ====================

/**
 * @route   GET /api/v1/admin/users
 * @desc    Get all users
 * @access  Admin
 */
router.get('/users', paginationValidator, validate, userController.getAllUsers);

/**
 * @route   POST /api/v1/admin/users
 * @desc    Create police/admin user
 * @access  Admin
 */
router.post('/users', userController.createUser);

/**
 * @route   PATCH /api/v1/admin/users/:id/status
 * @desc    Update user status (activate/deactivate)
 * @access  Admin
 */
router.patch('/users/:id/status', userController.updateUserStatus);

/**
 * @route   PUT /api/v1/admin/users/:id
 * @desc    Update user details
 * @access  Admin
 */
router.put('/users/:id', asyncHandler(async (req, res) => {
  const { firstName, lastName, email, phone, role, isActive, address, city, state, pincode, badgeNumber, assignedArea } = req.body;
  
  const user = await User.findByPk(req.params.id);
  
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  const updateData = {};
  if (firstName !== undefined) updateData.firstName = firstName;
  if (lastName !== undefined) updateData.lastName = lastName;
  if (email !== undefined) updateData.email = email;
  if (phone !== undefined) updateData.phone = phone;
  if (role !== undefined) updateData.role = role;
  if (isActive !== undefined) updateData.isActive = isActive;
  if (address !== undefined) updateData.address = address;
  if (city !== undefined) updateData.city = city;
  if (state !== undefined) updateData.state = state;
  if (pincode !== undefined) updateData.pincode = pincode;
  if (badgeNumber !== undefined) updateData.badgeNumber = badgeNumber;
  if (assignedArea !== undefined) updateData.assignedArea = assignedArea;

  const previousValue = user.toJSON();
  await user.update(updateData);

  // Log user update
  await authService.logAuditEvent({
    userId: req.userId,
    action: 'USER_UPDATED',
    entityType: 'user',
    entityId: user.id,
    previousValue,
    newValue: updateData,
    description: `User updated: ${user.email}`,
    severity: 'warning',
    req
  });

  res.status(200).json({
    success: true,
    message: 'User updated successfully.',
    data: { user: user.toJSON() }
  });
}));

/**
 * @route   DELETE /api/v1/admin/users/:id
 * @desc    Delete user
 * @access  Admin
 */
router.delete('/users/:id', userController.deleteUser);

// ==================== AUDIT LOGS ====================

/**
 * @route   GET /api/v1/admin/audit-logs
 * @desc    Get audit logs
 * @access  Admin
 */
router.get('/audit-logs', paginationValidator, dateRangeValidator, validate, asyncHandler(async (req, res) => {
  const { 
    page = 1, 
    limit = 50, 
    action, 
    userId, 
    entityType,
    severity,
    startDate, 
    endDate,
    sortBy = 'createdAt',
    sortOrder = 'DESC'
  } = req.query;
  
  const offset = (page - 1) * limit;
  const { Op } = await import('sequelize');
  const whereClause = {};

  if (action) whereClause.action = { [Op.iLike]: `%${action}%` };
  if (userId) whereClause.userId = userId;
  if (entityType) whereClause.entityType = entityType;
  if (severity) whereClause.severity = severity;

  if (startDate || endDate) {
    whereClause.createdAt = {};
    if (startDate) whereClause.createdAt[Op.gte] = new Date(startDate);
    if (endDate) whereClause.createdAt[Op.lte] = new Date(endDate);
  }

  const { count, rows } = await AuditLog.findAndCountAll({
    where: whereClause,
    include: [{
      model: User,
      as: 'user',
      attributes: ['id', 'firstName', 'lastName', 'email', 'role']
    }],
    order: [[sortBy, sortOrder]],
    limit: parseInt(limit),
    offset
  });

  res.status(200).json({
    success: true,
    data: buildPaginationResponse(rows, parseInt(page), parseInt(limit), count)
  });
}));

// ==================== SYSTEM CONFIGURATION ====================

/**
 * @route   GET /api/v1/admin/config
 * @desc    Get enforced system settings
 * @access  Admin
 */
router.get('/config', asyncHandler(async (req, res) => {
  const settings = await systemSettingService.getAll();

  res.status(200).json({
    success: true,
    data: { settings }
  });
}));

/**
 * @route   PUT /api/v1/admin/config
 * @desc    Bulk update enforced system settings
 * @access  Admin
 */
router.put('/config', asyncHandler(async (req, res) => {
  const updates = req.body;

  await systemSettingService.bulkUpdate(updates);

  await authService.logAuditEvent({
    userId: req.userId,
    action: 'SYSTEM_SETTINGS_UPDATED',
    entityType: 'system_settings',
    description: `Updated ${Object.keys(updates).length} system settings`,
    severity: 'warning',
    req
  });

  clearConfigCache();

  res.status(200).json({
    success: true,
    message: `${Object.keys(updates).length} settings updated successfully.`
  });
}));

// ==================== VIOLATION RULES ====================

/**
 * @route   GET /api/v1/admin/violation-rules
 * @desc    Get all violation rules
 * @access  Admin
 */
router.get('/violation-rules', asyncHandler(async (req, res) => {
  const rules = await ViolationRule.findAll({
    order: [['violationType', 'ASC']]
  });

  // Transform backend field names to frontend-friendly names
  const transformedRules = rules.map(rule => {
    const ruleData = rule.toJSON();
    return {
      ...ruleData,
      // Add frontend-friendly aliases
      baseFine: ruleData.baseFineAmount,
      maxFine: ruleData.maxFineAmount,
      points: ruleData.pointsDeduction,
      aiDetectable: ruleData.aiDetectionEnabled,
      displayName: ruleData.name, // Map 'name' to 'displayName'
    };
  });

  res.status(200).json({
    success: true,
    data: { rules: transformedRules }
  });
}));

/**
 * @route   POST /api/v1/admin/violation-rules
 * @desc    Create a new violation rule
 * @access  Admin
 */
router.post('/violation-rules', asyncHandler(async (req, res) => {
  const {
    violationType,
    description,
    baseFineAmount,
    repeatOffenderMultiplier,
    maxFineAmount,
    gracePeriodDays,
    lateFeePenalty,
    pointsDeduction,
    isActive,
    aiDetectionEnabled,
    minConfidenceThreshold
  } = req.body;

  // Check if rule already exists
  const existingRule = await ViolationRule.findOne({ where: { violationType } });
  if (existingRule) {
    throw new AppError('Violation rule for this type already exists.', 400, 'RULE_EXISTS');
  }

  const rule = await ViolationRule.create({
    violationType,
    description: description || '',
    baseFineAmount: baseFineAmount || 500,
    repeatOffenderMultiplier: repeatOffenderMultiplier || 1.5,
    maxFineAmount: maxFineAmount || 5000,
    gracePeriodDays: gracePeriodDays || 15,
    lateFeePenalty: lateFeePenalty || 10,
    pointsDeduction: pointsDeduction || 0,
    isActive: isActive !== undefined ? isActive : true,
    aiDetectionEnabled: aiDetectionEnabled !== undefined ? aiDetectionEnabled : true,
    minConfidenceThreshold: minConfidenceThreshold || 0.8
  });

  // Log rule creation
  await authService.logAuditEvent({
    userId: req.userId,
    action: 'VIOLATION_RULE_CREATED',
    entityType: 'violation_rule',
    entityId: rule.id,
    newValue: rule.toJSON(),
    description: `Violation rule created: ${rule.violationType}`,
    severity: 'warning',
    req
  });

  res.status(201).json({
    success: true,
    message: 'Violation rule created successfully.',
    data: { rule }
  });
}));

/**
 * @route   PUT /api/v1/admin/violation-rules/:id
 * @desc    Update violation rule
 * @access  Admin
 */
router.put('/violation-rules/:id', asyncHandler(async (req, res) => {
  const rule = await ViolationRule.findByPk(req.params.id);

  if (!rule) {
    throw new AppError('Violation rule not found.', 404, 'RULE_NOT_FOUND');
  }

  // Map frontend field names to backend model field names
  const fieldMapping = {
    // Frontend → Backend
    baseFine: 'baseFineAmount',
    maxFine: 'maxFineAmount',
    points: 'pointsDeduction',
    aiDetectable: 'aiDetectionEnabled',
    displayName: 'name', // Map displayName to name
    // Fields that match (no mapping needed):
    // repeatOffenderMultiplier, gracePeriodDays, lateFeePenalty, 
    // isActive, minConfidenceThreshold, description
  };

  const allowedFields = [
    'baseFineAmount', 'repeatOffenderMultiplier', 'maxFineAmount',
    'gracePeriodDays', 'lateFeePenalty', 'pointsDeduction',
    'isActive', 'aiDetectionEnabled', 'minConfidenceThreshold',
    'name', 'description' // Also allow name and description updates
  ];

  // Map incoming fields and filter to allowed fields
  const updateData = {};
  Object.entries(req.body).forEach(([key, value]) => {
    // Map frontend field name to backend field name
    const backendField = fieldMapping[key] || key;
    
    // Only include if it's an allowed field
    if (allowedFields.includes(backendField)) {
      updateData[backendField] = value;
    }
  });

  // Don't proceed if no valid update fields
  if (Object.keys(updateData).length === 0) {
    throw new AppError('No valid fields to update.', 400, 'NO_UPDATE_FIELDS');
  }

  const previousValue = rule.toJSON();
  await rule.update(updateData);
  
  // Reload to get fresh data
  await rule.reload();

  // Log rule change
  await authService.logAuditEvent({
    userId: req.userId,
    action: 'VIOLATION_RULE_UPDATED',
    entityType: 'violation_rule',
    entityId: rule.id,
    previousValue,
    newValue: rule.toJSON(), // Log actual new state, not just updateData
    description: `Violation rule updated: ${rule.violationType}`,
    severity: 'warning',
    req
  });

  // Transform response to match frontend expectations
  const ruleData = rule.toJSON();
  const transformedRule = {
    ...ruleData,
    baseFine: ruleData.baseFineAmount,
    maxFine: ruleData.maxFineAmount,
    points: ruleData.pointsDeduction,
    aiDetectable: ruleData.aiDetectionEnabled,
    displayName: ruleData.name,
  };

  res.status(200).json({
    success: true,
    message: 'Violation rule updated successfully.',
    data: { rule: transformedRule }
  });
}));

/**
 * @route   DELETE /api/v1/admin/violation-rules/:id
 * @desc    Delete violation rule
 * @access  Admin
 */
router.delete('/violation-rules/:id', asyncHandler(async (req, res) => {
  const rule = await ViolationRule.findByPk(req.params.id);

  if (!rule) {
    throw new AppError('Violation rule not found.', 404, 'RULE_NOT_FOUND');
  }

  const ruleData = rule.toJSON();
  await rule.destroy();

  // Log rule deletion
  await authService.logAuditEvent({
    userId: req.userId,
    action: 'VIOLATION_RULE_DELETED',
    entityType: 'violation_rule',
    entityId: req.params.id,
    previousValue: ruleData,
    description: `Violation rule deleted: ${ruleData.violationType}`,
    severity: 'critical',
    req
  });

  res.status(200).json({
    success: true,
    message: 'Violation rule deleted successfully.'
  });
}));

// ==================== AI SERVICE STATUS ====================

/**
 * @route   GET /api/v1/admin/ai-status
 * @desc    Get AI service status
 * @access  Admin
 */
router.get('/ai-status', asyncHandler(async (req, res) => {
  const status = await aiService.getHealthStatus();

  res.status(200).json({
    success: true,
    data: status
  });
}));

// ==================== DASHBOARD OVERVIEW ====================

/**
 * @route   GET /api/v1/admin/dashboard
 * @desc    Get admin dashboard overview
 * @access  Admin
 */
router.get('/dashboard', asyncHandler(async (req, res) => {
  const { Op } = await import('sequelize');
  const { Violation, Dispute, Payment, TrafficVideo } = await import('../models/index.js');
  const sequelize = (await import('../config/database.js')).default;

  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const startOfDay = new Date(today.setHours(0, 0, 0, 0));

  // User counts
  const userCounts = await User.findAll({
    attributes: [
      'role',
      [sequelize.fn('COUNT', sequelize.col('id')), 'count']
    ],
    group: ['role']
  });

  // Violation counts
  const violationStats = await Violation.findOne({
    attributes: [
      [sequelize.fn('COUNT', sequelize.col('id')), 'total'],
      [sequelize.fn('COUNT', sequelize.literal("CASE WHEN status = 'pending_review' THEN 1 END")), 'pending'],
      [sequelize.fn('COUNT', sequelize.literal("CASE WHEN created_at >= '" + startOfDay.toISOString() + "' THEN 1 END")), 'today'],
      [sequelize.fn('COUNT', sequelize.literal("CASE WHEN created_at >= '" + startOfMonth.toISOString() + "' THEN 1 END")), 'thisMonth']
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
      users: userCounts.reduce((acc, row) => {
        acc[row.role] = parseInt(row.dataValues.count);
        return acc;
      }, {}),
      violations: {
        total: parseInt(violationStats?.dataValues.total || 0),
        pending: parseInt(violationStats?.dataValues.pending || 0),
        today: parseInt(violationStats?.dataValues.today || 0),
        thisMonth: parseInt(violationStats?.dataValues.thisMonth || 0)
      },
      disputes: {
        total: parseInt(disputeStats?.dataValues.total || 0),
        pending: parseInt(disputeStats?.dataValues.pending || 0)
      },
      payments: {
        total: parseInt(paymentStats?.dataValues.totalPayments || 0),
        collection: parseFloat(paymentStats?.dataValues.totalCollection || 0)
      },
      videos: {
        total: parseInt(videoStats?.dataValues.total || 0),
        processing: parseInt(videoStats?.dataValues.processing || 0),
        pending: parseInt(videoStats?.dataValues.pending || 0)
      }
    }
  });
}));

// ==================== ANALYTICS ====================

/**
 * @route   GET /api/v1/admin/analytics
 * @desc    Get analytics data for charts
 * @access  Admin
 */
router.get('/analytics', asyncHandler(async (req, res) => {
  const { Op } = await import('sequelize');
  const { Violation, Payment, User, TrafficVideo } = await import('../models/index.js');
  const sequelize = (await import('../config/database.js')).default;

  const { period = '7days' } = req.query;

  // Calculate date range
  const now = new Date();
  let startDate = new Date();
  switch (period) {
    case '7days':
      startDate.setDate(now.getDate() - 7);
      break;
    case '30days':
      startDate.setDate(now.getDate() - 30);
      break;
    case '90days':
      startDate.setDate(now.getDate() - 90);
      break;
    case 'year':
      startDate.setFullYear(now.getFullYear() - 1);
      break;
    default:
      startDate.setDate(now.getDate() - 7);
  }

  // 1. Violations by Type
  const violationsByType = await Violation.findAll({
    where: {
      createdAt: { [Op.gte]: startDate }
    },
    attributes: [
      'violationType',
      [sequelize.fn('COUNT', sequelize.col('id')), 'count']
    ],
    group: ['violationType']
  });

  // 2. Violations by Status
  const violationsByStatus = await Violation.findAll({
    attributes: [
      'status',
      [sequelize.fn('COUNT', sequelize.col('id')), 'count']
    ],
    group: ['status']
  });

  // 3. Revenue Over Time (Daily for last 30 days)
  const revenueOverTime = await Payment.findAll({
    where: {
      status: 'completed',
      paidAt: { [Op.gte]: startDate }
    },
    attributes: [
      [sequelize.fn('DATE', sequelize.col('paid_at')), 'date'],
      [sequelize.fn('SUM', sequelize.col('total_amount')), 'revenue'],
      [sequelize.fn('COUNT', sequelize.col('id')), 'count']
    ],
    group: [sequelize.fn('DATE', sequelize.col('paid_at'))],
    order: [[sequelize.fn('DATE', sequelize.col('paid_at')), 'ASC']]
  });

  // 4. Violations Trend Over Time
  const violationsTrend = await Violation.findAll({
    where: {
      createdAt: { [Op.gte]: startDate }
    },
    attributes: [
      [sequelize.fn('DATE', sequelize.col('created_at')), 'date'],
      [sequelize.fn('COUNT', sequelize.col('id')), 'count']
    ],
    group: [sequelize.fn('DATE', sequelize.col('created_at'))],
    order: [[sequelize.fn('DATE', sequelize.col('created_at')), 'ASC']]
  });

  // 5. Police Performance (Violations reviewed + Revenue generated)
  const policePerformance = await Violation.findAll({
    where: {
      reviewedBy: { [Op.ne]: null },
      reviewedAt: { [Op.gte]: startDate }
    },
    include: [{
      model: User,
      as: 'reviewer',
      attributes: [
        ['first_name', 'firstName'],
        ['last_name', 'lastName'],
        ['badge_number', 'badgeNumber']
      ]
    }, {
      model: Payment,
      as: 'payments',
      attributes: ['totalAmount'],
      where: { status: 'completed' },
      required: false
    }],
    attributes: [
      ['reviewed_by', 'reviewedBy'],
      [sequelize.fn('COUNT', sequelize.col('Violation.id')), 'reviewedCount']
    ],
    group: [
      'reviewedBy',
      sequelize.col('reviewer.id'),
      sequelize.col('reviewer.first_name'),
      sequelize.col('reviewer.last_name'),
      sequelize.col('reviewer.badge_number')
    ],
    raw: true,
    subQuery: false
  });

  // 6. Top Violation Locations
  const topLocations = await Violation.findAll({
    where: {
      location: { [Op.ne]: null },
      createdAt: { [Op.gte]: startDate }
    },
    attributes: [
      'location',
      [sequelize.fn('COUNT', sequelize.col('id')), 'count']
    ],
    group: ['location'],
    order: [[sequelize.fn('COUNT', sequelize.col('id')), 'DESC']],
    limit: 10
  });

  // Format data for charts
  const violationTypeMapping = {
    'red_light': 'Red Light',
    'speed_violation': 'Speeding',
    'lane_violation': 'Lane Violation',
    'wrong_way': 'Wrong Way',
    'no_helmet': 'No Helmet',
    'no_seatbelt': 'No Seatbelt',
    'triple_riding': 'Triple Riding',
    'illegal_parking': 'Illegal Parking',
    'signal_jump': 'Signal Jump',
    'zebra_crossing': 'Zebra Crossing',
    'other': 'Other'
  };

  const statusMapping = {
    'pending_review': 'Pending Review',
    'manual_review': 'Manual Review',
    'approved': 'Approved',
    'rejected': 'Rejected',
    'disputed': 'Disputed',
    'resolved': 'Resolved',
    'paid': 'Paid'
  };

  res.status(200).json({
    success: true,
    data: {
      violationsByType: violationsByType.map(v => ({
        type: violationTypeMapping[v.violationType] || v.violationType,
        count: parseInt(v.dataValues.count)
      })),
      violationsByStatus: violationsByStatus.map(v => ({
        status: statusMapping[v.status] || v.status,
        count: parseInt(v.dataValues.count)
      })),
      revenueOverTime: revenueOverTime.map(r => ({
        date: r.dataValues.date,
        revenue: parseFloat(r.dataValues.revenue || 0),
        count: parseInt(r.dataValues.count || 0)
      })),
      violationsTrend: violationsTrend.map(v => ({
        date: v.dataValues.date,
        count: parseInt(v.dataValues.count)
      })),
      policePerformance: policePerformance.map(p => ({
        officer: p.reviewer ? `${p.reviewer.firstName} ${p.reviewer.lastName}` : 'Unknown',
        badgeNumber: p.reviewer?.badgeNumber || 'N/A',
        reviewedCount: parseInt(p.dataValues.reviewedCount),
        // Revenue calculation would need a subquery, simplified for now
        revenue: 0
      })),
      topLocations: topLocations.map(l => ({
        location: l.location,
        count: parseInt(l.dataValues.count)
      }))
    }
  });
}));

export default router;
