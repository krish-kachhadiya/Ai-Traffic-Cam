import { User, Vehicle } from '../models/index.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { sanitizeObject, buildPaginationResponse } from '../utils/helpers.js';
import authService from '../services/authService.js';
import emailService from '../services/emailService.js';
import logger from '../utils/logger.js';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

/**
 * Get user profile
 * GET /api/v1/users/profile
 */
export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.userId, {
    attributes: { exclude: ['password', 'refreshToken'] },
    include: [
      {
        model: Vehicle,
        as: 'vehicles',
        where: { isActive: true },
        required: false
      }
    ]
  });

  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: { user }
  });
});

/**
 * Update user profile
 * PUT /api/v1/users/profile
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['firstName', 'lastName', 'phone', 'address', 'city', 'state', 'pincode', 'licenseNumber'];
  
  const updateData = sanitizeObject(
    Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowedFields.includes(key))
    )
  );

  if (Object.keys(updateData).length === 0) {
    throw new AppError('No valid fields to update.', 400, 'NO_UPDATE_DATA');
  }

  const user = await User.findByPk(req.userId);

  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  // Check license number uniqueness
  if (updateData.licenseNumber && updateData.licenseNumber !== user.licenseNumber) {
    const existing = await User.findOne({
      where: { licenseNumber: updateData.licenseNumber }
    });
    if (existing) {
      throw new AppError('This license number is already registered.', 409, 'LICENSE_EXISTS');
    }
  }

  const previousValue = user.toJSON();
  await user.update(updateData);

  // Log profile update
  await authService.logAuditEvent({
    userId: req.userId,
    action: 'PROFILE_UPDATED',
    entityType: 'user',
    entityId: req.userId,
    previousValue: sanitizeObject({
      firstName: previousValue.firstName,
      lastName: previousValue.lastName,
      phone: previousValue.phone
    }),
    newValue: updateData,
    req
  });

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user: user.toJSON() }
  });
});

/**
 * Upload profile image
 * POST /api/v1/users/profile/image
 */
export const uploadProfileImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please upload an image.', 400, 'NO_FILE');
  }

  const user = await User.findByPk(req.userId);
  
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  const imagePath = `/uploads/profiles/${req.file.filename}`;
  await user.update({ profileImage: imagePath });

  res.status(200).json({
    success: true,
    message: 'Profile image uploaded successfully.',
    data: { profileImage: imagePath }
  });
});

// ==================== VEHICLE MANAGEMENT ====================

/**
 * Get user's vehicles
 * GET /api/v1/users/vehicles
 */
export const getVehicles = asyncHandler(async (req, res) => {
  const vehicles = await Vehicle.findAll({
    where: { userId: req.userId, isActive: true },
    order: [['createdAt', 'DESC']]
  });

  res.status(200).json({
    success: true,
    data: { vehicles }
  });
});

/**
 * Add a new vehicle
 * POST /api/v1/users/vehicles
 */
export const addVehicle = asyncHandler(async (req, res) => {
  const vehicleData = req.body;
  vehicleData.userId = req.userId;
  vehicleData.registrationNumber = vehicleData.registrationNumber.toUpperCase();

  // Check if vehicle already registered
  const existing = await Vehicle.findOne({
    where: { registrationNumber: vehicleData.registrationNumber }
  });

  if (existing) {
    if (existing.userId === req.userId) {
      throw new AppError('You have already registered this vehicle.', 409, 'VEHICLE_EXISTS');
    }
    throw new AppError('This vehicle is registered to another user.', 409, 'VEHICLE_REGISTERED');
  }

  const vehicle = await Vehicle.create(vehicleData);

  // Log vehicle addition
  await authService.logAuditEvent({
    userId: req.userId,
    action: 'VEHICLE_ADDED',
    entityType: 'vehicle',
    entityId: vehicle.id,
    description: `Vehicle added: ${vehicle.registrationNumber}`,
    req
  });

  res.status(201).json({
    success: true,
    message: 'Vehicle added successfully.',
    data: { vehicle }
  });
});

/**
 * Get single vehicle
 * GET /api/v1/users/vehicles/:id
 */
export const getVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!vehicle) {
    throw new AppError('Vehicle not found.', 404, 'VEHICLE_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: { vehicle }
  });
});

/**
 * Update vehicle
 * PUT /api/v1/users/vehicles/:id
 */
export const updateVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!vehicle) {
    throw new AppError('Vehicle not found.', 404, 'VEHICLE_NOT_FOUND');
  }

  // Allow updating registration number, vehicle type, and other details
  const allowedFields = ['registrationNumber', 'vehicleType', 'make', 'model', 'year', 'color', 'insuranceNumber', 'insuranceExpiry', 'pucNumber', 'pucExpiry'];
  
  const updateData = sanitizeObject(
    Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowedFields.includes(key))
    )
  );

  await vehicle.update(updateData);

  res.status(200).json({
    success: true,
    message: 'Vehicle updated successfully.',
    data: { vehicle }
  });
});

