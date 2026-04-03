import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database.js';

class Dispute extends Model {}

Dispute.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  violationId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'violation_id',
    references: {
      model: 'violations',
      key: 'id'
    }
  },
  filedBy: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'filed_by',
    references: {
      model: 'users',
      key: 'id'
    }
  },
  disputeReason: {
    type: DataTypes.ENUM(
      'wrong_vehicle',
      'vehicle_not_mine',
      'emergency_situation',
      'signal_malfunction',
      'ai_error',
      'incorrect_location',
      'incorrect_time',
      'other'
    ),
    allowNull: false,
    field: 'dispute_reason'
  },
  detailedExplanation: {
    type: DataTypes.TEXT,
    allowNull: false,
    field: 'detailed_explanation'
  },
  supportingDocuments: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'supporting_documents',
    comment: 'Array of document paths'
  },
  status: {
    type: DataTypes.ENUM('pending', 'under_review', 'approved', 'rejected', 'escalated'),
    defaultValue: 'pending'
  },
  aiDisputeAnalysis: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'ai_dispute_analysis',
    comment: 'AI analysis of dispute validity'
  },
  aiRecommendation: {
    type: DataTypes.ENUM('approve', 'reject', 'manual_review'),
    allowNull: true,
    field: 'ai_recommendation'
  },
  aiRecommendationConfidence: {
    type: DataTypes.FLOAT,
    allowNull: true,
    field: 'ai_recommendation_confidence',
    validate: {
      min: 0,
      max: 100
    }
  },
  aiRecommendationReason: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'ai_recommendation_reason'
  },
  reviewedBy: {
    type: DataTypes.UUID,
    allowNull: true,
    field: 'reviewed_by',
    references: {
      model: 'users',
      key: 'id'
    }
  },
  reviewedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'reviewed_at'
  },
  reviewNotes: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'review_notes'
  },
  resolutionType: {
    type: DataTypes.ENUM('fine_waived', 'fine_reduced', 'fine_upheld', 'referred_to_court'),
    allowNull: true,
    field: 'resolution_type'
  },
  revisedFineAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    field: 'revised_fine_amount'
  },
  isAiOverridden: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_ai_overridden'
  },
  overrideReason: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'override_reason'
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
  modelName: 'Dispute',
  tableName: 'disputes',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['violation_id'] },
    { fields: ['filed_by'] },
    { fields: ['status'] },
    { fields: ['reviewed_by'] },
    { fields: ['created_at'] }
  ]
});

export default Dispute;
