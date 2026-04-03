import disputeService from '../services/disputeService.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import logger from '../utils/logger.js';

/**
 * File a new dispute (Citizen)
 * POST /api/v1/disputes
 */
export const fileDispute = asyncHandler(async (req, res) => {
  // Handle file uploads for supporting documents
  let supportingDocuments = null;
  if (req.files && req.files.length > 0) {
    supportingDocuments = req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      path: `/uploads/documents/${file.filename}`,
      size: file.size,
      mimetype: file.mimetype
    }));
  }

  // FIXED: Extract fields from FormData (multipart/form-data)
  // When using FormData with file uploads, express-validator processes fields differently
  const disputeData = {
    violationId: req.body.violationId,
    disputeReason: req.body.disputeReason,
    detailedExplanation: req.body.detailedExplanation,
    supportingDocuments
  };
  
  // Validate required fields
  if (!disputeData.disputeReason || !disputeData.detailedExplanation) {
    throw new AppError(
      'Missing required fields: disputeReason and detailedExplanation are required',
      400,
      'MISSING_REQUIRED_FIELDS'
    );
  }

  const dispute = await disputeService.fileDispute(req.userId, disputeData, req);
  
  res.status(201).json({
    success: true,
    message: 'Dispute filed successfully. It will be reviewed shortly.',
    data: { dispute }
  });
});

/**
 * Get citizen's disputes
 * GET /api/v1/disputes/my-disputes
 */
export const getMyDisputes = asyncHandler(async (req, res) => {
  const result = await disputeService.getCitizenDisputes(req.userId, req.query);
  
  res.status(200).json({
    success: true,
    data: result
  });
});

/**
 * Get single dispute details
 * GET /api/v1/disputes/:id
 */
export const getDispute = asyncHandler(async (req, res) => {
  const dispute = await disputeService.getDisputeById(
    req.params.id,
    req.userId,
    req.userRole
  );
  
  res.status(200).json({
    success: true,
    data: { dispute }
  });
});

/**
 * Get all disputes (Police/Admin)
 * GET /api/v1/disputes
 */
export const getAllDisputes = asyncHandler(async (req, res) => {
  const result = await disputeService.getAllDisputes(req.query);
  
  res.status(200).json({
    success: true,
    data: result
  });
});

/**
 * Get pending disputes (Police/Admin)
 * GET /api/v1/disputes/pending
 */
export const getPendingDisputes = asyncHandler(async (req, res) => {
  const result = await disputeService.getAllDisputes({
    ...req.query,
    status: 'pending,under_review'
  });
  
  res.status(200).json({
    success: true,
    data: result
  });
});

/**
 * Review dispute (Police/Admin)
 * POST /api/v1/disputes/:id/review
 */
export const reviewDispute = asyncHandler(async (req, res) => {
  const dispute = await disputeService.reviewDispute(
    req.params.id,
    req.body,
    req.userId,
    req
  );
  
  const statusMessages = {
    approved: 'Dispute approved. Fine has been adjusted accordingly.',
    rejected: 'Dispute rejected. Original fine stands.',
    escalated: 'Dispute escalated for further review.'
  };
  
  res.status(200).json({
    success: true,
    message: statusMessages[req.body.status] || 'Dispute reviewed successfully.',
    data: { dispute }
  });
});

/**
 * Get dispute statistics (Admin)
 * GET /api/v1/disputes/statistics
 */
export const getDisputeStats = asyncHandler(async (req, res) => {
  const stats = await disputeService.getDisputeStats(req.query);
  
  res.status(200).json({
    success: true,
    data: { stats }
  });
});

/**
 * Resolve dispute with Accept/Reject (Police quick action)
 * PUT /api/v1/disputes/:id/resolve
 */
export const resolveDispute = asyncHandler(async (req, res) => {
  const { action, resolutionNote } = req.body;
  
  // Validate action
  if (!action || !['accept', 'reject'].includes(action)) {
    throw new AppError('Invalid action. Must be "accept" or "reject"', 400, 'INVALID_ACTION');
  }
  
  const dispute = await disputeService.resolveDispute(
    req.params.id,
    action,
    resolutionNote,
    req.userId,
    req
  );
  
  const messages = {
    accept: 'Dispute accepted. Fine has been waived.',
    reject: 'Dispute rejected. Original fine stands.'
  };
  
  res.status(200).json({
    success: true,
    message: messages[action],
    data: { dispute }
  });
});

export default {
  fileDispute,
  getMyDisputes,
  getDispute,
  getAllDisputes,
  getPendingDisputes,
  reviewDispute,
  resolveDispute,
  getDisputeStats
};
