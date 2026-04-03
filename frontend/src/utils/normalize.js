/**
 * Data Normalization Utilities
 * Ensures consistent data shapes from API responses
 * Protects against malformed or missing backend data
 */

import { ensureString, ensureArray, ensureNumber, safeGet } from './safeOperations';

/**
 * Normalize a violation object from API response
 * Ensures all required fields exist with correct types
 * @param {any} violation - Raw violation data from API
 * @returns {Object} Normalized violation object
 */
export const normalizeViolation = (violation) => {
  if (!violation || typeof violation !== 'object') {
    if (process.env.NODE_ENV === 'development') {
      console.error('[normalizeViolation] Invalid violation data:', violation);
    }
    return {
      id: null,
      status: 'unknown',
      violationType: 'unknown',
      evidenceImageUrl: null,
      evidenceVideoUrl: null,
      evidenceClipUrl: null,
      aiAnalysis: null,
      disputeFactors: [],
      fineAmount: 0,
      vehicle: null,
      location: null,
      violationTime: null,
      createdAt: null,
      updatedAt: null,
    };
  }

  try {
    return {
      // Core identification
      id: ensureString(violation.id, null),
      status: ensureString(violation.status, 'unknown'),
      violationType: ensureString(violation.violationType, 'unknown'),
      referenceNumber: ensureString(violation.referenceNumber, null),
      
      // Evidence URLs - check multiple possible field names
      evidenceImageUrl: 
        ensureString(violation.evidenceImageUrl, null) || 
        ensureString(violation.evidenceFramePath, null) ||
        ensureString(safeGet(violation, 'aiDetectionMetadata.evidence_image_url'), null) ||
        ensureString(safeGet(violation, 'aiDetectionMetadata.annotated_path'), null) ||
        null,
      
      evidenceVideoUrl: 
        ensureString(violation.evidenceVideoUrl, null) || 
        ensureString(violation.evidenceVideoClipPath, null) ||
        ensureString(safeGet(violation, 'aiDetectionMetadata.evidence_video_clip_path'), null) ||
        null,
      
      evidenceClipUrl:
        ensureString(violation.evidenceClipUrl, null) ||
        ensureString(violation.evidenceVideoClipPath, null) ||
        null,
      
      cloudinaryFrameUrl: ensureString(violation.cloudinaryFrameUrl, null),
      cloudinaryClipUrl: ensureString(violation.cloudinaryClipUrl, null),
      
      // AI Analysis and metadata
      aiAnalysis: violation.aiDetectionMetadata || violation.aiAnalysis || null,
      aiDetectionMetadata: violation.aiDetectionMetadata || null,
      aiConfidenceScore: ensureNumber(violation.aiConfidenceScore, 0),
      confidence: ensureNumber(violation.confidence || violation.aiConfidenceScore, 0),
      aiExplanation: ensureString(violation.aiExplanation, null),
      speed: ensureNumber(violation.speed, null),
      
      // Dispute-related fields
      disputeFactors: ensureArray(
        safeGet(violation, 'aiDisputeAnalysis.factors') || 
        safeGet(violation, 'disputeFactors') ||
        []
      ),
      aiDisputeAnalysis: violation.aiDisputeAnalysis || null,
      dispute: violation.dispute || null,
      
      // Financial
      fineAmount: ensureNumber(violation.fineAmount, 0),
      
      // Vehicle information
      vehicle: normalizeVehicle(violation.vehicle),
      Vehicle: normalizeVehicle(violation.Vehicle || violation.vehicle),
      vehicleId: ensureString(violation.vehicleId, null),
      vehicleNumber: ensureString(violation.vehicleNumber || violation.detectedVehicleNumber, null),
      detectedVehicleNumber: ensureString(violation.detectedVehicleNumber || violation.vehicleNumber, null),
      detectedPlate: ensureString(violation.detectedPlate || violation.vehicleNumber, null),
      
      // Location and time
      location: ensureString(violation.location, null),
      latitude: violation.latitude || null,
      longitude: violation.longitude || null,
      violationTime: violation.violationTime || null,
      detectedAt: violation.detectedAt || violation.violationTime || violation.createdAt || null,
      
      // Timestamps
      createdAt: violation.createdAt || null,
      updatedAt: violation.updatedAt || null,
      
      // Review fields
      reviewedBy: ensureString(violation.reviewedBy, null),
      reviewedAt: violation.reviewedAt || null,
      reviewNotes: ensureString(violation.reviewNotes, null),
      
      // Challan fields
      challanNumber: ensureString(violation.challanNumber, null),
      challanGeneratedAt: violation.challanGeneratedAt || null,
      dueDate: violation.dueDate || null,
      
      // Frame/detection info
      frameNumber: violation.frameNumber || null,
      frameTimestamp: violation.frameTimestamp || null,
      
      // Video reference
      videoId: ensureString(violation.videoId, null),
      video: violation.video || null,
      
      // Payment info
      payment: violation.payment || null,
      
      // Preserve other fields that might be present
      ...Object.keys(violation).reduce((acc, key) => {
        if (!(key in acc)) {
          acc[key] = violation[key];
        }
        return acc;
      }, {}),
    };
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[normalizeViolation] Error normalizing violation:', error, violation);
    }
    return {
      id: null,
      status: 'error',
      violationType: 'unknown',
      evidenceImageUrl: null,
      evidenceVideoUrl: null,
      evidenceClipUrl: null,
      aiAnalysis: null,
      disputeFactors: [],
      fineAmount: 0,
    };
  }
};

