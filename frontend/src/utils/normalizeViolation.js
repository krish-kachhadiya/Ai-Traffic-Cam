/**
 * Strict Violation Normalization Layer
 * Guarantees consistent data structure from API responses
 * NEVER trust raw API data - always normalize first
 */

/**
 * Normalize violation data to guaranteed structure
 * @param {any} raw - Raw violation from API
 * @returns {Object} Normalized violation with guaranteed fields
 */
export function normalizeViolation(raw) {
  if (!raw || typeof raw !== 'object') {
    return createEmptyViolation();
  }

  return {
    // Core identification
    id: typeof raw?.id === 'string' ? raw.id : '',
    
    // Status - guaranteed string
    status: typeof raw?.status === 'string' ? raw.status : 'UNKNOWN',
    
    // Financial
    fineAmount: Number(raw?.fineAmount) || 0,
    
    // Vehicle info
    vehicleNumber: raw?.vehicleNumber || raw?.detectedVehicleNumber || raw?.detectedPlate || 'Unknown',
    vehicleId: raw?.vehicleId || null,
    
    // Location
    location: raw?.location || 'Not specified',
    latitude: raw?.latitude || null,
    longitude: raw?.longitude || null,
    
    // Dates - validated
    detectedAt: raw?.detectedAt && !isNaN(new Date(raw.detectedAt).getTime())
      ? new Date(raw.detectedAt)
      : null,
    
    createdAt: raw?.createdAt && !isNaN(new Date(raw.createdAt).getTime())
      ? new Date(raw.createdAt)
      : null,
    
    reviewedAt: raw?.reviewedAt && !isNaN(new Date(raw.reviewedAt).getTime())
      ? new Date(raw.reviewedAt)
      : null,
    
    // Evidence URLs - strictly typed, check ALL possible locations
    evidenceImageUrl: typeof raw?.evidenceImageUrl === 'string' 
      ? raw.evidenceImageUrl 
      : typeof raw?.evidenceFramePath === 'string'
      ? raw.evidenceFramePath
      : typeof raw?.cloudinaryFrameUrl === 'string'
      ? raw.cloudinaryFrameUrl
      : typeof raw?.aiDetectionMetadata?.evidence_image_url === 'string'
      ? raw.aiDetectionMetadata.evidence_image_url
      : typeof raw?.aiDetectionMetadata?.annotated_path === 'string'
      ? raw.aiDetectionMetadata.annotated_path
      : typeof raw?.aiDetectionMetadata?.evidence_frame_path === 'string'
      ? raw.aiDetectionMetadata.evidence_frame_path
      : null,
    
    evidenceVideoUrl: typeof raw?.evidenceVideoUrl === 'string'
      ? raw.evidenceVideoUrl
      : typeof raw?.evidenceVideoClipPath === 'string'
      ? raw.evidenceVideoClipPath
      : typeof raw?.cloudinaryClipUrl === 'string'
      ? raw.cloudinaryClipUrl
      : typeof raw?.aiDetectionMetadata?.evidence_video_clip_path === 'string'
      ? raw.aiDetectionMetadata.evidence_video_clip_path
      : typeof raw?.aiDetectionMetadata?.evidence_clip_url === 'string'
      ? raw.aiDetectionMetadata.evidence_clip_url
      : null,
    
    // AI Analysis - guaranteed structure
    aiAnalysis: raw?.aiDisputeAnalysis || raw?.aiDetectionMetadata || null,
    
    aiDisputeAnalysis: normalizeAiAnalysis(raw?.aiDisputeAnalysis),
    
    // Dispute factors - guaranteed array
    disputeFactors: Array.isArray(raw?.aiDisputeAnalysis?.factors)
      ? raw.aiDisputeAnalysis.factors
      : [],
    
    // Detection data
    violationType: raw?.violationType || 'unknown',
    confidence: Number(raw?.confidence || raw?.aiConfidenceScore) || 0,
    speed: raw?.speed ? Number(raw.speed) : null,
    
    // Reference and tracking
    referenceNumber: raw?.referenceNumber || null,
    challanNumber: raw?.challanNumber || null,
    
    // Review data
    reviewedBy: raw?.reviewedBy || null,
    reviewNotes: raw?.reviewNotes || null,
    
    // Nested objects
    Vehicle: normalizeVehicle(raw?.Vehicle || raw?.vehicle),
    dispute: normalizeDispute(raw?.dispute),
    
    // Frame info
    frameNumber: raw?.frameNumber || null,
    frameTimestamp: raw?.frameTimestamp || null,
    
    // Video reference
    videoId: raw?.videoId || null,
  };
}

