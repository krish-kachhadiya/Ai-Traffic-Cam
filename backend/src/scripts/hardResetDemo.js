import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs/promises';
import sequelize from '../config/database.js';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * 🔥 HARD RESET SCRIPT
 * 
 * WARNING: This script will:
 * - Drop ALL database tables
 * - Delete ALL uploaded files
 * - Clear ALL logs
 * - Reset system to ZERO state
 * 
 * Use ONLY for demo preparation!
 */

const UPLOAD_FOLDERS = [
  'uploads/videos',
  'uploads/frames',
  'uploads/evidence',
  'uploads/profiles',
  'uploads/documents'
];

const LOG_FOLDERS = [
  'logs'
];

async function deleteFolder(folderPath) {
  const absolutePath = join(__dirname, '../../', folderPath);
  try {
    await fs.rm(absolutePath, { recursive: true, force: true });
    logger.info(`🗑️  Deleted: ${folderPath}`);
    
    // Recreate empty folder
    await fs.mkdir(absolutePath, { recursive: true });
    logger.info(`📁 Recreated: ${folderPath}`);
  } catch (error) {
    logger.warn(`⚠️  Could not delete ${folderPath}:`, error.message);
  }
}

async function cleanAIServiceFiles() {
  const aiServicePaths = [
    '../../../ai-service/data/evidence',
    '../../../ai-service/uploads/evidence',
    '../../../ai-service/temp',
    '../../../ai-service/logs'
  ];
  
  for (const relativePath of aiServicePaths) {
    const absolutePath = join(__dirname, relativePath);
    try {
      await fs.rm(absolutePath, { recursive: true, force: true });
      await fs.mkdir(absolutePath, { recursive: true });
      logger.info(`🗑️  Cleaned AI Service: ${relativePath}`);
    } catch (error) {
      logger.warn(`⚠️  Could not clean ${relativePath}:`, error.message);
    }
  }
}

async function dropAllTables() {
  try {
    logger.info('🔥 Dropping ALL database tables...');
    
    // Drop tables in correct order (respecting foreign keys)
    const tables = [
      'payments',
      'disputes',
      'violations',
      'traffic_videos',
      'vehicles',
      'otps',
      'notifications',
      'audit_logs',
      'users',
      'violation_rules',
      'system_configs'
    ];
    
    // Disable foreign key checks temporarily
    await sequelize.query('SET CONSTRAINTS ALL DEFERRED;');
    
    for (const table of tables) {
      try {
        await sequelize.query(`DROP TABLE IF EXISTS "${table}" CASCADE;`);
        logger.info(`  ✅ Dropped table: ${table}`);
      } catch (error) {
        logger.warn(`  ⚠️  Could not drop ${table}:`, error.message);
      }
    }
    
    // Drop ENUM types
    const enumTypes = [
      'enum_users_role',
      'enum_violations_status',
      'enum_violations_violation_type',
      'enum_traffic_videos_processing_status',
      'enum_disputes_status',
      'enum_payments_payment_status',
      'enum_payments_payment_method',
      'enum_vehicles_vehicle_type',
      'enum_audit_logs_severity',
      'enum_notifications_type',
      'enum_otps_purpose'
    ];
    
    for (const enumType of enumTypes) {
      try {
        await sequelize.query(`DROP TYPE IF EXISTS "${enumType}" CASCADE;`);
        logger.info(`  ✅ Dropped enum: ${enumType}`);
      } catch (error) {
        // Ignore errors for enums that don't exist
      }
    }
    
    logger.info('✅ All tables dropped successfully');
  } catch (error) {
    logger.error('❌ Error dropping tables:', error);
    throw error;
  }
}

async function hardReset() {
  console.log('\n');
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║                                                           ║');
  console.log('║           🔥 HARD RESET - DEMO PREPARATION 🔥             ║');
  console.log('║                                                           ║');
  console.log('╚═══════════════════════════════════════════════════════════╝');
  console.log('\n');
  
  logger.warn('⚠️  HARD RESET INITIATED - THIS WILL DELETE EVERYTHING!');
  logger.info('⏳ Starting in 3 seconds...');
  
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  try {
    // Step 1: Drop all database tables
    logger.info('\n📊 STEP 1: Dropping database tables...');
    await dropAllTables();
    
    // Step 2: Delete backend upload folders
    logger.info('\n📂 STEP 2: Cleaning backend upload folders...');
    for (const folder of UPLOAD_FOLDERS) {
      await deleteFolder(folder);
    }
    
    // Step 3: Clean logs
    logger.info('\n📝 STEP 3: Cleaning log files...');
    for (const folder of LOG_FOLDERS) {
      await deleteFolder(folder);
    }
    
    // Step 4: Clean AI service files
    logger.info('\n🤖 STEP 4: Cleaning AI service data...');
    await cleanAIServiceFiles();
    
    console.log('\n');
    console.log('╔═══════════════════════════════════════════════════════════╗');
    console.log('║                                                           ║');
    console.log('║              ✅ HARD RESET COMPLETE ✅                    ║');
    console.log('║                                                           ║');
    console.log('║   System is now at ZERO state                             ║');
    console.log('║   Ready for demo data seed                                ║');
    console.log('║                                                           ║');
    console.log('║   Next step: npm run seed:demo                            ║');
    console.log('║                                                           ║');
    console.log('╚═══════════════════════════════════════════════════════════╝');
    console.log('\n');
    
  } catch (error) {
    logger.error('❌ Hard reset failed:', error);
    throw error;
  } finally {
    await sequelize.close();
    process.exit(0);
  }
}

// Execute if run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  hardReset().catch(error => {
    logger.error('Fatal error:', error);
    process.exit(1);
  });
}

export default hardReset;
