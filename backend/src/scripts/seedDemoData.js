import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import sequelize from '../config/database.js';
import { syncDatabase } from '../config/database.js';
import logger from '../utils/logger.js';
import models from '../models/index.js';

const { User, Vehicle, ViolationRule, SystemConfig } = models;

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * 🎯 PRODUCTION-GRADE DEMO DATA SEED
 * 
 * This creates a realistic demo environment with:
 * - 10 Citizens (each with 1 car + 1 bike)
 * - 2 Police Officers
 * - 2 Admins
 * - Predefined Indian license plates (matched to DB)
 * - Violation rules with realistic fines
 * - Demo mode configuration
 */

// 👥 DEMO USERS CONFIGURATION
const DEMO_PASSWORD = 'Demo@123'; // Same password for all demo users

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

// 🚗 VEHICLE MODELS (For realistic data)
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

// 💰 VIOLATION RULES (Realistic Indian fines)
const VIOLATION_RULES = [
  {
    violationType: 'speed_violation',
    violationCode: 'SPD001',
    name: 'Over-Speeding',
    description: 'Exceeding speed limit in restricted zones',
    baseFineAmount: 2000.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 5000.00,
    gracePeriodDays: 30,
    lateFeePercentage: 10,
    pointsDeduction: 2,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 78
  },
  {
    violationType: 'no_helmet',
    violationCode: 'HLM001',
    name: 'No Helmet',
    description: 'Riding two-wheeler without helmet',
    baseFineAmount: 1000.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 3000.00,
    gracePeriodDays: 30,
    lateFeePercentage: 10,
    pointsDeduction: 1,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 80
  },
  {
    violationType: 'red_light',
    violationCode: 'RLT001',
    name: 'Red Light Jump',
    description: 'Crossing signal during red light',
    baseFineAmount: 1500.00,
    repeatOffenderMultiplier: 2.0,
    maxFineAmount: 5000.00,
    gracePeriodDays: 30,
    lateFeePercentage: 10,
    pointsDeduction: 3,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 82
  },
  {
    violationType: 'no_seatbelt',
    violationCode: 'SBT001',
    name: 'No Seatbelt',
    description: 'Driving without seatbelt',
    baseFineAmount: 1000.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 2500.00,
    gracePeriodDays: 30,
    lateFeePercentage: 10,
    pointsDeduction: 1,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 75
  },
  {
    violationType: 'wrong_lane',
    violationCode: 'LNE001',
    name: 'Wrong Lane Driving',
    description: 'Driving in wrong lane or lane violation',
    baseFineAmount: 1200.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 3000.00,
    gracePeriodDays: 30,
    lateFeePercentage: 10,
    pointsDeduction: 2,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 78
  }
];

// ⚙️ SYSTEM CONFIGURATION
const SYSTEM_CONFIGS = [
  {
    key: 'demoMode',
    value: { enabled: true },
    description: 'Enable demo mode with controlled plate selection',
    category: 'demo',
    isEditable: true
  },
  {
    key: 'enableCloudinary',
    value: { enabled: false },
    description: 'Disable Cloudinary for local demo',
    category: 'storage',
    isEditable: true
  },
  {
    key: 'autoApproveViolations',
    value: { enabled: false },
    description: 'Require police approval for violations',
    category: 'workflow',
    isEditable: true
  },
  {
    key: 'maxViolationsPerVideo',
    value: { max: 5, min: 3 },
    description: 'Random violations per video (3-5)',
    category: 'demo',
    isEditable: true
  }
];

async function hashPassword(password) {
  return await bcrypt.hash(password, 10);
}

