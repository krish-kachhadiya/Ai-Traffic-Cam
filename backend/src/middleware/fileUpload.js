import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import { fileURLToPath } from 'url';
import config from '../config/index.js';
import { AppError } from './errorHandler.js';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure upload directories exist
const uploadDirs = ['videos', 'frames', 'evidence', 'documents', 'profiles'];
uploadDirs.forEach(dir => {
  const dirPath = path.join(__dirname, '../../uploads', dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
});

/**
 * Create storage configuration for different upload types
 */
const createStorage = (subDirectory) => {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = path.join(__dirname, '../../uploads', subDirectory);
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const uniqueId = uuidv4();
      const timestamp = Date.now();
      const ext = path.extname(file.originalname).toLowerCase();
      // Sanitize filename
      const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
      const filename = `${timestamp}-${uniqueId}${ext}`;
      cb(null, filename);
    }
  });
};

/**
 * File filter for video uploads
 */
const videoFileFilter = (req, file, cb) => {
  const allowedTypes = ['video/mp4', 'video/avi', 'video/mov', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska', 'video/mkv', 'video/webm'];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    logger.warn(`Invalid video file type: ${file.mimetype}`);
    cb(new AppError(
      `Invalid file type. Allowed video formats: MP4, AVI, MOV, MKV, WebM`,
      400,
      'INVALID_FILE_TYPE'
    ), false);
  }
};

/**
 * File filter for image uploads
 */
const imageFileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp', 'image/heic', 'image/heif'];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError(`Invalid file type: ${file.mimetype}. Only JPEG, PNG, WEBP, and HEIC are allowed`, 400, 'INVALID_FILE_TYPE'), false);
  }
};

/**
 * Document file filter
 */
const documentFileFilter = (req, file, cb) => {
  const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError('Invalid file type. Only PDF and Images allowed', 400, 'INVALID_FILE_TYPE'), false);
  }
};

// =================================================================
// EXPORTS - All exports must be "export const"
// =================================================================

/**
 * Video upload middleware
 */
export const uploadVideo = multer({
  storage: createStorage('videos'),
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB
  fileFilter: videoFileFilter
}).single('video');

/**
 * Multiple video upload
 */
export const uploadMultipleVideos = multer({
  storage: createStorage('videos'),
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: videoFileFilter
}).array('videos', 5);

/**
 * Profile image upload middleware
 */
export const uploadProfileImage = multer({
  storage: createStorage('profiles'),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: imageFileFilter
}).single('profileImage');

/**
 * Evidence upload middleware
 */
export const uploadEvidence = multer({
  storage: createStorage('evidence'),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: imageFileFilter
}).array('evidence', 10);

/**
 * Document upload middleware
 */
export const uploadDocument = multer({
  storage: createStorage('documents'),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: documentFileFilter
}).single('document');

/**
 * Multiple document upload middleware (Restored)
 */
export const uploadMultipleDocuments = multer({
  storage: createStorage('documents'),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: documentFileFilter
}).array('documents', 5);

/**
 * Wrapper to handle multer errors gracefully
 * This handles the error handling for router imports
 */
export const handleMulterError = (uploadMiddleware) => {
  return (req, res, next) => {
    uploadMiddleware(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        let message = 'File upload error';
        if (err.code === 'LIMIT_FILE_SIZE') message = `File too large.`;
        return next(new AppError(message, 400, 'UPLOAD_ERROR'));
      } else if (err) {
        return next(err);
      }
      next();
    });
  };
};

/**
 * Delete uploaded file utility (Robust Version)
 */
export const deleteFile = async (filePath) => {
  try {
    if (!filePath) return false;
    
    // Resolve absolute path
    const fullPath = path.isAbsolute(filePath)
      ? filePath
      : path.join(__dirname, '../../', filePath);

    // Check if exists before trying to delete
    try {
      await fs.promises.access(fullPath);
    } catch {
      return true; // File already gone
    }

    await fs.promises.unlink(fullPath);
    logger.info(`[Cleanup] Deleted local file: ${fullPath}`);
    return true;
  } catch (error) {
    logger.error(`[Cleanup] Error deleting file: ${filePath}`, error);
    return false;
  }
};

// Default export for convenience
export default {
  uploadVideo,
  uploadMultipleVideos,
  uploadProfileImage,
  uploadEvidence,
  uploadDocument,
  uploadMultipleDocuments,
  handleMulterError,
  deleteFile
};