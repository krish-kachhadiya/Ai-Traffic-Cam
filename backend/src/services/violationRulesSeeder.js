/**
 * Violation Rules Seeder
 * Auto-creates default violation rules if the database is empty
 */

import { ViolationRule } from '../models/SystemConfig.js';

const DEFAULT_VIOLATION_RULES = [
  {
    violationType: 'red_light',
    violationCode: 'RLJ001',
    name: 'Red Light Jump',
    description: 'Vehicle crossing intersection after traffic light has turned red',
    baseFineAmount: 1000.00,
    repeatOffenderMultiplier: 2.0,
    maxFineAmount: 5000.00,
    gracePeriodDays: 30,
    lateFeePenalty: 200.00,
    pointsDeduction: 2,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 80.0
  },
  {
    violationType: 'speed_violation',
    violationCode: 'SPD001',
    name: 'Over Speeding',
    description: 'Vehicle exceeding speed limit',
    baseFineAmount: 500.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 2000.00,
    gracePeriodDays: 30,
    lateFeePenalty: 100.00,
    pointsDeduction: 1,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 85.0
  },
  {
    violationType: 'no_helmet',
    violationCode: 'HLM001',
    name: 'No Helmet',
    description: 'Motorcycle rider not wearing helmet',
    baseFineAmount: 300.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 1000.00,
    gracePeriodDays: 15,
    lateFeePenalty: 50.00,
    pointsDeduction: 1,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 75.0
  },
  {
    violationType: 'no_seatbelt',
    violationCode: 'SBT001',
    name: 'No Seatbelt',
    description: 'Vehicle occupant not wearing seatbelt',
    baseFineAmount: 400.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 1200.00,
    gracePeriodDays: 15,
    lateFeePenalty: 75.00,
    pointsDeduction: 1,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 70.0
  },
  {
    violationType: 'wrong_way',
    violationCode: 'WWY001',
    name: 'Wrong Way',
    description: 'Vehicle driving in wrong direction',
    baseFineAmount: 800.00,
    repeatOffenderMultiplier: 2.0,
    maxFineAmount: 3000.00,
    gracePeriodDays: 30,
    lateFeePenalty: 150.00,
    pointsDeduction: 2,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 85.0
  },
  {
    violationType: 'triple_riding',
    violationCode: 'TRI001',
    name: 'Triple Riding',
    description: 'More than two people on a two-wheeler',
    baseFineAmount: 500.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 1500.00,
    gracePeriodDays: 30,
    lateFeePenalty: 100.00,
    pointsDeduction: 1,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 80.0
  }
];

/**
 * Seeds default violation rules if the database is empty
 * @returns {Promise<boolean>} true if seeding was performed, false if rules already exist
 */
export const seedViolationRules = async () => {
  try {
    console.log('🌱 Checking violation rules for seeding...');
    
    // Check if any violation rules exist
    const existingRulesCount = await ViolationRule.count();
    
    if (existingRulesCount > 0) {
      console.log(`✅ Violation rules already exist (${existingRulesCount} rules found)`);
      return false;
    }
    
    console.log('🌱 No violation rules found. Seeding default rules...');
    
    // Create all default rules
    const createdRules = await ViolationRule.bulkCreate(DEFAULT_VIOLATION_RULES, {
      validate: true,
      returning: true
    });
    
    console.log(`✅ Successfully seeded ${createdRules.length} violation rules:`);
    createdRules.forEach(rule => {
      console.log(`   - ${rule.name} (${rule.violationType}) - ₹${rule.baseFineAmount}`);
    });
    
    return true;
    
  } catch (error) {
    console.error('❌ Error seeding violation rules:', error.message);
    throw error;
  }
};

/**
 * Gets all active violation rules for AI processing
 * @returns {Promise<Array>} Array of active violation rules
 */
export const getActiveRulesForAI = async () => {
  try {
    const rules = await ViolationRule.findAll({
      where: {
        isActive: true,
        aiDetectionEnabled: true
      },
      attributes: [
        'violationType',
        'violationCode',
        'name',
        'minConfidenceThreshold',
        'baseFineAmount'
      ],
      order: [['violationType', 'ASC']]
    });
    
    return rules.map(rule => rule.toJSON());
  } catch (error) {
    console.error('❌ Error fetching active rules for AI:', error.message);
    throw error;
  }
};

export default {
  seedViolationRules,
  getActiveRulesForAI,
  DEFAULT_VIOLATION_RULES
};