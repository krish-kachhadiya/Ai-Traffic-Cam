import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';
import hardReset from './hardResetDemo.js';
import seedDemo from './seedDemoData.js';

const __filename = fileURLToPath(import.meta.url);

/**
 * 🚀 ALL-IN-ONE DEMO SETUP SCRIPT
 * 
 * This script performs complete demo environment setup:
 * 1. Hard reset (wipe everything)
 * 2. Seed demo data (users, vehicles, rules, config)
 * 
 * Perfect for:
 * - Initial demo setup
 * - Demo presentations
 * - Testing after code changes
 * - Clean slate before submissions
 */

async function setupCompleteDemo() {
  console.log('\n');
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║                                                           ║');
  console.log('║       🚀 COMPLETE DEMO SETUP - PRODUCTION GRADE 🚀        ║');
  console.log('║                                                           ║');
  console.log('║   This will:                                              ║');
  console.log('║   1. Wipe ALL existing data                               ║');
  console.log('║   2. Create fresh demo environment                        ║');
  console.log('║   3. Enable demo mode                                     ║');
  console.log('║                                                           ║');
  console.log('╚═══════════════════════════════════════════════════════════╝');
  console.log('\n');
  
  logger.warn('⚠️  THIS WILL DELETE ALL EXISTING DATA!');
  logger.info('⏳ Starting in 5 seconds... Press Ctrl+C to cancel');
  
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  try {
    // Step 1: Hard Reset
    console.log('\n┌───────────────────────────────────────────────────────────┐');
    console.log('│ PHASE 1: HARD RESET                                      │');
    console.log('└───────────────────────────────────────────────────────────┘\n');
    
    logger.info('🔥 Initiating hard reset...');
    await hardReset();
    
    // Wait a bit for database cleanup to complete
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Step 2: Seed Demo Data
    console.log('\n┌───────────────────────────────────────────────────────────┐');
    console.log('│ PHASE 2: SEED DEMO DATA                                  │');
    console.log('└───────────────────────────────────────────────────────────┘\n');
    
    logger.info('🌱 Seeding demo data...');
    await seedDemo();
    
    // Success message
    console.log('\n');
    console.log('╔═══════════════════════════════════════════════════════════╗');
    console.log('║                                                           ║');
    console.log('║         ✅ COMPLETE DEMO SETUP SUCCESSFUL ✅              ║');
    console.log('║                                                           ║');
    console.log('║   Your demo system is ready!                              ║');
    console.log('║                                                           ║');
    console.log('║   📊 Statistics:                                          ║');
    console.log('║      • 10 Citizens (with 2 vehicles each)                 ║');
    console.log('║      • 2 Police Officers                                  ║');
    console.log('║      • 2 Administrators                                   ║');
    console.log('║      • 20 Vehicles (10 cars + 10 bikes)                   ║');
    console.log('║      • 5 Violation Rules                                  ║');
    console.log('║      • Demo Mode: ENABLED                                 ║');
    console.log('║                                                           ║');
    console.log('║   🔑 Login Credentials:                                   ║');
    console.log('║      Password (all users): Demo@123                       ║');
    console.log('║                                                           ║');
    console.log('║   👤 Sample Citizens:                                     ║');
    console.log('║      • rajesh.kumar@demo.com                              ║');
    console.log('║      • priya.sharma@demo.com                              ║');
    console.log('║      • amit.patel@demo.com                                ║');
    console.log('║                                                           ║');
    console.log('║   👮 Police Officers:                                     ║');
    console.log('║      • arjun.rao@police.gov.in                            ║');
    console.log('║      • meera.iyer@police.gov.in                           ║');
    console.log('║                                                           ║');
    console.log('║   🛡  Administrators:                                     ║');
    console.log('║      • suresh@admin.gov.in                                ║');
    console.log('║      • lakshmi@admin.gov.in                               ║');
    console.log('║                                                           ║');
    console.log('║   🎬 Next Steps:                                          ║');
    console.log('║      1. Start the backend: npm run dev                    ║');
    console.log('║      2. Start the AI service: (in ai-service dir)         ║');
    console.log('║         python -m uvicorn main:app --reload               ║');
    console.log('║      3. Start the frontend: (in frontend dir)             ║');
    console.log('║         npm run dev                                       ║');
    console.log('║      4. Login and upload demo videos!                     ║');
    console.log('║                                                           ║');
    console.log('╚═══════════════════════════════════════════════════════════╝');
    console.log('\n');
    
  } catch (error) {
    console.log('\n');
    console.log('╔═══════════════════════════════════════════════════════════╗');
    console.log('║                                                           ║');
    console.log('║              ❌ DEMO SETUP FAILED ❌                      ║');
    console.log('║                                                           ║');
    console.log('╚═══════════════════════════════════════════════════════════╝');
    console.log('\n');
    logger.error('❌ Demo setup failed:', error);
    throw error;
  }
}

// Execute if run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  setupCompleteDemo().catch(error => {
    logger.error('Fatal error:', error);
    process.exit(1);
  });
}

export default setupCompleteDemo;
