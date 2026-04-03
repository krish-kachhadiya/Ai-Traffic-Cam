import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database.js';

class Vehicle extends Model {}

Vehicle.init({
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
  registrationNumber: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
    field: 'registration_number',
    validate: {
      is: /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/i
    }
  },
  vehicleType: {
    type: DataTypes.ENUM('car', 'motorcycle', 'truck', 'bus', 'auto', 'other'),
    allowNull: false,
    field: 'vehicle_type'
  },
  make: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  model: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  year: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 1900,
      max: new Date().getFullYear() + 1
    }
  },
  color: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  engineNumber: {
    type: DataTypes.STRING(50),
    allowNull: true,
    field: 'engine_number'
  },
  chassisNumber: {
    type: DataTypes.STRING(50),
    allowNull: true,
    unique: true,
    field: 'chassis_number'
  },
  fuelType: {
    type: DataTypes.ENUM('petrol', 'diesel', 'cng', 'electric', 'hybrid'),
    allowNull: true,
    field: 'fuel_type'
  },
  insuranceNumber: {
    type: DataTypes.STRING(100),
    allowNull: true,
    field: 'insurance_number'
  },
  insuranceExpiry: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    field: 'insurance_expiry'
  },
  pucNumber: {
    type: DataTypes.STRING(100),
    allowNull: true,
    field: 'puc_number'
  },
  pucExpiry: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    field: 'puc_expiry'
  },
  registrationDate: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    field: 'registration_date'
  },
  rcImage: {
    type: DataTypes.STRING(500),
    allowNull: true,
    field: 'rc_image'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active'
  },
  isVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_verified'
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
  modelName: 'Vehicle',
  tableName: 'vehicles',
  timestamps: true,
  underscored: true,
  indexes: [
    { unique: true, fields: ['registration_number'] },
    { fields: ['user_id'] },
    { fields: ['vehicle_type'] },
    { fields: ['is_active'] }
  ]
});

export default Vehicle;
