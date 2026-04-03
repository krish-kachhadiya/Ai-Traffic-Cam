/**
 * Audit Service
 * Tracks evidence access, challan issuance, and sensitive operations
 * 
 * Features:
 * - Dedicated audit log file (append-only)
 * - Fail-safe logging (never blocks main operations)
 * - Structured log entries with full context
 * - Async logging with queuing
 */

import winston from 'winston';
import path from 'path';
import { fileURLToPath } from 'url';
import { AsyncLocalStorage } from 'async_hooks';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const logDir = path.resolve(__dirname, '../../logs');

// AsyncLocalStorage for request context (optional enhancement)
const requestContext = new AsyncLocalStorage();

// Audit log format - structured JSON for easy parsing
const auditFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Create dedicated audit logger
const auditLogger = winston.createLogger({
  level: 'info',
  format: auditFormat,
  transports: [
    // Dedicated audit log file - append-only
    new winston.transports.File({
      filename: path.join(logDir, 'audit.log'),
      maxsize: 52428800, // 50MB per file
      maxFiles: 10, // Keep 10 files (500MB total)
      tailable: true, // Write to current file
    }),
    // Also write to separate file by action type for easier filtering
    new winston.transports.File({
      filename: path.join(logDir, 'audit-evidence-access.log'),
      maxsize: 10485760, // 10MB
      maxFiles: 5,
      level: 'info',
      format: winston.format.combine(
        auditFormat,
        winston.format((info) => {
          // Only log evidence access events
          return info.action?.startsWith('EVIDENCE_') ? info : false;
        })()
      ),
    }),
  ],
  // Never exit on error - audit logging must be fail-safe
  exitOnError: false,
});

class AuditService {
  /**
   * Core audit logging method - all other methods use this
   * 
   * @param {object} entry - Audit entry
   * @param {string} entry.action - Action type (EVIDENCE_VIEWED, CHALLAN_ISSUED, etc.)
   * @param {string} entry.userId - User ID performing action
   * @param {string} entry.userRole - User role (citizen, police, admin)
   * @param {string} entry.userName - User name (for human readability)
   * @param {string} entry.entityType - Type of entity (violation, challan, config, etc.)
   * @param {string} entry.entityId - ID of entity
   * @param {object} entry.metadata - Additional context (IP, user agent, etc.)
   * @param {object} entry.details - Action-specific details
   */
  async log(entry) {
    try {
      // Build structured audit entry
      const auditEntry = {
        timestamp: new Date().toISOString(),
        action: entry.action,
        userId: entry.userId || 'system',
        userRole: entry.userRole || 'unknown',
        userName: entry.userName || 'Unknown User',
        entityType: entry.entityType,
        entityId: entry.entityId,
        
        // Request metadata
        ipAddress: entry.metadata?.ip || entry.metadata?.ipAddress,
        userAgent: entry.metadata?.userAgent,
        requestId: entry.metadata?.requestId,
        
        // Action-specific details
        details: entry.details || {},
        
        // Success/failure tracking
        success: entry.success !== false, // Default to true
        errorMessage: entry.errorMessage,
        
        // Performance tracking
        durationMs: entry.durationMs,
      };

      // Write to audit log asynchronously (fire and forget)
      setImmediate(() => {
        auditLogger.info(auditEntry);
      });

      // Return immediately - never block main operation
      return true;
    } catch (error) {
      // Log audit failure to main logger, but never throw
      console.error('[AuditService] Failed to log audit entry:', error.message);
      return false;
    }
  }

  /**
   * Log evidence access (view/download)
   * 
   * @param {object} params
   * @param {string} params.action - EVIDENCE_VIEWED or EVIDENCE_DOWNLOADED
   * @param {string} params.userId - User ID
   * @param {string} params.userRole - User role
   * @param {string} params.userName - User name
   * @param {string} params.violationId - Violation ID
   * @param {string} params.evidenceType - image, video, frame
   * @param {string} params.evidenceUrl - Evidence URL/path
   * @param {object} params.req - Express request object
   */
  async logEvidenceAccess({
    action,
    userId,
    userRole,
    userName,
    violationId,
    evidenceType,
    evidenceUrl,
    req,
  }) {
    return this.log({
      action,
      userId,
      userRole,
      userName,
      entityType: 'violation',
      entityId: violationId,
      metadata: {
        ip: req?.ip || req?.headers?.['x-forwarded-for'] || req?.connection?.remoteAddress,
        userAgent: req?.headers?.['user-agent'],
        requestId: req?.id,
      },
      details: {
        evidenceType,
        evidenceUrl,
        method: req?.method,
        path: req?.path,
      },
    });
  }

  /**
   * Log challan issuance
   * 
   * @param {object} params
   * @param {string} params.userId - Police/Admin user ID
   * @param {string} params.userRole - User role
   * @param {string} params.userName - User name
   * @param {string} params.violationId - Violation ID
   * @param {string} params.challanId - Challan ID
   * @param {string} params.challanNumber - Challan number
   * @param {number} params.fineAmount - Fine amount
   * @param {string} params.vehicleNumber - Vehicle registration number
   * @param {object} params.req - Express request object
   */
  async logChallanIssued({
    userId,
    userRole,
    userName,
    violationId,
    challanId,
    challanNumber,
    fineAmount,
    vehicleNumber,
    req,
  }) {
    return this.log({
      action: 'CHALLAN_ISSUED',
      userId,
      userRole,
      userName,
      entityType: 'challan',
      entityId: challanId,
      metadata: {
        ip: req?.ip,
        userAgent: req?.headers?.['user-agent'],
        requestId: req?.id,
      },
      details: {
        violationId,
        challanNumber,
        fineAmount,
        vehicleNumber,
      },
    });
  }

