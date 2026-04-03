#!/usr/bin/env node
/**
 * 🔥 NUCLEAR DATABASE RESET SCRIPT 🔥
 * 
 * ⚠️  WARNING: THIS WILL PERMANENTLY DELETE ALL DATA ⚠️
 * 
 * This script will:
 * 1. Drop ALL tables (complete wipe)
 * 2. Recreate schema from models
 * 3. Seed with fresh test data (10 citizens, 2 police, 2 admins)
 * 
 * Usage: npm run reset-db
 */

import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

import sequelize from './src/config/database.js';
import { User, Vehicle, ViolationRule, SystemConfig } from './src/models/index.js';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const askConfirmation = () => {
  return new Promise((resolve) => {
    console.log('\n');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('        🔥 NUCLEAR DATABASE RESET WARNING 🔥');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('');
    console.log('  ⚠️  This will PERMANENTLY DELETE ALL data including:');
    console.log('     • All Users (citizens, police, admins)');
    console.log('     • All Vehicles');
    console.log('     • All Traffic Videos');
    console.log('     • All Violations');
    console.log('     • All Disputes');
    console.log('     • All Payments');
    console.log('     • All Audit Logs');
    console.log('     • All System Configurations');
    console.log('     • ALL OTHER TABLES');
    console.log('');
    console.log('  ✅ Then seed with CLEAN TEST DATA ONLY');
    console.log('');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('');
    
    rl.question('  Type "DELETE EVERYTHING" to confirm (case-sensitive): ', (answer) => {
      rl.close();
      resolve(answer === 'DELETE EVERYTHING');
    });
  });
};

// 🧹 Drop all tables function
async function dropAllTables() {
  console.log('\n🔥 STEP 1: Dropping ALL tables...\n');
  
  try {
    // Get all table names from database
    const [tables] = await sequelize.query(`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public'
    `);
    
    if (tables.length === 0) {
      console.log('  ℹ️  No tables found, database already empty\n');
      return;
    }
    
    console.log(`  Found ${tables.length} tables to drop:\n`);
    tables.forEach((table, i) => {
      console.log(`    ${i + 1}. ${table.tablename}`);
    });
    console.log('');
    
    // Drop all tables in one go (CASCADE removes dependencies)
    for (const table of tables) {
      await sequelize.query(`DROP TABLE IF EXISTS "${table.tablename}" CASCADE`);
      console.log(`  ✅ Dropped: ${table.tablename}`);
    }
    
    console.log('\n  🎉 All tables dropped successfully!\n');
    
  } catch (error) {
    console.error('  ❌ Error dropping tables:', error.message);
    throw error;
  }
}

// 🏗️  Create fresh schema
async function createFreshSchema() {
  console.log('🏗️  STEP 2: Creating fresh schema from models...\n');
  
  try {
    // Force: true will drop and recreate (but we already dropped, so it just creates)
    await sequelize.sync({ force: true });
    console.log('  ✅ All tables created successfully!\n');
  } catch (error) {
    console.error('  ❌ Error creating schema:', error.message);
    throw error;
  }
}

