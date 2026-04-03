/**
 * Database Migration Script for OTP Table
 * Run this to create the OTP table in your database
 * 
 * Usage: node src/migrations/001_create_otp_table.js
 */

import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';
import logger from '../utils/logger.js';

async function createOTPTable() {
  try {
    logger.info('Starting OTP table migration...');

    // Define OTP table schema
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS otps (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        email VARCHAR(255) NOT NULL,
        otp_hash VARCHAR(255) NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        attempts INTEGER DEFAULT 0 CHECK (attempts >= 0 AND attempts <= 3),
        is_used BOOLEAN DEFAULT false,
        purpose VARCHAR(50) DEFAULT 'signup' CHECK (purpose IN ('signup', 'password_reset', 'email_change')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    await sequelize.query(createTableQuery);
    logger.info('✅ OTP table created successfully');

    // Create indexes for better query performance
    const createIndexes = [
      'CREATE INDEX IF NOT EXISTS idx_otps_user_id ON otps(user_id);',
      'CREATE INDEX IF NOT EXISTS idx_otps_email ON otps(email);',
      'CREATE INDEX IF NOT EXISTS idx_otps_expires_at ON otps(expires_at);',
      'CREATE INDEX IF NOT EXISTS idx_otps_is_used ON otps(is_used);'
    ];

    for (const indexQuery of createIndexes) {
      await sequelize.query(indexQuery);
    }
    logger.info('✅ Indexes created successfully');

    // Add gender column to users table if not exists
    const addGenderColumn = `
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS gender VARCHAR(10) 
      CHECK (gender IN ('male', 'female', 'other'));
    `;

    await sequelize.query(addGenderColumn);
    logger.info('✅ Gender column added to users table');

    logger.info('🎉 Migration completed successfully!');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run migration
createOTPTable();
