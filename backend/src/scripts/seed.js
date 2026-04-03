/**
 * Database Seed Script
 * Creates test users and initial data for development/testing
 */

import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../../.env') });

import sequelize from '../config/database.js';
import { User, Vehicle, ViolationRule, SystemConfig } from '../models/index.js';
import logger from '../utils/logger.js';

const seedUsers = [
  {
    email: 'citizen1@test.com',
    password: 'Test@123',
    firstName: 'Rahul',
    lastName: 'Kumar',
    phone: '+91-9876543210',
    role: 'citizen',
    address: '123 MG Road, Whitefield',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560066',
    licenseNumber: 'KA01-2020-0001234',
    isActive: true,
    isEmailVerified: true
  },
  {
    email: 'citizen2@test.com',
    password: 'Test@123',
    firstName: 'Priya',
    lastName: 'Sharma',
    phone: '+91-9876543211',
    role: 'citizen',
    address: '456 Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    licenseNumber: 'KA02-2019-0005678',
    isActive: true,
    isEmailVerified: true
  },
  {
    email: 'police1@test.com',
    password: 'Test@123',
    firstName: 'Suresh',
    lastName: 'Patil',
    phone: '+91-9876543212',
    role: 'police',
    address: 'Traffic Police Station, MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    badgeNumber: 'TPS-2024-001',
    department: 'Traffic Control Division',
    assignedArea: 'Whitefield Zone',
    isActive: true,
    isEmailVerified: true
  },
  {
    email: 'police2@test.com',
    password: 'Test@123',
    firstName: 'Meera',
    lastName: 'Rao',
    phone: '+91-9876543213',
    role: 'police',
    address: 'Traffic Police Station, Koramangala',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560034',
    badgeNumber: 'TPS-2024-002',
    department: 'Traffic Control Division',
    assignedArea: 'Koramangala Zone',
    isActive: true,
    isEmailVerified: true
  },
  {
    email: 'admin1@test.com',
    password: 'Test@123',
    firstName: 'Vikram',
    lastName: 'Singh',
    phone: '+91-9876543214',
    role: 'admin',
    address: 'Traffic Command Center',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    department: 'Central Traffic Administration',
    isActive: true,
    isEmailVerified: true
  }
];

const seedVehicles = [
  {
    registrationNumber: 'KA01AB1234',
    vehicleType: 'car',
    manufacturer: 'Maruti Suzuki',
    model: 'Swift',
    year: 2022,
    color: 'White',
    engineNumber: 'K12MN9876543',
    chassisNumber: 'MA3FJEB1S00123456',
    registrationDate: new Date('2022-03-15'),
    insuranceNumber: 'INS-2024-001234',
    insuranceExpiryDate: new Date('2025-03-14'),
    pucNumber: 'PUC-2024-5678',
    pucExpiryDate: new Date('2025-06-30'),
    isVerified: true,
    ownerIndex: 0 // Will be linked to citizen1
  },
  {
    registrationNumber: 'KA02CD5678',
    vehicleType: 'motorcycle',
    manufacturer: 'Honda',
    model: 'Activa 6G',
    year: 2023,
    color: 'Black',
    engineNumber: 'JF50E1234567',
    chassisNumber: 'ME4JF501CLH123456',
    registrationDate: new Date('2023-01-10'),
    insuranceNumber: 'INS-2024-005678',
    insuranceExpiryDate: new Date('2025-01-09'),
    pucNumber: 'PUC-2024-9012',
    pucExpiryDate: new Date('2025-07-31'),
    isVerified: true,
    ownerIndex: 0 // Will be linked to citizen1
  },
  {
    registrationNumber: 'KA03EF9012',
    vehicleType: 'car',
    manufacturer: 'Hyundai',
    model: 'Creta',
    year: 2021,
    color: 'Silver',
    engineNumber: 'D4FB1234567',
    chassisNumber: 'MALC381CLNM123456',
    registrationDate: new Date('2021-06-20'),
    insuranceNumber: 'INS-2024-009012',
    insuranceExpiryDate: new Date('2025-06-19'),
    pucNumber: 'PUC-2024-3456',
    pucExpiryDate: new Date('2025-08-31'),
    isVerified: true,
    ownerIndex: 1 // Will be linked to citizen2
  }
];

