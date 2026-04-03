import express from 'express';
import { 
  evidenceUploadMiddleware,
  handleEvidenceUpload, 
  handleBatchEvidenceUpload 
} from '../controllers/evidenceUploadController.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateInternalService } from '../middleware/internalAuth.js';
import { evidenceUploadLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

/**
 * Evidence Upload Routes
 * These endpoints allow AI service to upload evidence files to backend storage
 * Eliminates cross-service filesystem coupling
 * 
 * PRODUCTION SECURITY: Rate limited to prevent abuse (1000/hour, skips internal services)
 */

/**
 * POST /api/v1/evidence/upload
 * Upload single evidence file (frame or clip)
 * 
 * Body (multipart/form-data):
 *   - file: Evidence file
 *   - evidenceId: UUID for violation/evidence folder
 *   - type: (optional) 'frame', 'annotated', 'clip'
 *   - frameNumber: (optional) Frame number
 *   - timestamp: (optional) Frame timestamp
 * 
 * Auth: Internal service API key (X-API-Key header or Bearer token)
 */
router.post('/upload',
  authenticateInternalService, // AI service API key authentication
  evidenceUploadLimiter, // Rate limiting
  evidenceUploadMiddleware.single('file'),
  asyncHandler(handleEvidenceUpload)
);

/**
 * POST /api/v1/evidence/upload-batch
 * Upload multiple evidence files at once
 * 
 * Body (multipart/form-data):
 *   - files[]: Array of evidence files
 *   - evidenceId: UUID for organizing files
 */
router.post('/upload-batch',
  authenticateInternalService, // AI service API key authentication
  evidenceUploadLimiter, // Rate limiting
  evidenceUploadMiddleware.array('files', 10), // Max 10 files per batch
  asyncHandler(handleBatchEvidenceUpload)
);

export default router;