async function createUsers() {
  logger.info('\n👥 Creating demo users...');
  const createdUsers = [];
  
  // Hash password once for all users
  const hashedPassword = await hashPassword(DEMO_PASSWORD);
  
  // Create Citizens
  for (let i = 0; i < CITIZENS.length; i++) {
    const citizen = CITIZENS[i];
    const nameParts = citizen.name.split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(' ');
    
    const [user, created] = await User.findOrCreate({
      where: { email: citizen.email },
      defaults: {
        firstName: firstName,
        lastName: lastName,
        email: citizen.email,
        phone: citizen.phone,
        password: hashedPassword,
        emailVerified: true,
        phoneVerified: true,
        role: 'citizen',
        isActive: true,
        isEmailVerified: true
      }
    });
    
    createdUsers.push({ ...user.toJSON(), type: 'citizen', index: i });
    logger.info(`  ${created ? '✅ Created' : '⏩ Exists'} citizen: ${citizen.name} (${citizen.email})`);
  }
  
  // Create Police
  for (let i = 0; i < POLICE.length; i++) {
    const police = POLICE[i];
    const nameParts = police.name.split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(' ');
    
    const [user, created] = await User.findOrCreate({
      where: { email: police.email },
      defaults: {
        firstName: firstName,
        lastName: lastName,
        email: police.email,
        phone: police.phone,
        password: hashedPassword,
        emailVerified: true,
        phoneVerified: true,
        role: 'police',
        badgeNumber: police.badgeNumber,
        isActive: true,
        isEmailVerified: true
      }
    });
    
    createdUsers.push({ ...user.toJSON(), type: 'police' });
    logger.info(`  ${created ? '✅ Created' : '⏩ Exists'} police: ${police.name} (${police.email})`);
  }
  
  // Create Admins
  for (const admin of ADMINS) {
    const nameParts = admin.name.split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(' ');
    
    const [user, created] = await User.findOrCreate({
      where: { email: admin.email },
      defaults: {
        firstName: firstName,
        lastName: lastName,
        email: admin.email,
        phone: admin.phone,
        password: hashedPassword,
        emailVerified: true,
        phoneVerified: true,
        role: 'admin',
        isActive: true,
        isEmailVerified: true
      }
    });
    
    createdUsers.push({ ...user.toJSON(), type: 'admin' });
    logger.info(`  ${created ? '✅ Created' : '⏩ Exists'} admin: ${admin.name} (${admin.email})`);
  }
  
  return createdUsers;
}

async function createVehicles(users) {
  logger.info('\n🚗 Creating demo vehicles...');
  const vehicles = [];
  
  // Create vehicles for citizens only
  const citizens = users.filter(u => u.type === 'citizen');
  
  for (let i = 0; i < citizens.length; i++) {
    const citizen = citizens[i];
    const citizenData = CITIZENS[i];
    const carModel = CAR_MODELS[i];
    const bikeModel = BIKE_MODELS[i];
    
    // Create Car
    const [car, carCreated] = await Vehicle.findOrCreate({
      where: { registrationNumber: citizenData.carPlate },
      defaults: {
        userId: citizen.id,
        registrationNumber: citizenData.carPlate,
        vehicleType: 'car',
        make: carModel.make,
        model: carModel.model,
        year: carModel.year,
        color: carModel.color,
        isActive: true
      }
    });
    vehicles.push(car.toJSON());
    logger.info(`  ${carCreated ? '✅ Created' : '⏩ Exists'} car: ${citizenData.carPlate} (${carModel.make} ${carModel.model})`);
    
    // Create Bike
    const [bike, bikeCreated] = await Vehicle.findOrCreate({
      where: { registrationNumber: citizenData.bikePlate },
      defaults: {
        userId: citizen.id,
        registrationNumber: citizenData.bikePlate,
        vehicleType: 'motorcycle',
        make: bikeModel.make,
        model: bikeModel.model,
        year: bikeModel.year,
        color: bikeModel.color,
        isActive: true
      }
    });
    vehicles.push(bike.toJSON());
    logger.info(`  ${bikeCreated ? '✅ Created' : '⏩ Exists'} bike: ${citizenData.bikePlate} (${bikeModel.make} ${bikeModel.model})`);
  }
  
  return vehicles;
}

async function createViolationRules() {
  logger.info('\n💰 Creating violation rules...');
  
  for (const rule of VIOLATION_RULES) {
    const [record, created] = await ViolationRule.findOrCreate({
      where: { violationType: rule.violationType },
      defaults: rule
    });
    if (created) {
      logger.info(`  ✅ Created rule: ${rule.name} (₹${rule.baseFineAmount})`);
    } else {
      logger.info(`  ⏩ Rule exists: ${rule.name}`);
    }
  }
}

