/**
 * Audit Middleware
 * Tracks evidence access and sensitive operations
 * 
 * Features:
 * - Automatic evidence view/download tracking
 * - Non-blocking audit logging
 * - Request context enrichment
 */

import auditService from '../services/auditService.js';

/**
 * Middleware to track evidence access (views and downloads)
 * Attach this to routes that serve evidence files
 * 
 * Usage:
 *   router.get('/violations/:id/evidence', trackEvidenceAccess('EVIDENCE_VIEWED'), controller)
 *   router.get('/violations/:id/download', trackEvidenceAccess('EVIDENCE_DOWNLOADED'), controller)
 */
export const trackEvidenceAccess = (action = 'EVIDENCE_VIEWED') => {
  return (req, res, next) => {
    try {
      // Extract evidence context from request
      const violationId = req.params.id || req.params.violationId;
      const evidenceType = req.query.type || 'image'; // image, video, frame
      const evidencePath = req.path;

      // Store original res.json and res.send to intercept successful responses
      const originalJson = res.json.bind(res);
      const originalSend = res.send.bind(res);
      const originalEnd = res.end.bind(res);

      // Track when response completes successfully
      const logAudit = () => {
        // Only log on successful responses (2xx)
        if (res.statusCode >= 200 && res.statusCode < 300) {
          // Fire async audit log (non-blocking)
          auditService.logEvidenceAccess({
            action,
            userId: req.userId || req.user?.id,
            userRole: req.userRole || req.user?.role,
            userName: req.user?.firstName && req.user?.lastName 
              ? `${req.user.firstName} ${req.user.lastName}`
              : req.user?.email || 'Unknown',
            violationId,
            evidenceType,
            evidenceUrl: evidencePath,
            req,
          }).catch(err => {
            // Log audit failure but never throw
            console.error('[AuditMiddleware] Evidence access logging failed:', err.message);
          });
        }
      };

      // Override res.json
      res.json = function(data) {
        logAudit();
        return originalJson(data);
      };

      // Override res.send
      res.send = function(data) {
        logAudit();
        return originalSend(data);
      };

      // Override res.end (for file streams)
      res.end = function(...args) {
        logAudit();
        return originalEnd(...args);
      };

      next();
    } catch (error) {
      // Never block the main request
      console.error('[AuditMiddleware] Error in trackEvidenceAccess:', error.message);
      next();
    }
  };
};

/**
 * Middleware to track challan issuance
 * Attach this to violation review routes where challans are created
 * 
 * This extracts challan data from response and logs it
 */
export const trackChallanIssuance = () => {
  return (req, res, next) => {
    try {
      // Store original res.json to intercept response
      const originalJson = res.json.bind(res);

      res.json = function(data) {
        try {
          // Check if response contains challan data
          if (data && data.success && data.data) {
            const { violation, challan } = data.data;

            // If challan was issued (exists in response)
            if (challan && challan.id) {
              // Fire async audit log
              auditService.logChallanIssued({
                userId: req.userId || req.user?.id,
                userRole: req.userRole || req.user?.role,
                userName: req.user?.firstName && req.user?.lastName 
                  ? `${req.user.firstName} ${req.user.lastName}`
                  : req.user?.email || 'Unknown',
                violationId: violation?.id || req.params.id,
                challanId: challan.id,
                challanNumber: challan.challanNumber,
                fineAmount: challan.fineAmount,
                vehicleNumber: violation?.vehicleNumber || challan.vehicleNumber,
                req,
              }).catch(err => {
                console.error('[AuditMiddleware] Challan logging failed:', err.message);
              });
            }
          }
        } catch (auditError) {
          // Never block the response
          console.error('[AuditMiddleware] Error tracking challan:', auditError.message);
        }

        return originalJson(data);
      };

      next();
    } catch (error) {
      console.error('[AuditMiddleware] Error in trackChallanIssuance:', error.message);
      next();
    }
  };
};

/**
 * Middleware to track violation reviews
 * Attach this to violation review routes
 */
