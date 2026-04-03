import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database.js';

class SystemConfig extends Model {}

SystemConfig.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  key: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true
  },
  value: {
    type: DataTypes.JSONB,
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  category: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  isEditable: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_editable'
  },
  lastModifiedBy: {
    type: DataTypes.UUID,
    allowNull: true,
    field: 'last_modified_by',
    references: {
      model: 'users',
      key: 'id'
    }
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'created_at'
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'updated_at'
  }
}, {
  sequelize,
  modelName: 'SystemConfig',
  tableName: 'system_configs',
  timestamps: true,
  underscored: true,
  indexes: [
    { unique: true, fields: ['key'] },
    { fields: ['category'] }
  ]
});

export default SystemConfig;


class ViolationRule extends Model {}

ViolationRule.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  violationType: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    field: 'violation_type'
  },
  violationCode: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
    field: 'violation_code'
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  baseFineAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    field: 'base_fine_amount'
  },
  repeatOffenderMultiplier: {
    type: DataTypes.DECIMAL(3, 2),
    defaultValue: 1.5,
    field: 'repeat_offender_multiplier'
  },
  maxFineAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    field: 'max_fine_amount'
  },
  gracePeriodDays: {
    type: DataTypes.INTEGER,
    defaultValue: 30,
    field: 'grace_period_days'
  },
  lateFeePenalty: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    field: 'late_fee_penalty'
  },
  pointsDeduction: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'points_deduction',
    comment: 'License points deducted'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active'
  },
  aiDetectionEnabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'ai_detection_enabled'
  },
  minConfidenceThreshold: {
    type: DataTypes.FLOAT,
    defaultValue: 75.0,
    field: 'min_confidence_threshold',
    comment: 'Minimum AI confidence to auto-flag'
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'created_at'
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'updated_at'
  }
}, {
  sequelize,
  modelName: 'ViolationRule',
  tableName: 'violation_rules',
  timestamps: true,
  underscored: true,
  indexes: [
    { unique: true, fields: ['violation_type'] },
    { unique: true, fields: ['violation_code'] },
    { fields: ['is_active'] }
  ]
});

export { ViolationRule };
