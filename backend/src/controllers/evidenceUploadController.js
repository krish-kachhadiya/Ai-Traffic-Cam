import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { AppError } from '../middleware/errorHandler.js';
import logger from '../utils/logger.js';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Evidence File Upload Configuration
 * API Endpoint for AI service to upload evidence files
 * This eliminates cross-service filesystem coupling
 */

// Configure storage for evidence files
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Extract UUID from request body or generate new one
    const evidenceId = req.body.evidenceId || crypto.randomUUID();
    const evidenceDir = path.join(process.cwd(), 'uploads', 'evidence', evidenceId);
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(evidenceDir)) {
      fs.mkdirSync(evidenceDir, { recursive: true });
    }
    
    cb(null, evidenceDir);
  },
  filename: function (req, file, cb) {
    // Use original filename from AI service
    const filename = req.body.filename || file.originalname;
    cb(null, filename);
  }
});

// File filter - accept images and videos
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'video/mp4',
    'video/webm',
    'video/quicktime'
  ];
  
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError(
      `Invalid file type: ${file.mimetype}. Only images and videos allowed.`,
      400,
      'INVALID_FILE_TYPE'
    ), false);
  }
};

// Configure multer
export const evidenceUploadMiddleware = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB limit for evidence files
  }
});

/**
 * Handle evidence file upload from AI service
 * POST /api/v1/evidence/upload
 * Body: multipart/form-data with fields:
 *   - file: The evidence file (image or video)
 *   - evidenceId: UUID for organizing files
 *   - filename: Original filename
 *   - type: 'frame' or 'clip'
 */
export const handleEvidenceUpload = async (req, res) => {
  try {
    if (!req.file) {
      throw new AppError('No file uploaded', 400, 'NO_FILE');
    }
    
    const { evidenceId, type } = req.body;
    
    if (!evidenceId) {
      throw new AppError('evidenceId is required', 400, 'MISSING_EVIDENCE_ID');
    }
    
    // Generate relative path for database storage
    const relativePath = `evidence/${evidenceId}/${req.file.filename}`;
    
    // Generate accessible URL
    const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${relativePath}`;
    
    logger.info(`[Evidence Upload] File uploaded: ${relativePath} (${req.file.size} bytes)`);
    
    res.status(200).json({
      success: true,
      message: 'Evidence file uploaded successfully',
      data: {
        relativePath: relativePath,
        url: fileUrl,
        filename: req.file.filename,
        size: req.file.size,
        type: type || 'unknown'
      }
    });
    
  } catch (error) {
    logger.error(`[Evidence Upload] Error: ${error.message}`);
    throw error;
  }
};

/**
 * Batch upload multiple evidence files
 * POST /api/v1/evidence/upload-batch
 */
export const handleBatchEvidenceUpload = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      throw new AppError('No files uploaded', 400, 'NO_FILES');
    }
    
    const { evidenceId } = req.body;
    
    if (!evidenceId) {
      throw new AppError('evidenceId is required', 400, 'MISSING_EVIDENCE_ID');
    }
    
    const uploadedFiles = req.files.map(file => ({
      relativePath: `evidence/${evidenceId}/${file.filename}`,
      url: `${req.protocol}://${req.get('host')}/uploads/evidence/${evidenceId}/${file.filename}`,
      filename: file.filename,
      size: file.size
    }));
    
    logger.info(`[Evidence Batch Upload] ${uploadedFiles.length} files uploaded for evidence ${evidenceId}`);
    
    res.status(200).json({
      success: true,
      message: `${uploadedFiles.length} evidence files uploaded successfully`,
      data: {
        files: uploadedFiles,
        count: uploadedFiles.length
      }
    });
    
  } catch (error) {
    logger.error(`[Evidence Batch Upload] Error: ${error.message}`);
    throw error;
  }
};
