import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database.js';

class SystemSetting extends Model {}

SystemSetting.init({
  key: {
    type: DataTypes.STRING(100),
    primaryKey: true,
    allowNull: false
  },
  value: {
    type: DataTypes.JSONB,
    allowNull: false
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'updated_at'
  }
}, {
  sequelize,
  modelName: 'SystemSetting',
  tableName: 'system_settings',
  timestamps: false,
  indexes: [
    { fields: ['key'] }
  ]
});

export default SystemSetting;
