import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database.js';

class Payment extends Model {}

Payment.init({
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
  paidBy: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'paid_by',
    references: {
      model: 'users',
      key: 'id'
    }
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  currency: {
    type: DataTypes.STRING(3),
    defaultValue: 'INR'
  },
  paymentMethod: {
    type: DataTypes.ENUM('pending', 'upi', 'card', 'netbanking', 'wallet', 'cash', 'other'),
    allowNull: false,
    defaultValue: 'pending',
    field: 'payment_method'
  },
  transactionId: {
    type: DataTypes.STRING(100),
    allowNull: true,
    unique: true,
    field: 'transaction_id'
  },
  gatewayTransactionId: {
    type: DataTypes.STRING(100),
    allowNull: true,
    field: 'gateway_transaction_id'
  },
  gatewayOrderId: {
    type: DataTypes.STRING(100),
    allowNull: true,
    field: 'gateway_order_id'
  },
  gatewayResponse: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'gateway_response'
  },
  status: {
    type: DataTypes.ENUM('initiated', 'pending', 'completed', 'failed', 'refunded', 'cancelled'),
    defaultValue: 'initiated'
  },
  receiptNumber: {
    type: DataTypes.STRING(50),
    allowNull: true,
    unique: true,
    field: 'receipt_number'
  },
  receiptPath: {
    type: DataTypes.STRING(500),
    allowNull: true,
    field: 'receipt_path'
  },
  lateFee: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    field: 'late_fee'
  },
  discount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  totalAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    field: 'total_amount'
  },
  paidAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'paid_at'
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
  modelName: 'Payment',
  tableName: 'payments',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['violation_id'] },
    { fields: ['paid_by'] },
    { fields: ['status'] },
    { fields: ['transaction_id'] },
    { fields: ['receipt_number'] },
    { fields: ['created_at'] }
  ]
});

export default Payment;