export const trackViolationReview = () => {
  return (req, res, next) => {
    try {
      const originalJson = res.json.bind(res);

      res.json = function(data) {
        try {
          // Log successful reviews
          if (data && data.success && res.statusCode >= 200 && res.statusCode < 300) {
            const reviewData = req.body || {};
            
            auditService.logViolationReview({
              userId: req.userId || req.user?.id,
              userRole: req.userRole || req.user?.role,
              userName: req.user?.firstName && req.user?.lastName 
                ? `${req.user.firstName} ${req.user.lastName}`
                : req.user?.email || 'Unknown',
              violationId: req.params.id,
              decision: reviewData.status || reviewData.decision,
              reason: reviewData.reviewNotes || reviewData.reason,
              req,
            }).catch(err => {
              console.error('[AuditMiddleware] Violation review logging failed:', err.message);
            });
          }
        } catch (auditError) {
          console.error('[AuditMiddleware] Error tracking review:', auditError.message);
        }

        return originalJson(data);
      };

      next();
    } catch (error) {
      console.error('[AuditMiddleware] Error in trackViolationReview:', error.message);
      next();
    }
  };
};

/**
 * Middleware to track dispute resolutions
 * Attach this to dispute review routes
 */
export const trackDisputeResolution = () => {
  return (req, res, next) => {
    try {
      const originalJson = res.json.bind(res);

      res.json = function(data) {
        try {
          if (data && data.success && res.statusCode >= 200 && res.statusCode < 300) {
            const reviewData = req.body || {};
            
            auditService.logDisputeResolution({
              userId: req.userId || req.user?.id,
              userRole: req.userRole || req.user?.role,
              userName: req.user?.firstName && req.user?.lastName 
                ? `${req.user.firstName} ${req.user.lastName}`
                : req.user?.email || 'Unknown',
              disputeId: req.params.id,
              violationId: data.data?.dispute?.violationId || data.data?.violationId,
              decision: reviewData.status || reviewData.decision,
              reason: reviewData.reviewNotes || reviewData.reason,
              req,
            }).catch(err => {
              console.error('[AuditMiddleware] Dispute resolution logging failed:', err.message);
            });
          }
        } catch (auditError) {
          console.error('[AuditMiddleware] Error tracking dispute:', auditError.message);
        }

        return originalJson(data);
      };

      next();
    } catch (error) {
      console.error('[AuditMiddleware] Error in trackDisputeResolution:', error.message);
      next();
    }
  };
};

/**
 * Middleware to track authentication attempts
 * Attach to login routes
 */
export const trackAuthentication = () => {
  return (req, res, next) => {
    try {
      const originalJson = res.json.bind(res);
      const loginEmail = req.body?.email;

      res.json = function(data) {
        try {
          const success = data && data.success && res.statusCode === 200;
          const user = data?.data?.user;

          auditService.logAuthentication({
            userId: user?.id,
            userRole: user?.role,
            userName: user?.firstName && user?.lastName 
              ? `${user.firstName} ${user.lastName}`
              : user?.email || 'Unknown',
            email: loginEmail,
            success,
            failureReason: success ? null : (data?.message || 'Authentication failed'),
            req,
          }).catch(err => {
            console.error('[AuditMiddleware] Authentication logging failed:', err.message);
          });
        } catch (auditError) {
          console.error('[AuditMiddleware] Error tracking auth:', auditError.message);
        }

        return originalJson(data);
      };

      next();
    } catch (error) {
      console.error('[AuditMiddleware] Error in trackAuthentication:', error.message);
      next();
    }
  };
};

/**
 * Helper function to manually log audit events from controllers
 * Use this when middleware interception isn't suitable
 * 
 * @param {string} action - Action type
 * @param {object} details - Event details
 * @param {object} req - Express request object
 */
export const logAuditEvent = async (action, details, req) => {
  try {
    await auditService.log({
      action,
      userId: req.userId || req.user?.id || 'system',
      userRole: req.userRole || req.user?.role || 'unknown',
      userName: req.user?.firstName && req.user?.lastName 
        ? `${req.user.firstName} ${req.user.lastName}`
        : req.user?.email || 'System',
      metadata: {
        ip: req?.ip,
        userAgent: req?.headers?.['user-agent'],
        requestId: req?.id,
      },
      ...details,
    });
  } catch (error) {
    console.error('[AuditMiddleware] Manual audit log failed:', error.message);
  }
};

export default {
  trackEvidenceAccess,
  trackChallanIssuance,
  trackViolationReview,
  trackDisputeResolution,
  trackAuthentication,
  logAuditEvent,
};