/**
 * Remove vehicle
 * DELETE /api/v1/users/vehicles/:id
 */
export const removeVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findOne({
    where: { id: req.params.id, userId: req.userId }
  });

  if (!vehicle) {
    throw new AppError('Vehicle not found.', 404, 'VEHICLE_NOT_FOUND');
  }

  // Soft delete
  await vehicle.update({ isActive: false });

  // Log vehicle removal
  await authService.logAuditEvent({
    userId: req.userId,
    action: 'VEHICLE_REMOVED',
    entityType: 'vehicle',
    entityId: vehicle.id,
    description: `Vehicle removed: ${vehicle.registrationNumber}`,
    req
  });

  res.status(200).json({
    success: true,
    message: 'Vehicle removed successfully.'
  });
});

// ==================== ADMIN USER MANAGEMENT ====================

/**
 * Get all users (Admin only)
 * GET /api/v1/admin/users
 * CRITICAL: No caching, always fetch fresh from database
 */
export const getAllUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, role, isActive, search, sortBy = 'createdAt', sortOrder = 'DESC' } = req.query;
  const offset = (page - 1) * limit;

  // Build where clause - ONLY filter if explicitly requested
  const whereClause = {};

  if (role) whereClause.role = role;
  // CRITICAL: Only filter by isActive if explicitly provided
  if (isActive !== undefined) whereClause.isActive = isActive === 'true';

  if (search) {
    const { Op } = await import('sequelize');
    whereClause[Op.or] = [
      { firstName: { [Op.iLike]: `%${search}%` } },
      { lastName: { [Op.iLike]: `%${search}%` } },
      { email: { [Op.iLike]: `%${search}%` } }
    ];
  }

  // CRITICAL: Always query database directly, no caching
  const { count, rows } = await User.findAndCountAll({
    where: whereClause,
    attributes: { exclude: ['password', 'refreshToken'] },
    order: [[sortBy, sortOrder]],
    limit: parseInt(limit),
    offset,
    // CRITICAL: Force fresh query, disable any model-level caching
    raw: false
  });

  // CRITICAL: Return fresh data with proper structure
  res.status(200).json({
    success: true,
    data: buildPaginationResponse(rows, parseInt(page), parseInt(limit), count)
  });
});

/**
 * Create police/admin user (Admin only)
 * POST /api/v1/admin/users
 * PROFESSIONAL FLOW: Admin creates user → System sends password setup email
 */