/**
 * Normalize AI analysis structure
 */
function normalizeAiAnalysis(analysis) {
  if (!analysis || typeof analysis !== 'object') {
    return null;
  }
  
  return {
    factors: Array.isArray(analysis.factors) ? analysis.factors : [],
    overallScore: Number(analysis.overallScore) || 0,
    recommendation: analysis.recommendation || null,
    confidence: Number(analysis.confidence) || 0,
  };
}

/**
 * Normalize vehicle data
 */
function normalizeVehicle(vehicle) {
  if (!vehicle || typeof vehicle !== 'object') {
    return null;
  }
  
  return {
    id: vehicle.id || null,
    registrationNumber: vehicle.registrationNumber || 'Unknown',
    model: vehicle.model || null,
    color: vehicle.color || null,
    type: vehicle.type || null,
    User: vehicle.User ? {
      id: vehicle.User.id || null,
      name: vehicle.User.name || 'N/A',
      email: vehicle.User.email || null,
      phone: vehicle.User.phone || null,
    } : null,
  };
}

/**
 * Normalize dispute data
 */
export function normalizeDispute(dispute) {
  if (!dispute || typeof dispute !== 'object') {
    return null;
  }
  
  return {
    id: dispute.id || null,
    status: typeof dispute.status === 'string' ? dispute.status : 'unknown',
    reason: dispute.reason || '',
    category: dispute.category || null,
    description: dispute.description || '',
    
    // Evidence - guaranteed array
    evidence: Array.isArray(dispute.evidence) ? dispute.evidence : [],
    
    // AI analysis
    aiDisputeAnalysis: normalizeAiAnalysis(dispute.aiDisputeAnalysis),
    
    // Dispute factors - guaranteed array  
    disputeFactors: Array.isArray(dispute.aiDisputeAnalysis?.factors)
      ? dispute.aiDisputeAnalysis.factors
      : [],
    
    // Resolution
    resolution: dispute.resolution || null,
    resolvedBy: dispute.resolvedBy || null,
    resolvedAt: dispute.resolvedAt && !isNaN(new Date(dispute.resolvedAt).getTime())
      ? new Date(dispute.resolvedAt)
      : null,
    
    // Timestamps
    createdAt: dispute.createdAt && !isNaN(new Date(dispute.createdAt).getTime())
      ? new Date(dispute.createdAt)
      : null,
    
    // Related violation
    violation: dispute.violation ? normalizeViolation(dispute.violation) : null,
    violationId: dispute.violationId || null,
  };
}

/**
 * Create empty violation with all required fields
 */
function createEmptyViolation() {
  return {
    id: '',
    status: 'UNKNOWN',
    fineAmount: 0,
    vehicleNumber: 'Unknown',
    vehicleId: null,
    location: 'Not specified',
    latitude: null,
    longitude: null,
    detectedAt: null,
    createdAt: null,
    reviewedAt: null,
    evidenceImageUrl: null,
    evidenceVideoUrl: null,
    aiAnalysis: null,
    aiDisputeAnalysis: null,
    disputeFactors: [],
    violationType: 'unknown',
    confidence: 0,
    speed: null,
    referenceNumber: null,
    challanNumber: null,
    reviewedBy: null,
    reviewNotes: null,
    Vehicle: null,
    dispute: null,
    frameNumber: null,
    frameTimestamp: null,
    videoId: null,
  };
}

/**
 * Normalize array of violations
 */
export function normalizeViolations(violations) {
  if (!Array.isArray(violations)) {
    return [];
  }
  return violations.map(v => normalizeViolation(v));
}

/**
 * Normalize array of disputes
 */
export function normalizeDisputes(disputes) {
  if (!Array.isArray(disputes)) {
    return [];
  }
  return disputes.map(d => normalizeDispute(d));
}
