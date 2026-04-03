// Model Associations & Index Export
import User from './User.js';
import Vehicle from './Vehicle.js';
import TrafficVideo from './TrafficVideo.js';
import Violation from './Violation.js';
import Dispute from './Dispute.js';
import Payment from './Payment.js';
import AuditLog from './AuditLog.js';
import SystemConfig, { ViolationRule } from './SystemConfig.js';
import SystemSetting from './SystemSetting.js';
import OTP from './OTP.js';
import Notification from './Notification.js';
import sequelize from '../config/database.js';

// ==================== ASSOCIATIONS ====================

// User -> Vehicles (One-to-Many)
User.hasMany(Vehicle, {
  foreignKey: 'userId',
  as: 'vehicles',
  onDelete: 'CASCADE'
});
Vehicle.belongsTo(User, {
  foreignKey: 'userId',
  as: 'owner'
});

// User -> TrafficVideos (Police uploads)
User.hasMany(TrafficVideo, {
  foreignKey: 'uploadedBy',
  as: 'uploadedVideos',
  onDelete: 'SET NULL'
});
TrafficVideo.belongsTo(User, {
  foreignKey: 'uploadedBy',
  as: 'uploader'
});

// TrafficVideo -> Violations (One-to-Many)
TrafficVideo.hasMany(Violation, {
  foreignKey: 'videoId',
  as: 'violations',
  onDelete: 'CASCADE'
});
Violation.belongsTo(TrafficVideo, {
  foreignKey: 'videoId',
  as: 'video'
});

// Vehicle -> Violations (One-to-Many)
Vehicle.hasMany(Violation, {
  foreignKey: 'vehicleId',
  as: 'violations',
  onDelete: 'SET NULL'
});
Violation.belongsTo(Vehicle, {
  foreignKey: 'vehicleId',
  as: 'vehicle'
});

// User -> Violations (Reviewed by Police/Admin)
User.hasMany(Violation, {
  foreignKey: 'reviewedBy',
  as: 'reviewedViolations',
  onDelete: 'SET NULL'
});
Violation.belongsTo(User, {
  foreignKey: 'reviewedBy',
  as: 'reviewer'
});

// Violation -> Disputes (One-to-Many)
Violation.hasMany(Dispute, {
  foreignKey: 'violationId',
  as: 'disputes',
  onDelete: 'CASCADE'
});
Dispute.belongsTo(Violation, {
  foreignKey: 'violationId',
  as: 'violation'
});

// User -> Disputes (Filed by Citizen)
User.hasMany(Dispute, {
  foreignKey: 'filedBy',
  as: 'filedDisputes',
  onDelete: 'CASCADE'
});
Dispute.belongsTo(User, {
  foreignKey: 'filedBy',
  as: 'filer'
});

// User -> Disputes (Reviewed by Police/Admin)
User.hasMany(Dispute, {
  foreignKey: 'reviewedBy',
  as: 'reviewedDisputes',
  onDelete: 'SET NULL'
});
Dispute.belongsTo(User, {
  foreignKey: 'reviewedBy',
  as: 'disputeReviewer'
});

// Violation -> Payments (One-to-Many)
Violation.hasMany(Payment, {
  foreignKey: 'violationId',
  as: 'payments',
  onDelete: 'CASCADE'
});
Payment.belongsTo(Violation, {
  foreignKey: 'violationId',
  as: 'violation'
});

// User -> Payments (Paid by Citizen)
User.hasMany(Payment, {
  foreignKey: 'paidBy',
  as: 'payments',
  onDelete: 'SET NULL'
});
Payment.belongsTo(User, {
  foreignKey: 'paidBy',
  as: 'payer'
});

// User -> AuditLogs
User.hasMany(AuditLog, {
  foreignKey: 'userId',
  as: 'auditLogs',
  onDelete: 'SET NULL'
});
AuditLog.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user'
});

// User -> SystemConfig (Last Modified)
User.hasMany(SystemConfig, {
  foreignKey: 'lastModifiedBy',
  as: 'modifiedConfigs',
  onDelete: 'SET NULL'
});
SystemConfig.belongsTo(User, {
  foreignKey: 'lastModifiedBy',
  as: 'lastModifier'
});

// User -> OTP (One-to-Many)
User.hasMany(OTP, {
  foreignKey: 'userId',
  as: 'otps',
  onDelete: 'CASCADE'
});
OTP.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user'
});

// User -> Notifications (One-to-Many)
User.hasMany(Notification, {
  foreignKey: 'userId',
  as: 'notifications',
  onDelete: 'CASCADE'
});
Notification.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user'
});

// Export all models
export {
  User,
  Vehicle,
  TrafficVideo,
  Violation,
  Dispute,
  Payment,
  AuditLog,
  SystemConfig,
  ViolationRule,
  SystemSetting,
  OTP,
  Notification,
  sequelize
};

// Default export object
export default {
  User,
  Vehicle,
  TrafficVideo,
  Violation,
  Dispute,
  Payment,
  AuditLog,
  SystemConfig,
  ViolationRule,
  SystemSetting,
  OTP,
  Notification,
  sequelize
};
