import { Payment, Violation, User } from '../models/index.js';
import sequelize from '../config/database.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { generateTransactionId, generateReceiptNumber, calculateLateFee, buildPaginationResponse, getClientIP } from '../utils/helpers.js';
import systemSettingService from '../services/systemSettingService.js';
import authService from '../services/authService.js';
import logger from '../utils/logger.js';

/**
 * Initialize payment for a violation
 * POST /api/v1/payments/initiate
 */
export const initiatePayment = asyncHandler(async (req, res) => {
  const { violationId, paymentMethod } = req.body;
  const { Vehicle } = await import('../models/index.js');

  // Get violation details with vehicle ownership
  const violation = await Violation.findByPk(violationId, {
    include: [{
      model: Vehicle,
      as: 'vehicle',
      include: [{
        model: User,
        as: 'owner',
        attributes: ['id']
      }]
    }]
  });

  if (!violation) {
    throw new AppError('Violation not found.', 404, 'VIOLATION_NOT_FOUND');
  }

  // CRITICAL: Verify vehicle ownership for citizens
  if (req.userRole === 'citizen') {
    const vehicleOwnerId = violation.vehicle?.owner?.id;
    if (!vehicleOwnerId || vehicleOwnerId !== req.userId) {
      throw new AppError('You can only pay for violations on your own vehicles.', 403, 'ACCESS_DENIED');
    }
  }

  // Check if already paid
  if (violation.status === 'paid') {
    throw new AppError('This violation has already been paid.', 400, 'ALREADY_PAID');
  }

  // Check if can be paid
  if (!['approved', 'resolved', 'issued'].includes(violation.status)) {
    throw new AppError('This violation cannot be paid in its current status.', 400, 'CANNOT_PAY');
  }

  // Calculate amounts with enforced late fee from system settings
  const baseAmount = parseFloat(violation.fineAmount);
  const lateFeePercentage = await systemSettingService.get('payment.late_fee_percentage');
  const lateFee = calculateLateFee(violation.dueDate, baseAmount, lateFeePercentage);
  const totalAmount = baseAmount + lateFee;

  // Check for existing pending payment
  const existingPayment = await Payment.findOne({
    where: {
      violationId,
      status: { [await import('sequelize').then(m => m.Op.in)]: ['initiated', 'pending'] }
    }
  });

  if (existingPayment) {
    // Return existing payment if still valid (within 30 minutes)
    const paymentAge = (new Date() - new Date(existingPayment.createdAt)) / 60000;
    if (paymentAge < 30) {
      return res.status(200).json({
        success: true,
        message: 'Using existing payment session.',
        data: {
          payment: existingPayment,
          amount: baseAmount,
          lateFee,
          totalAmount
        }
      });
    }
    // Cancel old payment
    await existingPayment.update({ status: 'cancelled' });
  }

  // Create payment record
  const payment = await Payment.create({
    violationId,
    paidBy: req.userId,
    amount: baseAmount,
    paymentMethod: paymentMethod || 'pending', // Use 'pending' if not provided yet
    transactionId: generateTransactionId(),
    lateFee,
    totalAmount,
    status: 'initiated',
    ipAddress: getClientIP(req),
    userAgent: req.get('User-Agent')
  });

  // Log payment initiation
  await authService.logAuditEvent({
    userId: req.userId,
    action: 'PAYMENT_INITIATED',
    entityType: 'payment',
    entityId: payment.id,
    description: `Payment initiated for violation: ${violation.challanNumber}`,
    metadata: { amount: totalAmount, method: paymentMethod },
    req
  });

  // In a real system, integrate with payment gateway here
  // For now, return payment details for frontend to handle

  res.status(201).json({
    success: true,
    message: 'Payment initiated. Please complete the transaction.',
    data: {
      payment,
      paymentDetails: {
        transactionId: payment.transactionId,
        amount: baseAmount,
        lateFee,
        totalAmount,
        currency: 'INR',
        violationId,
        challanNumber: violation.challanNumber
      }
    }
  });
});

/**
 * Confirm payment completion
 * POST /api/v1/payments/:id/confirm
 */
