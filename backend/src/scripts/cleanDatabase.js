#!/usr/bin/env node

/**
 * COMPLETE DATABASE CLEANUP AND BASE DATA INITIALIZATION
 * 
 * This script ensures ONE clean database state with NO hidden data:
 * 1. Drops and recreates ALL tables (complete cleanup)
 * 2. Inserts ONLY real base data that UI can see
 * 3. NO auto-seeding, NO hidden data, NO duplicates
 * 
 * Usage: node src/scripts/cleanDatabase.js
 */

import sequelize from '../config/database.js';
import { User, SystemConfig, ViolationRule, TrafficVideo, Violation, Dispute, Payment, Vehicle, AuditLog } from '../models/index.js';
import bcrypt from 'bcryptjs';
import logger from '../utils/logger.js';

/**
 * STEP 1: COMPLETE DATABASE CLEANUP
 * Drops and recreates ALL tables to ensure zero existing data
 */
async function cleanDatabase() {
    logger.info('🧹 STEP 1: Complete Database Cleanup');
    
    try {
        // Force sync with drop - this recreates all tables from scratch
        await sequelize.sync({ force: true });
        logger.info('✅ All tables dropped and recreated successfully');
        
        // Verify tables are empty
        const userCount = await User.count();
        const ruleCount = await ViolationRule.count();
        const violationCount = await Violation.count();
        
        logger.info(`📊 Database state after cleanup:`);
        logger.info(`   Users: ${userCount}`);
        logger.info(`   Violation Rules: ${ruleCount}`);
        logger.info(`   Violations: ${violationCount}`);
        
        if (userCount === 0 && ruleCount === 0 && violationCount === 0) {
            logger.info('✅ Database completely clean - zero rows in all tables');
        } else {
            throw new Error('Database cleanup failed - tables still contain data');
        }
    } catch (error) {
        logger.error('❌ Database cleanup failed:', error.message);
        throw error;
    }
}

/**
 * STEP 2: INSERT REAL BASE DATA ONLY
 * Creates only the essential data that UI must show
 */
async function insertBaseData() {
    logger.info('📝 STEP 2: Inserting Real Base Data');
    
    try {
        // Create 3 real users that MUST appear in Admin → Manage Users
        const hashedPassword = await bcrypt.hash('password123', 10);
        
        const users = await User.bulkCreate([
            {
                email: 'admin@trafficcam.com',
                password: hashedPassword,
                firstName: 'System',
                lastName: 'Administrator',
                phone: '+91-9876543210',
                role: 'admin',
                isActive: true,
                isEmailVerified: true
            },
            {
                email: 'police@trafficcam.com',
                password: hashedPassword,
                firstName: 'Traffic',
                lastName: 'Police',
                phone: '+91-9876543211',
                role: 'police',
                department: 'Mumbai Traffic Police',
                badgeNumber: 'TP001',
                assignedArea: 'Zone 1 - Mumbai Central',
                isActive: true,
                isEmailVerified: true
            },
            {
                email: 'citizen@trafficcam.com',
                password: hashedPassword,
                firstName: 'Test',
                lastName: 'Citizen',
                phone: '+91-9876543212',
                role: 'citizen',
                isActive: true,
                isEmailVerified: true
            }
        ]);
        
        logger.info(`✅ Created ${users.length} real users:`);
        users.forEach(user => {
            logger.info(`   ${user.role}: ${user.email}`);
        });
        
        // Create 6 default violation rules that MUST appear in Admin → Violation Rules
        const violationRules = await ViolationRule.bulkCreate([
            {
                violationType: 'red_light',
                violationCode: 'TRC001',
                name: 'Red Light Violation',
                description: 'Vehicle crossed red traffic signal',
                baseFineAmount: 5000.00,
                maxFineAmount: 10000.00,
                gracePeriodDays: 15,
                pointsDeduction: 4,
                isActive: true,
                aiDetectionEnabled: true,
                minConfidenceThreshold: 85.0
            },
            {
                violationType: 'speed_violation',
                violationCode: 'TRC002',
                name: 'Speed Limit Violation',
                description: 'Vehicle exceeded speed limit',
                baseFineAmount: 2000.00,
                maxFineAmount: 5000.00,
                gracePeriodDays: 30,
                pointsDeduction: 2,
                isActive: true,
                aiDetectionEnabled: true,
                minConfidenceThreshold: 80.0
            },
            {
                violationType: 'no_helmet',
                violationCode: 'TRC003',
                name: 'No Helmet Violation',
                description: 'Two-wheeler rider without helmet',
                baseFineAmount: 1000.00,
                maxFineAmount: 2000.00,
                gracePeriodDays: 30,
                pointsDeduction: 1,
                isActive: true,
                aiDetectionEnabled: true,
                minConfidenceThreshold: 75.0
            },
            {
                violationType: 'no_seatbelt',
                violationCode: 'TRC004',
                name: 'No Seatbelt Violation',
                description: 'Car occupant not wearing seatbelt',
                baseFineAmount: 1000.00,
                maxFineAmount: 2000.00,
                gracePeriodDays: 30,
                pointsDeduction: 1,
                isActive: true,
                aiDetectionEnabled: true,
                minConfidenceThreshold: 70.0
            },
            {
                violationType: 'wrong_way',
                violationCode: 'TRC005',
                name: 'Wrong Way Driving',
                description: 'Vehicle driving in wrong direction',
                baseFineAmount: 3000.00,
                maxFineAmount: 6000.00,
                gracePeriodDays: 15,
                pointsDeduction: 3,
                isActive: true,
                aiDetectionEnabled: true,
                minConfidenceThreshold: 80.0
            },
            {
                violationType: 'triple_riding',
                violationCode: 'TRC006',
                name: 'Triple Riding Violation',
                description: 'More than 2 people on two-wheeler',
                baseFineAmount: 500.00,
                maxFineAmount: 1000.00,
                gracePeriodDays: 30,
                pointsDeduction: 1,
                isActive: true,
                aiDetectionEnabled: true,
                minConfidenceThreshold: 75.0
            }
        ]);
        
        logger.info(`✅ Created ${violationRules.length} violation rules:`);
        violationRules.forEach(rule => {
            logger.info(`   ${rule.violationType}: ${rule.name} (AI: ${rule.minConfidenceThreshold}%)`);
        });
        
        // Create essential system config
        await SystemConfig.create({
            key: 'ai_detection_enabled',
            value: { enabled: true, version: '1.0.0' },
            description: 'Global AI detection system configuration',
            category: 'ai',
            isEditable: true
        });
        
        logger.info('✅ Created essential system configuration');
        
    } catch (error) {
        logger.error('❌ Base data insertion failed:', error.message);
        throw error;
    }
}

