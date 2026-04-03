import { body, param, query } from 'express-validator';

// Common validation rules
const emailValidation = body('email')
  .isEmail()
  .withMessage('Please provide a valid email address')
  .normalizeEmail()
  .toLowerCase();

const passwordValidation = body('password')
  .isLength({ min: 8, max: 128 })
  .withMessage('Password must be between 8 and 128 characters')
  .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
  .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character');

const phoneValidation = body('phone')
  .optional()
  .matches(/^[+]?[0-9\s-]{10,20}$/)
  .withMessage('Please provide a valid phone number');

const uuidValidation = (field) => param(field)
  .isUUID()
  .withMessage(`Invalid ${field} format`);

// ==================== AUTH VALIDATORS ====================

export const registerValidator = [
  body('firstName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('First name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage('First name can only contain letters, spaces, hyphens, and apostrophes'),
  
  body('lastName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Last name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage('Last name can only contain letters, spaces, hyphens, and apostrophes'),
  
  emailValidation,
  passwordValidation,
  phoneValidation,

  body('address')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Address cannot exceed 500 characters'),

  body('city')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('City cannot exceed 100 characters'),

  body('state')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('State cannot exceed 100 characters'),

  body('pincode')
    .optional()
    .matches(/^[0-9]{6}$/)
    .withMessage('Please provide a valid 6-digit pincode'),

  body('licenseNumber')
    .optional()
    .matches(/^[A-Z0-9-]{10,20}$/i)
    .withMessage('Please provide a valid driving license number')
];

export const loginValidator = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .toLowerCase(),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

export const refreshTokenValidator = [
  body('refreshToken')
    .notEmpty()
    .withMessage('Refresh token is required')
];

export const changePasswordValidator = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  
  passwordValidation
    .withMessage('New password requirements not met'),
  
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match')
];

// ==================== OTP VALIDATORS ====================

export const signupValidator = [
  body('firstName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('First name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage('First name can only contain letters, spaces, hyphens, and apostrophes'),
  
  body('lastName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Last name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage('Last name can only contain letters, spaces, hyphens, and apostrophes'),
  
  emailValidation,
  passwordValidation,
  
  body('gender')
    .isIn(['male', 'female', 'other'])
    .withMessage('Gender must be male, female, or other'),
  
  phoneValidation
];

export const verifyOTPValidator = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .toLowerCase(),
  
  body('otp')
    .isLength({ min: 6, max: 6 })
    .withMessage('OTP must be exactly 6 digits')
    .matches(/^[0-9]{6}$/)
    .withMessage('OTP must contain only numbers')
];

export const resendOTPValidator = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .toLowerCase()
];

export const otpStatusValidator = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .toLowerCase()
];

// ==================== USER VALIDATORS ====================

export const updateProfileValidator = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('First name must be between 2 and 100 characters'),
  
  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Last name must be between 2 and 100 characters'),
  
  phoneValidation,
  
  body('address')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Address cannot exceed 500 characters'),

  body('city')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('City cannot exceed 100 characters'),

  body('state')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('State cannot exceed 100 characters'),

  body('pincode')
    .optional()
    .matches(/^[0-9]{6}$/)
    .withMessage('Please provide a valid 6-digit pincode'),

  body('licenseNumber')
    .optional()
    .matches(/^[A-Z0-9-]{10,20}$/i)
    .withMessage('Please provide a valid driving license number')
];

// ==================== VEHICLE VALIDATORS ====================

export const vehicleValidator = [
  body('registrationNumber')
    .trim()
    .toUpperCase()
    .matches(/^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/)
    .withMessage('Please provide a valid vehicle registration number (e.g., MH12AB1234)'),
  
  body('vehicleType')
    .isIn(['car', 'motorcycle', 'truck', 'bus', 'auto', 'other'])
    .withMessage('Invalid vehicle type'),
  
  body('make')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Make cannot exceed 100 characters'),
  
  body('model')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Model cannot exceed 100 characters'),
  
  body('year')
    .optional()
    .isInt({ min: 1900, max: new Date().getFullYear() + 1 })
    .withMessage('Please provide a valid year'),
  
  body('color')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Color cannot exceed 50 characters'),
  
  body('insuranceExpiry')
    .optional()
    .isISO8601()
    .withMessage('Please provide a valid insurance expiry date'),
  
  body('pucExpiry')
    .optional()
    .isISO8601()
    .withMessage('Please provide a valid PUC expiry date')
];

