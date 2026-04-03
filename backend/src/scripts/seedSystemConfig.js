import SystemConfig from '../models/SystemConfig.js';
import sequelize from '../config/database.js';
import logger from '../utils/logger.js';

const defaultConfigs = [
  // General Settings
  {
    key: 'systemName',
    value: 'AI TrafficCam',
    category: 'general',
    description: 'System display name',
    isEditable: true
  },
  {
    key: 'systemDescription',
    value: 'Intelligent Traffic Violation Detection & e-Challan Platform',
    category: 'general',
    description: 'System description',
    isEditable: true
  },
  {
    key: 'defaultTimezone',
    value: 'Asia/Kolkata',
    category: 'general',
    description: 'Default timezone for timestamps',
    isEditable: true
  },
  {
    key: 'defaultCurrency',
    value: 'INR',
    category: 'general',
    description: 'Default currency for fines',
    isEditable: true
  },
  {
    key: 'maintenanceMode',
    value: 'false',
    category: 'general',
    description: 'Enable maintenance mode',
    isEditable: true
  },
  
  // AI Settings
  {
    key: 'aiEnabled',
    value: 'true',
    category: 'ai',
    description: 'Enable AI detection',
    isEditable: true
  },
  {
    key: 'detectionConfidenceThreshold',
    value: '0.75',
    category: 'ai',
    description: 'Minimum confidence threshold for detections',
    isEditable: true
  },
  {
    key: 'minDetectionConfidence',
    value: '0.70',
    category: 'ai',
    description: 'Minimum confidence for object detection (0.0 - 1.0)',
    isEditable: true
  },
  {
    key: 'speedViolationThreshold',
    value: '60',
    category: 'ai',
    description: 'Speed limit threshold in km/h for speed violations',
    isEditable: true
  },
  {
    key: 'redLightGraceSeconds',
    value: '2.0',
    category: 'ai',
    description: 'Grace period in seconds after red light before considering violation',
    isEditable: true
  },
  {
    key: 'autoGenerateChallan',
    value: 'true',
    category: 'ai',
    description: 'Automatically generate e-challan for violations',
    isEditable: true
  },
  {
    key: 'plateOcrEnabled',
    value: 'true',
    category: 'ai',
    description: 'Enable license plate OCR',
    isEditable: true
  },
  {
    key: 'realTimeProcessing',
    value: 'true',
    category: 'ai',
    description: 'Enable real-time video processing',
    isEditable: true
  },
  {
    key: 'maxConcurrentProcessing',
    value: '5',
    category: 'ai',
    description: 'Maximum concurrent video processing jobs',
    isEditable: true
  },
  
  // Email Settings
  {
    key: 'emailEnabled',
    value: 'true',
    category: 'email',
    description: 'Enable email notifications',
    isEditable: true
  },
  {
    key: 'smtpHost',
    value: 'smtp.example.com',
    category: 'email',
    description: 'SMTP server host',
    isEditable: true
  },
  {
    key: 'smtpPort',
    value: '587',
    category: 'email',
    description: 'SMTP server port',
    isEditable: true
  },
  {
    key: 'smtpUser',
    value: '',
    category: 'email',
    description: 'SMTP username',
    isEditable: true
  },
  {
    key: 'smtpPassword',
    value: '',
    category: 'email',
    description: 'SMTP password',
    isEditable: true
  },
  {
    key: 'emailFromName',
    value: 'AI TrafficCam',
    category: 'email',
    description: 'Email from name',
    isEditable: true
  },
  {
    key: 'emailFromAddress',
    value: 'noreply@ai-trafficcam.com',
    category: 'email',
    description: 'Email from address',
    isEditable: true
  },
  
  // Notification Settings
  {
    key: 'notifyOnViolation',
    value: 'true',
    category: 'notifications',
    description: 'Send notification when violation is detected',
    isEditable: true
  },
  {
    key: 'notifyOnPayment',
    value: 'true',
    category: 'notifications',
    description: 'Send notification when payment is received',
    isEditable: true
  },
  {
    key: 'notifyOnDispute',
    value: 'true',
    category: 'notifications',
    description: 'Send notification when dispute is filed',
    isEditable: true
  },
  {
    key: 'smsEnabled',
    value: 'false',
    category: 'notifications',
    description: 'Enable SMS notifications',
    isEditable: true
  },
  {
    key: 'pushEnabled',
    value: 'true',
    category: 'notifications',
    description: 'Enable push notifications',
    isEditable: true
  },
  
  // Security Settings
  {
    key: 'sessionTimeout',
    value: '30',
    category: 'security',
    description: 'Session timeout in minutes',
    isEditable: true
  },
  {
    key: 'maxLoginAttempts',
    value: '5',
    category: 'security',
    description: 'Maximum login attempts before lockout',
    isEditable: true
  },
  {
    key: 'lockoutDuration',
    value: '15',
    category: 'security',
    description: 'Lockout duration in minutes',
    isEditable: true
  },
  {
    key: 'passwordMinLength',
    value: '8',
    category: 'security',
    description: 'Minimum password length',
    isEditable: true
  },
  {
    key: 'requireSpecialChars',
    value: 'true',
    category: 'security',
    description: 'Require special characters in password',
    isEditable: true
  },
  {
    key: 'twoFactorEnabled',
    value: 'false',
    category: 'security',
    description: 'Enable two-factor authentication',
    isEditable: true
  },
  
  // Storage Settings
  {
    key: 'storageProvider',
    value: 'local',
    category: 'storage',
    description: 'Storage provider (local/cloudinary)',
    isEditable: true
  },
  {
    key: 'maxFileSize',
    value: '100',
    category: 'storage',
    description: 'Maximum file size in MB',
    isEditable: true
  },
  {
    key: 'allowedFileTypes',
    value: 'jpg,jpeg,png,pdf,mp4,mov',
    category: 'storage',
    description: 'Allowed file types',
    isEditable: true
  },
  {
    key: 'evidenceRetentionDays',
    value: '365',
    category: 'storage',
    description: 'Evidence retention period in days',
    isEditable: true
  },
  {
    key: 'enableCloudinary',
    value: 'false',
    category: 'storage',
    description: 'Enable Cloudinary for cloud storage',
    isEditable: true
  },
  {
    key: 'uploadAnnotatedFrames',
    value: 'true',
    category: 'storage',
    description: 'Upload annotated evidence frames',
    isEditable: true
  },
  {
    key: 'uploadEvidenceClips',
    value: 'false',
    category: 'storage',
    description: 'Upload video evidence clips',
    isEditable: true
  },
  
  // Payment Settings
  {
    key: 'paymentGateway',
    value: 'razorpay',
    category: 'payment',
    description: 'Payment gateway provider',
    isEditable: true
  },
  {
    key: 'testMode',
    value: 'true',
    category: 'payment',
    description: 'Enable test mode for payments',
    isEditable: true
  },
  {
    key: 'autoRefund',
    value: 'false',
    category: 'payment',
    description: 'Automatically refund approved disputes',
    isEditable: true
  },
  {
    key: 'lateFeePercentage',
    value: '10',
    category: 'payment',
    description: 'Late fee percentage',
    isEditable: true
  },
  {
    key: 'gracePeriodDays',
    value: '15',
    category: 'payment',
    description: 'Grace period before late fees apply',
    isEditable: true
  }
];

async function seedSystemConfig() {
  try {
    await sequelize.authenticate();
    logger.info('✅ Database connection established');

    logger.info('🌱 Seeding system configuration...');

    for (const configData of defaultConfigs) {
      const [config, created] = await SystemConfig.findOrCreate({
        where: { key: configData.key },
        defaults: configData
      });

      if (created) {
        logger.info(`✅ Created config: ${configData.key}`);
      } else {
        logger.info(`ℹ️  Config already exists: ${configData.key}`);
      }
    }

    logger.info('✅ System configuration seeded successfully');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Error seeding system configuration:', error);
    process.exit(1);
  }
}

seedSystemConfig();