// 🌱 Seed test data
async function seedTestData() {
  console.log('🌱 STEP 3: Seeding test data...\n');
  
  try {
    // === DEMO DATA CONFIGURATION ===
    const DEMO_PASSWORD = 'Demo@123'; // Same password for all users
    
    const CITIZENS = [
      { name: 'Rajesh Kumar', email: 'rajesh.kumar@demo.com', phone: '+919876543201', carPlate: 'GJ01AB1001', bikePlate: 'GJ01BK2001' },
      { name: 'Priya Sharma', email: 'priya.sharma@demo.com', phone: '+919876543202', carPlate: 'GJ01AB1002', bikePlate: 'GJ01BK2002' },
      { name: 'Amit Patel', email: 'amit.patel@demo.com', phone: '+919876543203', carPlate: 'GJ01AB1003', bikePlate: 'GJ01BK2003' },
      { name: 'Sneha Desai', email: 'sneha.desai@demo.com', phone: '+919876543204', carPlate: 'GJ01AB1004', bikePlate: 'GJ01BK2004' },
      { name: 'Vikram Singh', email: 'vikram.singh@demo.com', phone: '+919876543205', carPlate: 'GJ01AB1005', bikePlate: 'GJ01BK2005' },
      { name: 'Anjali Mehta', email: 'anjali.mehta@demo.com', phone: '+919876543206', carPlate: 'GJ01AB1006', bikePlate: 'GJ01BK2006' },
      { name: 'Rohit Joshi', email: 'rohit.joshi@demo.com', phone: '+919876543207', carPlate: 'GJ01AB1007', bikePlate: 'GJ01BK2007' },
      { name: 'Kavita Shah', email: 'kavita.shah@demo.com', phone: '+919876543208', carPlate: 'GJ01AB1008', bikePlate: 'GJ01BK2008' },
      { name: 'Suresh Reddy', email: 'suresh.reddy@demo.com', phone: '+919876543209', carPlate: 'GJ01AB1009', bikePlate: 'GJ01BK2009' },
      { name: 'Deepa Nair', email: 'deepa.nair@demo.com', phone: '+919876543210', carPlate: 'GJ01AB1010', bikePlate: 'GJ01BK2010' }
    ];
    
    const POLICE = [
      { name: 'Inspector Arjun Rao', email: 'arjun.rao@police.gov.in', phone: '+919876540001', badgeNumber: 'POL001' },
      { name: 'Officer Meera Iyer', email: 'meera.iyer@police.gov.in', phone: '+919876540002', badgeNumber: 'POL002' }
    ];
    
    const ADMINS = [
      { name: 'Admin Suresh Kumar', email: 'suresh@admin.gov.in', phone: '+919876550001' },
      { name: 'Admin Lakshmi Prasad', email: 'lakshmi@admin.gov.in', phone: '+919876550002' }
    ];
    
    const CAR_MODELS = [
      { make: 'Maruti Suzuki', model: 'Swift', year: 2022, color: 'Red' },
      { make: 'Hyundai', model: 'Creta', year: 2023, color: 'White' },
      { make: 'Tata', model: 'Nexon', year: 2022, color: 'Blue' },
      { make: 'Mahindra', model: 'Scorpio', year: 2021, color: 'Black' },
      { make: 'Honda', model: 'City', year: 2023, color: 'Silver' },
      { make: 'Maruti Suzuki', model: 'Baleno', year: 2022, color: 'Grey' },
      { make: 'Hyundai', model: 'Venue', year: 2023, color: 'Orange' },
      { make: 'Kia', model: 'Seltos', year: 2022, color: 'White' },
      { make: 'Toyota', model: 'Innova', year: 2021, color: 'Black' },
      { make: 'Volkswagen', model: 'Polo', year: 2023, color: 'Red' }
    ];
    
    const BIKE_MODELS = [
      { make: 'Hero', model: 'Splendor', year: 2022, color: 'Black' },
      { make: 'Honda', model: 'Activa', year: 2023, color: 'Red' },
      { make: 'Bajaj', model: 'Pulsar', year: 2022, color: 'Blue' },
      { make: 'TVS', model: 'Apache', year: 2023, color: 'White' },
      { make: 'Royal Enfield', model: 'Classic', year: 2022, color: 'Black' },
      { make: 'Yamaha', model: 'FZ', year: 2023, color: 'Red' },
      { make: 'Suzuki', model: 'Gixxer', year: 2022, color: 'Blue' },
      { make: 'KTM', model: 'Duke', year: 2023, color: 'Orange' },
      { make: 'Hero', model: 'Passion', year: 2022, color: 'Grey' },
      { make: 'Honda', model: 'Shine', year: 2023, color: 'Black' }
    ];
    
    // === CREATE USERS ===
    console.log('👥 Creating users...');
    const createdUsers = [];
    
    // NOTE: Do NOT hash password manually - User model has beforeCreate hook that does it
    const plainPassword = DEMO_PASSWORD; // 'Demo@123'
    
    // Create 10 Citizens
    for (let i = 0; i < CITIZENS.length; i++) {
      const citizen = CITIZENS[i];
      const nameParts = citizen.name.split(' ');
      const firstName = nameParts[0];
      const lastName = nameParts.slice(1).join(' ');
      
      const user = await User.create({
        firstName: firstName,
        lastName: lastName,
        email: citizen.email,
        phone: citizen.phone,
        password: plainPassword, // Plain text - model will hash it
        emailVerified: true,
        phoneVerified: true,
        role: 'citizen',
        isActive: true,
        isEmailVerified: true,
        address: `${i + 1}, Demo Street, Ahmedabad`,
        city: 'Ahmedabad',
        state: 'Gujarat',
        pincode: '380001',
        licenseNumber: `GJ-0120${20 + i}-00${1000 + i}`
      });
      
      createdUsers.push({ ...user.toJSON(), type: 'citizen', index: i });
      console.log(`   ✅ ${citizen.name} (${citizen.email})`);
    }
    
    // Create 2 Police Officers
    for (const police of POLICE) {
      const nameParts = police.name.split(' ');
      const firstName = nameParts[0];
      const lastName = nameParts.slice(1).join(' ');
      
      const user = await User.create({
        firstName: firstName,
        lastName: lastName,
        email: police.email,
        phone: police.phone,
        password: plainPassword, // Plain text - model will hash it
        emailVerified: true,
        phoneVerified: true,
        role: 'police',
        badgeNumber: police.badgeNumber,
        department: 'Traffic Control Division',
        assignedArea: 'Ahmedabad City',
        isActive: true,
        isEmailVerified: true,
        address: 'Traffic Police HQ, Ahmedabad',
        city: 'Ahmedabad',
        state: 'Gujarat',
        pincode: '380001'
      });
      
      createdUsers.push({ ...user.toJSON(), type: 'police' });
      console.log(`   ✅ ${police.name} (${police.email})`);
    }
    
    // Create 2 Admins
    for (const admin of ADMINS) {
      const nameParts = admin.name.split(' ');
      const firstName = nameParts[0];
      const lastName = nameParts.slice(1).join(' ');
      
      const user = await User.create({
        firstName: firstName,
        lastName: lastName,
        email: admin.email,
        phone: admin.phone,
        password: plainPassword, // Plain text - model will hash it
        emailVerified: true,
        phoneVerified: true,
        role: 'admin',
        department: 'Traffic Management Authority',
        isActive: true,
        isEmailVerified: true,
        address: 'Admin Office, Ahmedabad',
        city: 'Ahmedabad',
        state: 'Gujarat',
        pincode: '380001'
      });
      
      createdUsers.push({ ...user.toJSON(), type: 'admin' });
      console.log(`   ✅ ${admin.name} (${admin.email})`);
    }
    console.log('');
    
    // === CREATE VEHICLES (20 vehicles: 10 cars + 10 bikes) ===
    console.log('🚗 Creating vehicles (10 cars + 10 bikes)...');
    
    const citizens = createdUsers.filter(u => u.type === 'citizen');
    
    for (let i = 0; i < citizens.length; i++) {
      const citizen = citizens[i];
      const citizenData = CITIZENS[i];
      const carModel = CAR_MODELS[i];
      const bikeModel = BIKE_MODELS[i];
      
      // Create Car
      await Vehicle.create({
        userId: citizen.id,
        registrationNumber: citizenData.carPlate,
        vehicleType: 'car',
        manufacturer: carModel.make,
        model: carModel.model,
        year: carModel.year,
        color: carModel.color,
        isActive: true,
        isVerified: true
      });
      console.log(`   ✅ ${citizenData.carPlate} (${carModel.make} ${carModel.model}) - ${citizenData.name}`);
      
      // Create Bike
      await Vehicle.create({
        userId: citizen.id,
        registrationNumber: citizenData.bikePlate,
        vehicleType: 'motorcycle',
        manufacturer: bikeModel.make,
        model: bikeModel.model,
        year: bikeModel.year,
        color: bikeModel.color,
        isActive: true,
        isVerified: true
      });
      console.log(`   ✅ ${citizenData.bikePlate} (${bikeModel.make} ${bikeModel.model}) - ${citizenData.name}`);
    }
    console.log('');
    
    // === CREATE VIOLATION RULES ===
    console.log('📋 Creating violation rules...');
    
    const violationRules = [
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
    
    for (const ruleData of violationRules) {
      const rule = await ViolationRule.create(ruleData);
      console.log(`   ✅ ${rule.name} (${rule.violationCode}) - ₹${rule.baseFineAmount}`);
    }
    console.log('');
    
    // === CREATE SYSTEM CONFIG ===
    console.log('⚙️  Creating system configuration...');
    
    const systemConfigs = [
      {
        key: 'ai_auto_approve_threshold',
        value: { threshold: 95 },
        description: 'Minimum AI confidence score for auto-approval',
        category: 'ai'
      },
      {
        key: 'payment_grace_period_days',
        value: { days: 30 },
        description: 'Payment grace period before late fee',
        category: 'payment'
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
        description: 'Current AI model version',
        category: 'ai'
      },
      {
        key: 'enable_cloudinary',
        value: { enabled: true },
        description: 'Enable Cloudinary for evidence storage',
        category: 'storage'
      }
    ];
    
    for (const configData of systemConfigs) {
      const config = await SystemConfig.create(configData);
      console.log(`   ✅ ${config.key}`);
    }
    console.log('');
    
  } catch (error) {
    console.error('  ❌ Error seeding data:', error);
    throw error;
  }
}

// 🎯 Main execution
async function main() {
  try {
    // Ask for confirmation
    const confirmed = await askConfirmation();
    
    if (!confirmed) {
      console.log('\n  ❌ Operation cancelled. No changes made.\n');
      process.exit(0);
    }
    
    console.log('\n  ✅ Confirmation received. Starting nuclear reset...\n');
    
    // Connect to database
    await sequelize.authenticate();
    console.log('✅ Connected to database\n');
    
    // Execute reset steps
    await dropAllTables();
    await createFreshSchema();
    await seedTestData();
    
    // Success summary
    console.log('═══════════════════════════════════════════════════════════');
    console.log('');
    console.log('  🎉 DATABASE RESET COMPLETE!');
    console.log('');
    console.log('  ✅ All old data permanently deleted');
    console.log('  ✅ Fresh schema created');
    console.log('  ✅ Test data seeded (10 citizens, 2 police, 2 admins)');
    console.log('');
    console.log('  📊 Summary:');
    console.log('     • 14 Users (10 citizens, 2 police, 2 admins)');
    console.log('     • 20 Vehicles (10 cars, 10 motorcycles)');
    console.log('     • 8 Violation Rules');
    console.log('     • 5 System Configurations');
    console.log('');
    console.log('  📝 Sample Login Credentials (Password: Demo@123):');
    console.log('');
    console.log('  ┌─────────────────────────────────────────────────────────┐');
    console.log('  │  Role     │  Email                                      │');
    console.log('  ├─────────────────────────────────────────────────────────┤');
    console.log('  │  Citizen  │  rajesh.kumar@demo.com                      │');
    console.log('  │  Citizen  │  priya.sharma@demo.com                      │');
    console.log('  │  Citizen  │  amit.patel@demo.com                        │');
    console.log('  │  ...      │  (7 more citizens)                          │');
    console.log('  │  Police   │  arjun.rao@police.gov.in                    │');
    console.log('  │  Police   │  meera.iyer@police.gov.in                   │');
    console.log('  │  Admin    │  suresh@admin.gov.in                        │');
    console.log('  │  Admin    │  lakshmi@admin.gov.in                       │');
    console.log('  └─────────────────────────────────────────────────────────┘');
    console.log('');
    console.log('  🚗 Sample Vehicles (Each citizen has 1 car + 1 bike):');
    console.log('     • GJ01AB1001 (Maruti Suzuki Swift)');
    console.log('     • GJ01BK2001 (Hero Splendor)');
    console.log('     • GJ01AB1002 (Hyundai Creta)');
    console.log('     • GJ01BK2002 (Honda Activa)');
    console.log('     • ... (16 more vehicles)');
    console.log('');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('');
    
  } catch (error) {
    console.error('\n❌ FATAL ERROR:', error.message);
    console.error('\nStack trace:', error.stack);
    process.exit(1);
  } finally {
    await sequelize.close();
    process.exit(0);
  }
}

// Run the script
main();
