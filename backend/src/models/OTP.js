import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database.js';

class OTP extends Model {}

OTP.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'user_id',
    references: {
      model: 'users',
      key: 'id'
    }
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      isEmail: true
    }
  },
  otpHash: {
    type: DataTypes.STRING(255),
    allowNull: false,
    field: 'otp_hash'
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'expires_at'
  },
  attempts: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    validate: {
      min: 0,
      max: 3
    }
  },
  isUsed: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_used'
  },
  purpose: {
    type: DataTypes.ENUM('signup', 'password_reset', 'email_change'),
    defaultValue: 'signup'
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'created_at'
  }
}, {
  sequelize,
  modelName: 'OTP',
  tableName: 'otps',
  timestamps: false,
  underscored: true,
  indexes: [
    { fields: ['user_id'] },
    { fields: ['email'] },
    { fields: ['expires_at'] },
    { fields: ['is_used'] }
  ]
});

// Define associations
OTP.associate = (models) => {
  OTP.belongsTo(models.User, {
    foreignKey: 'userId',
    as: 'user'
  });
};

export default OTP;
