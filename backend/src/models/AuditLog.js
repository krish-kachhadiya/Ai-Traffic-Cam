import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database.js';

class AuditLog extends Model {}

AuditLog.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: true,
    field: 'user_id',
    references: {
      model: 'users',
      key: 'id'
    }
  },
  action: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: 'Action performed (e.g., LOGIN, VIOLATION_APPROVED, DISPUTE_FILED)'
  },
  entityType: {
    type: DataTypes.STRING(50),
    allowNull: true,
    field: 'entity_type',
    comment: 'Type of entity affected (e.g., user, violation, dispute)'
  },
  entityId: {
    type: DataTypes.UUID,
    allowNull: true,
    field: 'entity_id'
  },
  previousValue: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'previous_value'
  },
  newValue: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'new_value'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  ipAddress: {
    type: DataTypes.STRING(45),
    allowNull: true,
    field: 'ip_address'
  },
  userAgent: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'user_agent'
  },
  requestPath: {
    type: DataTypes.STRING(500),
    allowNull: true,
    field: 'request_path'
  },
  requestMethod: {
    type: DataTypes.STRING(10),
    allowNull: true,
    field: 'request_method'
  },
  responseStatus: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'response_status'
  },
  severity: {
    type: DataTypes.ENUM('info', 'warning', 'critical'),
    defaultValue: 'info'
  },
  metadata: {
    type: DataTypes.JSONB,
    allowNull: true
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'created_at'
  }
}, {
  sequelize,
  modelName: 'AuditLog',
  tableName: 'audit_logs',
  timestamps: false,
  underscored: true,
  indexes: [
    { fields: ['user_id'] },
    { fields: ['action'] },
    { fields: ['entity_type'] },
    { fields: ['entity_id'] },
    { fields: ['created_at'] },
    { fields: ['severity'] }
  ]
});

export default AuditLog;