const seedViolationRules = [
  {
    violationType: 'red_light',
    violationCode: 'TRF001',
    name: 'Red Light Violation',
    description: 'Vehicle crossed stop line when traffic signal was red',
    baseFineAmount: 1000,
    repeatOffenderMultiplier: 2.0,
    maxFineAmount: 5000,
    gracePeriodDays: 30,
    lateFeePenalty: 100,
    pointsDeduction: 3,
    minConfidenceThreshold: 85,
    isActive: true
  },
  {
    violationType: 'speed_violation',
    violationCode: 'TRF002',
    name: 'Speed Violation',
    description: 'Vehicle exceeded the speed limit',
    baseFineAmount: 2000,
    repeatOffenderMultiplier: 2.5,
    maxFineAmount: 10000,
    gracePeriodDays: 30,
    lateFeePenalty: 200,
    pointsDeduction: 4,
    minConfidenceThreshold: 90,
    isActive: true
  },
  {
    violationType: 'lane_violation',
    violationCode: 'TRF003',
    name: 'Lane Violation',
    description: 'Improper lane change or driving in wrong lane',
    baseFineAmount: 500,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 2500,
    gracePeriodDays: 30,
    lateFeePenalty: 50,
    pointsDeduction: 2,
    minConfidenceThreshold: 80,
    isActive: true
  },
  {
    violationType: 'no_helmet',
    violationCode: 'TRF004',
    name: 'No Helmet',
    description: 'Two-wheeler rider without helmet',
    baseFineAmount: 500,
    repeatOffenderMultiplier: 2.0,
    maxFineAmount: 2000,
    gracePeriodDays: 15,
    lateFeePenalty: 50,
    pointsDeduction: 2,
    minConfidenceThreshold: 85,
    isActive: true
  },
  {
    violationType: 'no_seatbelt',
    violationCode: 'TRF005',
    name: 'No Seatbelt',
    description: 'Driver or passenger not wearing seatbelt',
    baseFineAmount: 500,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 2000,
    gracePeriodDays: 15,
    lateFeePenalty: 50,
    pointsDeduction: 1,
    minConfidenceThreshold: 85,
    isActive: true
  },
  {
    violationType: 'triple_riding',
    violationCode: 'TRF006',
    name: 'Triple Riding',
    description: 'More than two persons on a two-wheeler',
    baseFineAmount: 1000,
    repeatOffenderMultiplier: 2.0,
    maxFineAmount: 5000,
    gracePeriodDays: 30,
    lateFeePenalty: 100,
    pointsDeduction: 3,
    minConfidenceThreshold: 80,
    isActive: true
  },
  {
    violationType: 'wrong_way',
    violationCode: 'TRF007',
    name: 'Wrong Way Driving',
    description: 'Vehicle traveling against designated traffic flow',
    baseFineAmount: 2000,
    repeatOffenderMultiplier: 3.0,
    maxFineAmount: 10000,
    gracePeriodDays: 30,
    lateFeePenalty: 200,
    pointsDeduction: 5,
    minConfidenceThreshold: 90,
    isActive: true
  },
  {
    violationType: 'parking_violation',
    violationCode: 'TRF008',
    name: 'Illegal Parking',
    description: 'Vehicle parked in no-parking zone',
    baseFineAmount: 500,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 2000,
    gracePeriodDays: 15,
    lateFeePenalty: 50,
    pointsDeduction: 1,
    minConfidenceThreshold: 85,
    isActive: true
  }
];

