import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database.js';

class TrafficVideo extends Model {}

TrafficVideo.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  uploadedBy: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'uploaded_by',
    references: {
      model: 'users',
      key: 'id'
    }
  },
  fileName: {
    type: DataTypes.STRING(255),
    allowNull: false,
    field: 'file_name'
  },
  originalName: {
    type: DataTypes.STRING(255),
    allowNull: false,
    field: 'original_name'
  },
  filePath: {
    type: DataTypes.STRING(500),
    allowNull: false,
    field: 'file_path'
  },
  fileSize: {
    type: DataTypes.BIGINT,
    allowNull: false,
    field: 'file_size'
  },
  mimeType: {
    type: DataTypes.STRING(100),
    allowNull: false,
    field: 'mime_type'
  },
  duration: {
    type: DataTypes.FLOAT,
    allowNull: true,
    comment: 'Video duration in seconds'
  },
  resolution: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: 'Video resolution (e.g., 1920x1080)'
  },
  fps: {
    type: DataTypes.FLOAT,
    allowNull: true,
    comment: 'Frames per second'
  },
  location: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'Camera location description'
  },
  latitude: {
    type: DataTypes.DECIMAL(10, 8),
    allowNull: true
  },
  longitude: {
    type: DataTypes.DECIMAL(11, 8),
    allowNull: true
  },
  cameraId: {
    type: DataTypes.STRING(100),
    allowNull: true,
    field: 'camera_id',
    comment: 'Traffic camera identifier'
  },
  recordingStartTime: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'recording_start_time'
  },
  recordingEndTime: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'recording_end_time'
  },
  processingStatus: {
    type: DataTypes.ENUM('pending', 'queued', 'processing', 'completed', 'failed', 'invalid_video'),
    defaultValue: 'pending',
    field: 'processing_status'
  },
  processingStartedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'processing_started_at'
  },
  processingCompletedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'processing_completed_at'
  },
  processingError: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'processing_error'
  },
  framesExtracted: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'frames_extracted'
  },
  violationsDetected: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'violations_detected'
  },
  aiProcessingMetadata: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'ai_processing_metadata',
    comment: 'Metadata from AI processing'
  },
  // Cloudinary storage fields
  cloudinaryUrl: {
    type: DataTypes.STRING(500),
    allowNull: true,
    field: 'cloudinary_url',
    comment: 'Cloudinary secure URL for video'
  },
  cloudinaryPublicId: {
    type: DataTypes.STRING(255),
    allowNull: true,
    field: 'cloudinary_public_id',
    comment: 'Cloudinary public_id for video management'
  },
  cloudinaryMetadata: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'cloudinary_metadata',
    comment: 'Full Cloudinary upload result (bytes, duration, format, etc.)'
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
  modelName: 'TrafficVideo',
  tableName: 'traffic_videos',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['uploaded_by'] },
    { fields: ['processing_status'] },
    { fields: ['camera_id'] },
    { fields: ['created_at'] }
  ]
});

export default TrafficVideo;