export const confirmPayment = asyncHandler(async (req, res) => {
  const { gatewayTransactionId, gatewayOrderId, gatewayResponse, paymentMethod } = req.body;

  const payment = await Payment.findByPk(req.params.id);

  if (!payment) {
    throw new AppError('Payment not found.', 404, 'PAYMENT_NOT_FOUND');
  }

  if (payment.paidBy !== req.userId) {
    throw new AppError('You are not authorized to confirm this payment.', 403, 'UNAUTHORIZED');
  }

  if (payment.status === 'completed') {
    throw new AppError('Payment already completed.', 400, 'ALREADY_COMPLETED');
  }

  if (payment.status === 'failed' || payment.status === 'cancelled') {
    throw new AppError('This payment session is no longer valid.', 400, 'INVALID_PAYMENT');
  }

  // In production, verify with payment gateway here
  // For demonstration, we'll simulate successful verification

  // ✅ CRITICAL: Wrap payment + violation update in atomic transaction
  await sequelize.transaction(async (t) => {
    // Update payment record
    const updateData = {
      status: 'completed',
      gatewayTransactionId,
      gatewayOrderId,
      gatewayResponse,
      receiptNumber: generateReceiptNumber(),
      paidAt: new Date()
    };

    // Update paymentMethod if provided (user selected during payment)
    if (paymentMethod && paymentMethod !== 'pending') {
      updateData.paymentMethod = paymentMethod;
    }

    await payment.update(updateData, { transaction: t });

    // Update violation status (in same transaction)
    const violation = await Violation.findByPk(payment.violationId, { transaction: t });
    
    if (!violation) {
      throw new AppError('Associated violation not found.', 404, 'VIOLATION_NOT_FOUND');
    }
    
    // Check violation isn't already paid (race condition protection)
    if (violation.status === 'paid') {
      throw new AppError('Violation already marked as paid.', 400, 'ALREADY_PAID');
    }
    
    await violation.update({ 
      status: 'paid',
      paymentId: payment.id // Link payment to violation
    }, { transaction: t });
    
    // Transaction commits here automatically if no errors
    // If any operation fails, entire transaction rolls back
  });

  // Reload payment to get updated data
  await payment.reload();
  
  // Get violation for response
  const violation = await Violation.findByPk(payment.violationId);

  // Log payment completion
  await authService.logAuditEvent({
    userId: req.userId,
    action: 'PAYMENT_COMPLETED',
    entityType: 'payment',
    entityId: payment.id,
    description: `Payment completed for violation: ${violation.challanNumber}`,
    metadata: { 
      receiptNumber: payment.receiptNumber,
      amount: payment.totalAmount
    },
    req
  });

  logger.info(`Payment completed: ${payment.id} for violation: ${violation.challanNumber}`);

  res.status(200).json({
    success: true,
    message: 'Payment successful! Receipt has been generated.',
    data: {
      payment,
      receipt: {
        receiptNumber: payment.receiptNumber,
        transactionId: payment.transactionId,
        amount: payment.totalAmount,
        paidAt: payment.paidAt,
        challanNumber: violation.challanNumber
      }
    }
  });
});

/**
 * Get payment history (Citizen)
 * GET /api/v1/payments/my-payments
 */
export const getMyPayments = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, status, sortBy = 'createdAt', sortOrder = 'DESC' } = req.query;
  const offset = (page - 1) * limit;

  const whereClause = { paidBy: req.userId };
  if (status) whereClause.status = status;

  const { count, rows } = await Payment.findAndCountAll({
    where: whereClause,
    include: [{
      model: Violation,
      as: 'violation',
      attributes: ['id', 'challanNumber', 'violationType', 'violationTime']
    }],
    order: [[sortBy, sortOrder]],
    limit: parseInt(limit),
    offset
  });

  // Calculate payment statistics
  const { sequelize } = await import('sequelize');
  const statistics = await Payment.findOne({
    where: { paidBy: req.userId, status: 'completed' },
    attributes: [
      [sequelize.fn('SUM', sequelize.col('total_amount')), 'totalPaid'],
      [sequelize.fn('COUNT', sequelize.col('id')), 'totalTransactions']
    ],
    raw: true
  });

  // Count pending payments
  const pendingCount = await Payment.count({
    where: { 
      paidBy: req.userId, 
      status: { [await import('sequelize').then(m => m.Op.in)]: ['initiated', 'pending'] }
    }
  });

  const stats = {
    totalPaid: parseFloat(statistics?.totalPaid || 0),
    totalTransactions: parseInt(statistics?.totalTransactions || 0),
    pendingPayments: pendingCount
  };

  res.status(200).json({
    success: true,
    data: {
      ...buildPaginationResponse(rows, parseInt(page), parseInt(limit), count),
      stats
    }
  });
});