  /**
   * Log admin configuration changes
   * 
   * @param {object} params
   * @param {string} params.userId - Admin user ID
   * @param {string} params.userName - Admin name
   * @param {string} params.configKey - Configuration key
   * @param {any} params.previousValue - Old value
   * @param {any} params.newValue - New value
   * @param {string} params.category - Config category (ai, storage, etc.)
   * @param {object} params.req - Express request object
   */
  async logConfigChange({
    userId,
    userName,
    configKey,
    previousValue,
    newValue,
    category,
    req,
  }) {
    return this.log({
      action: 'CONFIG_UPDATED',
      userId,
      userRole: 'admin',
      userName,
      entityType: 'system_config',
      entityId: configKey,
      metadata: {
        ip: req?.ip,
        userAgent: req?.headers?.['user-agent'],
        requestId: req?.id,
      },
      details: {
        configKey,
        category,
        previousValue,
        newValue,
        changed: previousValue !== newValue,
      },
    });
  }

  /**
   * Log bulk config changes
   * 
   * @param {object} params
   * @param {string} params.userId - Admin user ID
   * @param {string} params.userName - Admin name
   * @param {array} params.changes - Array of {key, oldValue, newValue}
   * @param {object} params.req - Express request object
   */
  async logBulkConfigChange({
    userId,
    userName,
    changes,
    req,
  }) {
    return this.log({
      action: 'CONFIG_BULK_UPDATED',
      userId,
      userRole: 'admin',
      userName,
      entityType: 'system_config',
      entityId: 'bulk',
      metadata: {
        ip: req?.ip,
        userAgent: req?.headers?.['user-agent'],
        requestId: req?.id,
      },
      details: {
        changeCount: changes.length,
        changes: changes.map(c => ({
          key: c.key,
          changed: c.oldValue !== c.newValue,
        })),
      },
    });
  }

  /**
   * Log violation review (approve/reject)
   * 
   * @param {object} params
   * @param {string} params.userId - Police/Admin user ID
   * @param {string} params.userRole - User role
   * @param {string} params.userName - User name
   * @param {string} params.violationId - Violation ID
   * @param {string} params.decision - approved or rejected
   * @param {string} params.reason - Review reason/notes
   * @param {object} params.req - Express request object
   */
  async logViolationReview({
    userId,
    userRole,
    userName,
    violationId,
    decision,
    reason,
    req,
  }) {
    return this.log({
      action: 'VIOLATION_REVIEWED',
      userId,
      userRole,
      userName,
      entityType: 'violation',
      entityId: violationId,
      metadata: {
        ip: req?.ip,
        userAgent: req?.headers?.['user-agent'],
        requestId: req?.id,
      },
      details: {
        decision,
        reason,
      },
    });
  }

  /**
   * Log dispute resolution
   * 
   * @param {object} params
   * @param {string} params.userId - Police/Admin user ID
   * @param {string} params.userRole - User role
   * @param {string} params.userName - User name
   * @param {string} params.disputeId - Dispute ID
   * @param {string} params.violationId - Associated violation ID
   * @param {string} params.decision - accepted or rejected
   * @param {string} params.reason - Resolution reason
   * @param {object} params.req - Express request object
   */
  async logDisputeResolution({
    userId,
    userRole,
    userName,
    disputeId,
    violationId,
    decision,
    reason,
    req,
  }) {
    return this.log({
      action: 'DISPUTE_RESOLVED',
      userId,
      userRole,
      userName,
      entityType: 'dispute',
      entityId: disputeId,
      metadata: {
        ip: req?.ip,
        userAgent: req?.headers?.['user-agent'],
        requestId: req?.id,
      },
      details: {
        violationId,
        decision,
        reason,
      },
    });
  }

  /**
   * Log evidence cleanup
   * 
   * @param {object} params
   * @param {number} params.deletedCount - Number of violations processed
   * @param {number} params.filesDeleted - Number of files deleted
   * @param {boolean} params.dryRun - Whether this was a dry run
   * @param {object} params.stats - Cleanup statistics
   */
  async logEvidenceCleanup({
    deletedCount,
    filesDeleted,
    dryRun,
    stats,
  }) {
    return this.log({
      action: 'EVIDENCE_CLEANUP',
      userId: 'system',
      userRole: 'system',
      userName: 'Evidence Cleanup Service',
      entityType: 'violation',
      entityId: 'bulk',
      details: {
        deletedCount,
        filesDeleted,
        dryRun,
        stats,
      },
    });
  }

  /**
   * Log user authentication
   * 
   * @param {object} params
   * @param {string} params.userId - User ID
   * @param {string} params.userRole - User role
   * @param {string} params.userName - User name
   * @param {string} params.email - User email
   * @param {boolean} params.success - Whether login succeeded
   * @param {string} params.failureReason - Reason for failure (if any)
   * @param {object} params.req - Express request object
   */
  async logAuthentication({
    userId,
    userRole,
    userName,
    email,
    success,
    failureReason,
    req,
  }) {
    return this.log({
      action: success ? 'LOGIN_SUCCESS' : 'LOGIN_FAILED',
      userId: userId || 'unknown',
      userRole: userRole || 'unknown',
      userName: userName || 'Unknown User',
      entityType: 'user',
      entityId: userId,
      success,
      metadata: {
        ip: req?.ip,
        userAgent: req?.headers?.['user-agent'],
        requestId: req?.id,
      },
      details: {
        email,
        failureReason,
      },
    });
  }

  /**
   * Get audit logger instance (for advanced usage)
   */
  getLogger() {
    return auditLogger;
  }
}

// Export singleton instance
export default new AuditService();