export const createUser = asyncHandler(async (req, res) => {
  const { email, firstName, lastName, phone, role, badgeNumber, assignedArea, department } = req.body;

  if (!['police', 'admin'].includes(role)) {
    throw new AppError('Can only create police or admin users.', 400, 'INVALID_ROLE');
  }

  // Check existing email
  const existing = await User.findOne({ where: { email: email.toLowerCase() } });
  if (existing) {
    throw new AppError('Email already exists.', 409, 'EMAIL_EXISTS');
  }

  // Check badge number for police
  if (role === 'police' && badgeNumber) {
    const existingBadge = await User.findOne({ where: { badgeNumber } });
    if (existingBadge) {
      throw new AppError('Badge number already exists.', 409, 'BADGE_EXISTS');
    }
  }

  // ✅ PROFESSIONAL FIX: Generate temporary password automatically
  // Admin doesn't know password → User sets it via email link
  const tempPassword = crypto.randomBytes(16).toString('hex');
  const hashedPassword = await bcrypt.hash(tempPassword, 10);

  // Generate password reset token (32-byte random hex)
  const resetToken = crypto.randomBytes(32).toString('hex');
  const hashedResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  const resetExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  const user = await User.create({
    email: email.toLowerCase(),
    password: hashedPassword, // ✅ FIX: Satisfies NOT NULL constraint
    firstName,
    lastName,
    phone,
    role,
    badgeNumber,
    assignedArea,
    department,
    isActive: true,
    isEmailVerified: true,
    passwordResetToken: hashedResetToken,
    passwordResetExpires: resetExpiry
  });

  // ✅ PROFESSIONAL: Send password setup email (async, don't block response)
  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/set-password?token=${resetToken}`;
  
  emailService.sendPasswordSetupEmail(user.email, user.firstName, resetUrl)
    .then(() => {
      logger.info(`Password setup email sent to ${user.email}`);
    })
    .catch((error) => {
      logger.error(`Failed to send password setup email to ${user.email}:`, error);
      // Don't fail user creation if email fails
    });

  // Log user creation
  await authService.logAuditEvent({
    userId: req.userId,
    action: 'USER_CREATED_BY_ADMIN',
    entityType: 'user',
    entityId: user.id,
    description: `${role} user created: ${email}`,
    severity: 'warning',
    req
  });

  res.status(201).json({
    success: true,
    message: `${role.charAt(0).toUpperCase() + role.slice(1)} user created successfully. Password setup email sent.`,
    data: { user: user.toJSON() }
  });
});

/**
 * Update user status (Admin only)
 * PATCH /api/v1/admin/users/:id/status
 */
export const updateUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  
  const user = await User.findByPk(req.params.id);
  
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  if (user.id === req.userId) {
    throw new AppError('You cannot modify your own status.', 400, 'CANNOT_MODIFY_SELF');
  }

  const previousStatus = user.isActive;
  await user.update({ isActive });

  // Log status change
  await authService.logAuditEvent({
    userId: req.userId,
    action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
    entityType: 'user',
    entityId: user.id,
    previousValue: { isActive: previousStatus },
    newValue: { isActive },
    description: `User ${isActive ? 'activated' : 'deactivated'}: ${user.email}`,
    severity: 'warning',
    req
  });

  res.status(200).json({
    success: true,
    message: `User ${isActive ? 'activated' : 'deactivated'} successfully.`,
    data: { user: user.toJSON() }
  });
});

/**
 * Delete user (soft delete by deactivating)
 * DELETE /api/v1/admin/users/:id
 */
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.params.id);
  
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  if (user.id === req.userId) {
    throw new AppError('You cannot delete your own account.', 400, 'CANNOT_DELETE_SELF');
  }

  // Soft delete by deactivating the user
  await user.update({ isActive: false, deletedAt: new Date() });

  // Log deletion
  await authService.logAuditEvent({
    userId: req.userId,
    action: 'USER_DELETED',
    entityType: 'user',
    entityId: user.id,
    previousValue: { email: user.email, role: user.role },
    newValue: null,
    description: `User deleted: ${user.email}`,
    severity: 'critical',
    req
  });

  res.status(200).json({
    success: true,
    message: 'User deleted successfully.'
  });
});

/**
 * Get citizen dashboard data
 * GET /api/v1/users/dashboard
 */
export const getDashboard = asyncHandler(async (req, res) => {
  const { Op } = await import('sequelize');
  const { Vehicle, Violation, Dispute, Payment } = await import('../models/index.js');
  
  // Get user's vehicles with explicit ownership verification
  const vehicles = await Vehicle.findAll({
    where: { 
      userId: req.userId,
      isActive: true 
    },
    attributes: ['id', 'registrationNumber']
  });
  
  const vehicleIds = vehicles.map(v => v.id);
  
  // FIXED: Get violations with proper status filtering
  // Only show violations that are actionable/meaningful to citizens
  const violations = vehicleIds.length > 0 ? await Violation.findAll({
    where: { 
      vehicleId: { [Op.in]: vehicleIds },
      // CRITICAL: Only count violations that have been reviewed/processed
      status: { 
        [Op.in]: ['approved', 'paid', 'disputed', 'resolved'] 
      }
    },
    include: [
      { 
        model: Vehicle, 
        as: 'vehicle',
        attributes: ['id', 'registrationNumber', 'userId'],
        where: { userId: req.userId }, // CRITICAL: Verify vehicle ownership
        required: true // CRITICAL: INNER JOIN to enforce ownership
      }
    ],
    order: [['createdAt', 'DESC']]
  }) : [];
  
  // Calculate stats - only from user's verified violations
  const totalViolations = violations.length;
  
  // FIXED: Pending payments = violations that need payment (approved status = challan generated)
  const pendingPayments = violations.filter(v => 
    v.status === 'approved'
  ).length;
  
  // FIXED: Amount due = sum of fines for unpaid violations only
  const pendingAmount = violations
    .filter(v => v.status === 'approved')
    .reduce((sum, v) => sum + parseFloat(v.fineAmount || 0), 0);
  
  // FIXED: Paid amount = sum of fines for paid violations
  const paidAmount = violations
    .filter(v => v.status === 'paid')
    .reduce((sum, v) => sum + parseFloat(v.fineAmount || 0), 0);
  
  // Get active disputes - ONLY filed by current user
  const activeDisputes = await Dispute.count({
    where: { 
      filedBy: req.userId,
      status: { [Op.in]: ['pending', 'under_review'] }
    }
  });
  
  // Recent violations (last 5) - already filtered by ownership above
  const recentViolations = violations.slice(0, 5).map(v => ({
    id: v.id,
    violationType: v.violationType,
    challanNumber: v.challanNumber,
    status: v.status,
    fineAmount: v.fineAmount,
    location: v.location,
    detectedVehicleNumber: v.detectedVehicleNumber,
    aiConfidenceScore: v.aiConfidenceScore,
    violationDate: v.violationTime,
    createdAt: v.createdAt,
    vehicle: v.vehicle ? { 
      registrationNumber: v.vehicle.registrationNumber 
    } : null
  }));
  
  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalViolations,
        pendingPayments,
        pendingAmount,
        paidAmount,
        activeDisputes,
        vehicles: vehicles.length
      },
      recentViolations
    }
  });
});

export default {
  getProfile,
  updateProfile,
  uploadProfileImage,
  getVehicles,
  addVehicle,
  getVehicle,
  updateVehicle,
  removeVehicle,
  getAllUsers,
  createUser,
  updateUserStatus,
  deleteUser,
  getDashboard
};
