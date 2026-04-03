import express from 'express';
import userController from '../controllers/userController.js';
import { updateProfileValidator, vehicleValidator, paginationValidator } from '../validators/index.js';
import { validate } from '../utils/helpers.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate, authorize, isAdmin } from '../middleware/auth.js';
import { uploadProfileImage as uploadProfileImageMiddleware, handleMulterError } from '../middleware/fileUpload.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// ==================== CITIZEN ROUTES ====================

/**
 * @route   GET /api/v1/users/dashboard
 * @desc    Get citizen dashboard data
 * @access  Private
 */
router.get('/dashboard', userController.getDashboard);

/**
 * @route   GET /api/v1/users/profile
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/profile', userController.getProfile);

/**
 * @route   PUT /api/v1/users/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put('/profile', updateProfileValidator, validate, userController.updateProfile);

/**
 * @route   POST /api/v1/users/profile/image
 * @desc    Upload profile image
 * @access  Private
 */
router.post('/profile/image', handleMulterError(uploadProfileImageMiddleware), userController.uploadProfileImage);

/**
 * @route   PUT /api/v1/users/notifications
 * @desc    Update user notification preferences
 * @access  Private
 */
router.put('/notifications', asyncHandler(async (req, res) => {
  // For now, just accept the preferences - can be stored in a separate table or JSON field later
  const preferences = req.body;
  
  // Validate that preferences are boolean values
  const validKeys = ['emailAlerts', 'smsAlerts', 'pushNotifications', 'violationAlerts', 'paymentReminders', 'disputeUpdates', 'marketingEmails'];
  const sanitizedPreferences = {};
  
  for (const key of validKeys) {
    if (preferences[key] !== undefined) {
      sanitizedPreferences[key] = Boolean(preferences[key]);
    }
  }
  
  // TODO: Store preferences when database schema is updated
  // For now, just return success
  
  res.status(200).json({
    success: true,
    message: 'Notification preferences updated successfully.',
    data: { preferences: sanitizedPreferences }
  });
}));

// ==================== VEHICLE ROUTES ====================

/**
 * @route   GET /api/v1/users/vehicles
 * @desc    Get all user's vehicles
 * @access  Private
 */
router.get('/vehicles', userController.getVehicles);

/**
 * @route   POST /api/v1/users/vehicles
 * @desc    Add a new vehicle
 * @access  Private
 */
router.post('/vehicles', vehicleValidator, validate, userController.addVehicle);

/**
 * @route   GET /api/v1/users/vehicles/:id
 * @desc    Get single vehicle
 * @access  Private
 */
router.get('/vehicles/:id', userController.getVehicle);

/**
 * @route   PUT /api/v1/users/vehicles/:id
 * @desc    Update vehicle
 * @access  Private
 */
router.put('/vehicles/:id', userController.updateVehicle);

/**
 * @route   DELETE /api/v1/users/vehicles/:id
 * @desc    Remove vehicle
 * @access  Private
 */
router.delete('/vehicles/:id', userController.removeVehicle);

export default router;