// ==================== VIOLATION VALIDATORS ====================

export const violationReviewValidator = [
  uuidValidation('id'),
  
  body('status')
    .isIn(['approved', 'rejected'])
    .withMessage('Status must be either approved or rejected'),
  
  body('reviewNotes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Review notes cannot exceed 1000 characters'),
  
  body('overrideReason')
    .if(body('isManualOverride').equals('true'))
    .notEmpty()
    .withMessage('Override reason is required when manually overriding'),
  
  body('isManualOverride')
    .optional()
    .isBoolean()
    .withMessage('isManualOverride must be a boolean')
];

// ==================== DISPUTE VALIDATORS ====================

export const disputeValidator = [
  body('violationId')
    .isUUID()
    .withMessage('Invalid violation ID'),
  
  body('disputeReason')
    .isIn([
      'wrong_vehicle',
      'vehicle_not_mine',
      'emergency_situation',
      'signal_malfunction',
      'ai_error',
      'incorrect_location',
      'incorrect_time',
      'other'
    ])
    .withMessage('Invalid dispute reason'),
  
  body('detailedExplanation')
    .trim()
    .isLength({ min: 20, max: 2000 })
    .withMessage('Detailed explanation must be between 20 and 2000 characters')
];

export const disputeReviewValidator = [
  uuidValidation('id'),
  
  body('status')
    .isIn(['approved', 'rejected', 'escalated'])
    .withMessage('Invalid status'),
  
  body('resolutionType')
    .optional()
    .isIn(['fine_waived', 'fine_reduced', 'fine_upheld', 'referred_to_court'])
    .withMessage('Invalid resolution type'),
  
  body('revisedFineAmount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Revised fine amount must be a positive number'),
  
  body('reviewNotes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Review notes cannot exceed 1000 characters')
];

// ==================== PAYMENT VALIDATORS ====================

export const paymentInitValidator = [
  body('violationId')
    .isUUID()
    .withMessage('Invalid violation ID'),
  
  body('paymentMethod')
    .isIn(['upi', 'card', 'netbanking', 'wallet'])
    .withMessage('Invalid payment method')
];

// ==================== VIDEO UPLOAD VALIDATORS ====================

export const videoUploadValidator = [
  body('location')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('Location cannot exceed 255 characters'),
  
  body('cameraId')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Camera ID cannot exceed 100 characters'),
  
  body('latitude')
    .optional()
    .isFloat({ min: -90, max: 90 })
    .withMessage('Invalid latitude'),
  
  body('longitude')
    .optional()
    .isFloat({ min: -180, max: 180 })
    .withMessage('Invalid longitude')
];

// ==================== QUERY VALIDATORS ====================

export const paginationValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  query('sortBy')
    .optional()
    .isString()
    .withMessage('sortBy must be a string'),
  
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc', 'ASC', 'DESC'])
    .withMessage('sortOrder must be asc or desc')
];

export const dateRangeValidator = [
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Invalid start date format'),
  
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('Invalid end date format')
    .custom((value, { req }) => {
      if (req.query.startDate && new Date(value) < new Date(req.query.startDate)) {
        throw new Error('End date must be after start date');
      }
      return true;
    })
];

export default {
  registerValidator,
  loginValidator,
  refreshTokenValidator,
  changePasswordValidator,
  signupValidator,
  verifyOTPValidator,
  resendOTPValidator,
  otpStatusValidator,
  updateProfileValidator,
  vehicleValidator,
  violationReviewValidator,
  disputeValidator,
  disputeReviewValidator,
  paymentInitValidator,
  videoUploadValidator,
  paginationValidator,
  dateRangeValidator
};