/**
 * Get payment details
 * GET /api/v1/payments/:id
 */
export const getPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findByPk(req.params.id, {
    include: [{
      model: Violation,
      as: 'violation'
    }, {
      model: User,
      as: 'payer',
      attributes: ['id', 'firstName', 'lastName', 'email']
    }]
  });

  if (!payment) {
    throw new AppError('Payment not found.', 404, 'PAYMENT_NOT_FOUND');
  }

  // Check access
  if (req.userRole === 'citizen' && payment.paidBy !== req.userId) {
    throw new AppError('Access denied.', 403, 'ACCESS_DENIED');
  }

  res.status(200).json({
    success: true,
    data: { payment }
  });
});

/**
 * Get all payments (Admin)
 * GET /api/v1/payments
 */
export const getAllPayments = asyncHandler(async (req, res) => {
  const { 
    page = 1, 
    limit = 20, 
    status, 
    paymentMethod,
    startDate,
    endDate,
    sortBy = 'createdAt', 
    sortOrder = 'DESC' 
  } = req.query;
  
  const offset = (page - 1) * limit;
  const { Op } = await import('sequelize');
  const whereClause = {};

  if (status) whereClause.status = status;
  if (paymentMethod) whereClause.paymentMethod = paymentMethod;

  if (startDate || endDate) {
    whereClause.paidAt = {};
    if (startDate) whereClause.paidAt[Op.gte] = new Date(startDate);
    if (endDate) whereClause.paidAt[Op.lte] = new Date(endDate);
  }

  const { count, rows } = await Payment.findAndCountAll({
    where: whereClause,
    include: [
      {
        model: Violation,
        as: 'violation',
        attributes: ['id', 'challanNumber', 'violationType']
      },
      {
        model: User,
        as: 'payer',
        attributes: ['id', 'firstName', 'lastName', 'email']
      }
    ],
    order: [[sortBy, sortOrder]],
    limit: parseInt(limit),
    offset
  });

  res.status(200).json({
    success: true,
    data: buildPaginationResponse(rows, parseInt(page), parseInt(limit), count)
  });
});

/**
 * Get payment statistics (Admin)
 * GET /api/v1/payments/statistics
 */
export const getPaymentStats = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const { Op } = await import('sequelize');
  const sequelize = (await import('../config/database.js')).default;

  const whereClause = { status: 'completed' };

  if (startDate || endDate) {
    whereClause.paidAt = {};
    if (startDate) whereClause.paidAt[Op.gte] = new Date(startDate);
    if (endDate) whereClause.paidAt[Op.lte] = new Date(endDate);
  }

  // Total collection
  const totalStats = await Payment.findOne({
    where: whereClause,
    attributes: [
      [sequelize.fn('COUNT', sequelize.col('id')), 'totalPayments'],
      [sequelize.fn('SUM', sequelize.col('total_amount')), 'totalCollection'],
      [sequelize.fn('AVG', sequelize.col('total_amount')), 'avgPayment'],
      [sequelize.fn('SUM', sequelize.col('late_fee')), 'totalLateFees']
    ]
  });

  // By payment method
  const methodStats = await Payment.findAll({
    where: whereClause,
    attributes: [
      'paymentMethod',
      [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      [sequelize.fn('SUM', sequelize.col('total_amount')), 'amount']
    ],
    group: ['paymentMethod']
  });

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalPayments: parseInt(totalStats?.dataValues.totalPayments || 0),
        totalCollection: parseFloat(totalStats?.dataValues.totalCollection || 0),
        avgPayment: parseFloat(totalStats?.dataValues.avgPayment || 0),
        totalLateFees: parseFloat(totalStats?.dataValues.totalLateFees || 0),
        byMethod: methodStats.map(m => ({
          method: m.paymentMethod,
          count: parseInt(m.dataValues.count),
          amount: parseFloat(m.dataValues.amount)
        }))
      }
    }
  });
});

export default {
  initiatePayment,
  confirmPayment,
  getMyPayments,
  getPayment,
  getAllPayments,
  getPaymentStats
};