/**
 * Normalize vehicle data
 * @param {any} vehicle - Raw vehicle data
 * @returns {Object|null} Normalized vehicle or null
 */
export const normalizeVehicle = (vehicle) => {
  if (!vehicle || typeof vehicle !== 'object') {
    return null;
  }
  
  try {
    return {
      id: ensureString(vehicle.id, null),
      registrationNumber: ensureString(vehicle.registrationNumber, ''),
      make: ensureString(vehicle.make, ''),
      model: ensureString(vehicle.model, ''),
      color: ensureString(vehicle.color, ''),
      type: ensureString(vehicle.type, ''),
      owner: vehicle.owner || null,
      User: vehicle.User ? {
        id: ensureString(vehicle.User.id, null),
        name: ensureString(vehicle.User.name, 'N/A'),
        email: ensureString(vehicle.User.email, null),
        phone: ensureString(vehicle.User.phone, null),
      } : null,
      userId: ensureString(vehicle.userId, null),
    };
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[normalizeVehicle] Error normalizing vehicle:', error);
    }
    return null;
  }
};

/**
 * Normalize dispute data
 * @param {any} dispute - Raw dispute data
 * @returns {Object|null} Normalized dispute or null
 */
export const normalizeDispute = (dispute) => {
  if (!dispute || typeof dispute !== 'object') {
    return null;
  }
  
  try {
    return {
      id: ensureString(dispute.id, null),
      status: ensureString(dispute.status, 'unknown'),
      reason: ensureString(dispute.reason, ''),
      category: ensureString(dispute.category, null),
      description: ensureString(dispute.description, ''),
      evidence: ensureArray(dispute.evidence, []),
      aiDisputeAnalysis: dispute.aiDisputeAnalysis || null,
      resolution: ensureString(dispute.resolution, null),
      resolvedBy: ensureString(dispute.resolvedBy, null),
      resolvedAt: dispute.resolvedAt || null,
      createdAt: dispute.createdAt || null,
      violation: dispute.violation ? normalizeViolation(dispute.violation) : null,
      violationId: ensureString(dispute.violationId, null),
    };
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[normalizeDispute] Error normalizing dispute:', error);
    }
    return null;
  }
};

/**
 * Normalize array of violations
 * @param {any} violations - Raw violations array
 * @returns {Array} Normalized violations array
 */
export const normalizeViolations = (violations) => {
  if (!Array.isArray(violations)) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[normalizeViolations] Expected array, got:', typeof violations);
    }
    return [];
  }
  
  return violations.map(v => normalizeViolation(v));
};

/**
 * Normalize API response structure
 * Handles common API response patterns
 * @param {any} response - Raw API response
 * @returns {Object} Normalized response
 */
export const normalizeAPIResponse = (response) => {
  if (!response || typeof response !== 'object') {
    return {
      success: false,
      data: null,
      message: 'Invalid response',
    };
  }
  
  return {
    success: response.success !== false,
    data: response.data || response,
    message: ensureString(response.message, null),
    error: response.error || null,
  };
};

/**
 * Normalize payment data
 * @param {any} payment - Raw payment data
 * @returns {Object|null} Normalized payment or null
 */
export const normalizePayment = (payment) => {
  if (!payment || typeof payment !== 'object') {
    return null;
  }
  
  try {
    return {
      id: ensureString(payment.id, null),
      amount: ensureNumber(payment.amount, 0),
      status: ensureString(payment.status, 'unknown'),
      paymentMethod: ensureString(payment.paymentMethod, null),
      transactionId: ensureString(payment.transactionId, null),
      receiptUrl: ensureString(payment.receiptUrl, null),
      paidAt: payment.paidAt || null,
      violation: payment.violation ? normalizeViolation(payment.violation) : null,
      violationId: ensureString(payment.violationId, null),
    };
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[normalizePayment] Error normalizing payment:', error);
    }
    return null;
  }
};