async function createSystemConfigs() {
  logger.info('\n⚙️  Creating system configurations...');
  
  for (const config of SYSTEM_CONFIGS) {
    const [record, created] = await SystemConfig.findOrCreate({
      where: { key: config.key },
      defaults: config
    });
    if (created) {
      logger.info(`  ✅ Created config: ${config.key}`);
    } else {
      // Update existing config to enable demo mode
      if (config.key === 'demoMode') {
        await record.update({ value: config.value });
        logger.info(`  🔄 Updated config: ${config.key}`);
      } else {
        logger.info(`  ⏩ Config exists: ${config.key}`);
      }
    }
  }
}

async function seedDemo() {
  console.log('\n');
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║                                                           ║');
  console.log('║           🎯 DEMO DATA SEED - PRODUCTION GRADE 🎯         ║');
  console.log('║                                                           ║');
  console.log('╚═══════════════════════════════════════════════════════════╝');
  console.log('\n');
  
  try {
    // Connect to database
    logger.info('📊 Connecting to database...');
    await sequelize.authenticate();
    logger.info('✅ Database connected');
    
    // Sync database models
    logger.info('🔄 Synchronizing database models...');
    await syncDatabase(false);
    logger.info('✅ Database synchronized');
    
    // Seed data
    logger.info('\n🌱 Starting data seed...');
    
    const users = await createUsers();
    const vehicles = await createVehicles(users);
    await createViolationRules();
    await createSystemConfigs();
    
    console.log('\n');
    console.log('╔═══════════════════════════════════════════════════════════╗');
    console.log('║                                                           ║');
    console.log('║              ✅ DEMO DATA SEED COMPLETE ✅                ║');
    console.log('║                                                           ║');
    console.log('╚═══════════════════════════════════════════════════════════╝');
    console.log('\n');
    
    // Print summary
    console.log('📊 DEMO SYSTEM SUMMARY:');
    console.log('══════════════════════════════════════════════════════════\n');
    
    console.log('👥 USERS:');
    console.log(`   • Citizens: 10`);
    console.log(`   • Police: 2`);
    console.log(`   • Admins: 2`);
    console.log(`   • Total: ${users.length}\n`);
    
    console.log('🚗 VEHICLES:');
    console.log(`   • Cars: 10 (GJ01AB1001 - GJ01AB1010)`);
    console.log(`   • Bikes: 10 (GJ01BK2001 - GJ01BK2010)`);
    console.log(`   • Total: ${vehicles.length}\n`);
    
    console.log('💰 VIOLATION RULES:');
    VIOLATION_RULES.forEach(rule => {
      console.log(`   • ${rule.name}: ₹${rule.baseFineAmount}`);
    });
    console.log('\n');
    
    console.log('🔑 LOGIN CREDENTIALS:');
    console.log(`   • Password (All users): ${DEMO_PASSWORD}\n`);
    
    console.log('👤 CITIZENS:');
    CITIZENS.forEach((c, i) => {
      console.log(`   ${i + 1}. ${c.email}`);
      console.log(`      Car: ${c.carPlate} | Bike: ${c.bikePlate}`);
    });
    console.log('\n');
    
    console.log('👮 POLICE:');
    POLICE.forEach((p, i) => {
      console.log(`   ${i + 1}. ${p.email} (Badge: ${p.badgeNumber})`);
    });
    console.log('\n');
    
    console.log('🛡  ADMINS:');
    ADMINS.forEach((a, i) => {
      console.log(`   ${i + 1}. ${a.email}`);
    });
    console.log('\n');
    
    console.log('⚙️  DEMO MODE: ENABLED');
    console.log('   • Controlled plate selection active');
    console.log('   • 3-5 violations per video');
    console.log('   • Smart vehicle type matching\n');
    
    console.log('══════════════════════════════════════════════════════════\n');
    console.log('🎬 NEXT STEP: Upload demo videos to test system\n');
    
  } catch (error) {
    logger.error('❌ Demo seed failed:', error);
    throw error;
  } finally {
    await sequelize.close();
    process.exit(0);
  }
}

// Execute if run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDemo().catch(error => {
    logger.error('Fatal error:', error);
    process.exit(1);
  });
}

export default seedDemo;