async function seed() {
  console.log('🌱 Starting database seed...\n');

  try {
    // Connect to database
    await sequelize.authenticate();
    console.log('✅ Database connected\n');

    // Sync database (create tables if not exist)
    await sequelize.sync({ alter: true });
    console.log('✅ Database synced\n');

    // Clear existing data (optional - comment out for production)
    console.log('🧹 Clearing existing data...');
    await sequelize.query('TRUNCATE TABLE disputes, payments, violations, traffic_videos, vehicles, audit_logs, system_configs, violation_rules, users RESTART IDENTITY CASCADE;', { type: Sequelize.QueryTypes.RAW });
    console.log('✅ Existing data cleared\n');

    // Create users
    console.log('👤 Creating users...');
    const createdUsers = [];
    for (const userData of seedUsers) {
      const user = await User.create(userData);
      createdUsers.push(user);
      console.log(`   ✅ Created: ${user.email} (${user.role})`);
    }
    console.log('');

    // Create vehicles
    console.log('🚗 Creating vehicles...');
    for (const vehicleData of seedVehicles) {
      const ownerIndex = vehicleData.ownerIndex;
      delete vehicleData.ownerIndex;
      
      // Find the citizen user to link
      const citizenUsers = createdUsers.filter(u => u.role === 'citizen');
      const owner = citizenUsers[ownerIndex] || citizenUsers[0];
      
      const vehicle = await Vehicle.create({
        ...vehicleData,
        userId: owner.id
      });
      console.log(`   ✅ Created: ${vehicle.registrationNumber} (${vehicle.vehicleType}) - Owner: ${owner.email}`);
    }
    console.log('');

    // Create violation rules
    console.log('📋 Creating violation rules...');
    for (const ruleData of seedViolationRules) {
      const rule = await ViolationRule.create(ruleData);
      console.log(`   ✅ Created: ${rule.name} (${rule.violationCode})`);
    }
    console.log('');

    // Create system configs
    console.log('⚙️  Creating system configurations...');
    const systemConfigs = [
      {
        key: 'ai_auto_approve_threshold',
        value: { threshold: 95 },
        description: 'Minimum AI confidence score for auto-approval of violations',
        category: 'ai'
      },
      {
        key: 'payment_grace_period_days',
        value: { days: 30 },
        description: 'Number of days before late fee is applied',
        category: 'payment'
      },
      {
        key: 'late_fee_daily_rate',
        value: { rate: 0.02 },
        description: 'Daily late fee rate (percentage of base fine)',
        category: 'payment'
      },
      {
        key: 'max_dispute_per_violation',
        value: { count: 2 },
        description: 'Maximum number of disputes allowed per violation',
        category: 'dispute'
      },
      {
        key: 'video_max_duration_minutes',
        value: { minutes: 60 },
        description: 'Maximum video duration for processing',
        category: 'upload'
      },
      {
        key: 'ai_model_version',
        value: { version: '1.0.0', model: 'yolov8n' },
        description: 'Current AI model version for violation detection',
        category: 'ai'
      }
    ];

    for (const configData of systemConfigs) {
      const config = await SystemConfig.create(configData);
      console.log(`   ✅ Created: ${config.key}`);
    }
    console.log('');

    console.log('═══════════════════════════════════════════════════════════');
    console.log('');
    console.log('  🎉 Database seeding completed successfully!');
    console.log('');
    console.log('  📝 Test Accounts:');
    console.log('');
    console.log('  ┌─────────────────────────────────────────────────────────┐');
    console.log('  │  Role      │  Email                 │  Password         │');
    console.log('  ├─────────────────────────────────────────────────────────┤');
    console.log('  │  Citizen   │  citizen1@test.com     │  Test@123         │');
    console.log('  │  Police    │  police1@test.com      │  Test@123         │');
    console.log('  │  Admin     │  admin1@test.com       │  Test@123         │');
    console.log('  └─────────────────────────────────────────────────────────┘');
    console.log('');
    console.log('═══════════════════════════════════════════════════════════');

  } catch (error) {
    console.error('❌ Seed error:', error);
    throw error;
  } finally {
    await sequelize.close();
    process.exit(0);
  }
}

seed();
