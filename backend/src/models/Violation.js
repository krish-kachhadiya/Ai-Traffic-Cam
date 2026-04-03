import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database.js';

class Violation extends Model {}

Violation.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  videoId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'video_id',
    references: {
      model: 'traffic_videos',
      key: 'id'
    }
  },
  vehicleId: {
    type: DataTypes.UUID,
    allowNull: true,
    field: 'vehicle_id',
    references: {
      model: 'vehicles',
      key: 'id'
    }
  },
  detectedVehicleNumber: {
    type: DataTypes.STRING(20),
    allowNull: true,
    field: 'detected_vehicle_number',
    comment: 'Vehicle number detected by AI/OCR'
  },
  violationType: {
    type: DataTypes.ENUM(
      'red_light',
      'speed_violation',
      'lane_violation',
      'wrong_way',
      'no_helmet',
      'no_seatbelt',
      'triple_riding',
      'illegal_parking',
      'signal_jump',
      'zebra_crossing',
      'other'
    ),
    allowNull: false,
    field: 'violation_type'
  },
  violationCode: {
    type: DataTypes.STRING(20),
    allowNull: true,
    field: 'violation_code',
    comment: 'Official traffic violation code'
  },
  fineAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    field: 'fine_amount'
  },
  location: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  latitude: {
    type: DataTypes.DECIMAL(10, 8),
    allowNull: true
  },
  longitude: {
    type: DataTypes.DECIMAL(11, 8),
    allowNull: true
  },
  violationTime: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'violation_time'
  },
  frameNumber: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'frame_number'
  },
  frameTimestamp: {
    type: DataTypes.FLOAT,
    allowNull: true,
    field: 'frame_timestamp',
    comment: 'Timestamp in video (seconds)'
  },
  evidenceFramePath: {
    type: DataTypes.STRING(500),
    allowNull: true,
    field: 'evidence_frame_path'
  },
  evidenceVideoClipPath: {
    type: DataTypes.STRING(500),
    allowNull: true,
    field: 'evidence_video_clip_path'
  },
  // Cloudinary storage fields for evidence
  cloudinaryFrameUrl: {
    type: DataTypes.STRING(500),
    allowNull: true,
    field: 'cloudinary_frame_url',
    comment: 'Cloudinary secure URL for evidence frame'
  },
  cloudinaryFramePublicId: {
    type: DataTypes.STRING(255),
    allowNull: true,
    field: 'cloudinary_frame_public_id',
    comment: 'Cloudinary public_id for evidence frame'
  },
  cloudinaryClipUrl: {
    type: DataTypes.STRING(500),
    allowNull: true,
    field: 'cloudinary_clip_url',
    comment: 'Cloudinary secure URL for violation video clip'
  },
  cloudinaryClipPublicId: {
    type: DataTypes.STRING(255),
    allowNull: true,
    field: 'cloudinary_clip_public_id',
    comment: 'Cloudinary public_id for violation video clip'
  },
  cloudinaryMetadata: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'cloudinary_metadata',
    comment: 'Cloudinary upload metadata (bytes, format, etc.)'
  },
  aiConfidenceScore: {
    type: DataTypes.FLOAT,
    allowNull: false,
    field: 'ai_confidence_score',
    validate: {
      min: 0,
      max: 100
    },
    comment: 'AI confidence percentage (0-100)',
    get() {
      const rawValue = this.getDataValue('aiConfidenceScore');
      // Convert from 0-100 (DB storage) to 0-1 (API format) for frontend
      return rawValue !== null && rawValue !== undefined ? rawValue / 100 : null;
    },
    set(value) {
      // When setting from API (0-1 scale), convert to 0-100 for DB storage
      if (value !== null && value !== undefined) {
        // If value is already in 0-100 range (from AI service), store as-is
        // If value is in 0-1 range, multiply by 100
        const normalizedValue = value > 1 ? value : value * 100;
        this.setDataValue('aiConfidenceScore', normalizedValue);
      } else {
        this.setDataValue('aiConfidenceScore', value);
      }
    }
  },
  aiExplanation: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'ai_explanation',
    comment: 'AI-generated explanation for the violation'
  },
  aiDetectionMetadata: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'ai_detection_metadata',
    comment: 'Detailed AI detection data (bounding boxes, etc.)'
  },
  status: {
    type: DataTypes.ENUM('pending_review', 'manual_review', 'approved', 'rejected', 'disputed', 'resolved', 'paid'),
    defaultValue: 'pending_review'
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
  isManualOverride: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_manual_override'
  },
  overrideReason: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'override_reason'
  },
  challanNumber: {
    type: DataTypes.STRING(50),
    allowNull: true,
    unique: true,
    field: 'challan_number'
  },
  challanGeneratedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'challan_generated_at'
  },
  dueDate: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    field: 'due_date'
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
  modelName: 'Violation',
  tableName: 'violations',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['video_id'] },
    { fields: ['vehicle_id'] },
    { fields: ['violation_type'] },
    { fields: ['status'] },
    { fields: ['detected_vehicle_number'] },
    { fields: ['challan_number'] },
    { fields: ['violation_time'] },
    { fields: ['ai_confidence_score'] }
  ]
});

export default Violation;