/**
 * STEP 3: VERIFY DATABASE STATE
 * Ensures database contains exactly what we expect
 */
async function verifyDatabaseState() {
    logger.info('🔍 STEP 3: Verifying Database State');
    
    try {
        const userCount = await User.count();
        const ruleCount = await ViolationRule.count();
        const configCount = await SystemConfig.count();
        
        // Get user breakdown by role
        const adminCount = await User.count({ where: { role: 'admin' } });
        const policeCount = await User.count({ where: { role: 'police' } });
        const citizenCount = await User.count({ where: { role: 'citizen' } });
        
        // Get all violation rule types
        const ruleTypes = await ViolationRule.findAll({
            attributes: ['violationType', 'name', 'minConfidenceThreshold'],
            order: [['violationType', 'ASC']]
        });
        
        logger.info('📊 FINAL DATABASE STATE:');
        logger.info(`   Total Users: ${userCount}`);
        logger.info(`     - Admins: ${adminCount}`);
        logger.info(`     - Police: ${policeCount}`);
        logger.info(`     - Citizens: ${citizenCount}`);
        logger.info(`   Total Violation Rules: ${ruleCount}`);
        logger.info(`   Total System Configs: ${configCount}`);
        
        logger.info('📋 Violation Rules in Database:');
        ruleTypes.forEach(rule => {
            logger.info(`     ${rule.violationType}: ${rule.name} (${rule.minConfidenceThreshold}%)`);
        });
        
        // Verify expected counts
        if (userCount === 3 && adminCount === 1 && policeCount === 1 && citizenCount === 1) {
            logger.info('✅ User data correct');
        } else {
            throw new Error(`User data incorrect. Expected: 3 total (1 admin, 1 police, 1 citizen). Got: ${userCount} total`);
        }
        
        if (ruleCount === 6) {
            logger.info('✅ Violation rules correct');
        } else {
            throw new Error(`Violation rules incorrect. Expected: 6. Got: ${ruleCount}`);
        }
        
        logger.info('🎉 DATABASE STATE VERIFIED - ALL DATA VISIBLE TO UI');
        
    } catch (error) {
        logger.error('❌ Database state verification failed:', error.message);
        throw error;
    }
}

/**
 * MAIN EXECUTION
 */
async function main() {
    logger.info('🚀 STARTING COMPLETE DATABASE RESET');
    logger.info('📋 Objectives:');
    logger.info('   ✓ Remove ALL existing data');
    logger.info('   ✓ Insert ONLY real base data');
    logger.info('   ✓ Ensure UI shows actual database state');
    logger.info('   ✓ NO hidden data, NO auto-seeding, NO duplicates');
    logger.info('');
    
    try {
        await cleanDatabase();
        await insertBaseData();
        await verifyDatabaseState();
        
        logger.info('');
        logger.info('🎉 DATABASE RESET COMPLETE!');
        logger.info('');
        logger.info('💡 What you can do now:');
        logger.info('   1. Check Admin → Manage Users (should show 3 users)');
        logger.info('   2. Check Admin → Violation Rules (should show 6 rules)');
        logger.info('   3. All data visible in UI = actual database data');
        logger.info('   4. NO hidden seeding, NO fake data');
        logger.info('');
        logger.info('🔐 Login Credentials:');
        logger.info('   Admin: admin@trafficcam.com / password123');
        logger.info('   Police: police@trafficcam.com / password123');
        logger.info('   Citizen: citizen@trafficcam.com / password123');
        
    } catch (error) {
        logger.error('❌ Database reset failed:', error.message);
        process.exit(1);
    }
    
    process.exit(0);
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
    main().catch(error => {
        console.error('Fatal error:', error);
        process.exit(1);
    });
}

export { cleanDatabase, insertBaseData, verifyDatabaseState };