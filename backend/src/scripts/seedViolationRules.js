// Seed script to populate violation rules in the database
import sequelize from '../config/database.js';
import { ViolationRule } from '../models/index.js';

const violationRules = [
  {
    violationType: 'red_light',
    violationCode: 'MV-RL-001',
    name: 'Red Light Violation',
    description: 'Vehicle crossed the stop line while the traffic signal was red',
    baseFineAmount: 5000.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 10000.00,
    gracePeriodDays: 30,
    lateFeePenalty: 500.00,
    pointsDeduction: 4,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 75.0
  },
  {
    violationType: 'speed_violation',
    violationCode: 'MV-SP-001',
    name: 'Speed Violation',
    description: 'Vehicle exceeded the posted speed limit',
    baseFineAmount: 2000.00,
    repeatOffenderMultiplier: 2.0,
    maxFineAmount: 10000.00,
    gracePeriodDays: 30,
    lateFeePenalty: 400.00,
    pointsDeduction: 3,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 70.0
  },
  {
    violationType: 'lane_violation',
    violationCode: 'MV-LV-001',
    name: 'Lane Violation',
    description: 'Improper lane change or driving in wrong lane',
    baseFineAmount: 500.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 2000.00,
    gracePeriodDays: 30,
    lateFeePenalty: 100.00,
    pointsDeduction: 2,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 70.0
  },
  {
    violationType: 'wrong_way',
    violationCode: 'MV-WW-001',
    name: 'Wrong Way Driving',
    description: 'Vehicle detected traveling against traffic flow',
    baseFineAmount: 5000.00,
    repeatOffenderMultiplier: 2.0,
    maxFineAmount: 15000.00,
    gracePeriodDays: 15,
    lateFeePenalty: 1000.00,
    pointsDeduction: 6,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 80.0
  },
  {
    violationType: 'no_helmet',
    violationCode: 'MV-NH-001',
    name: 'No Helmet',
    description: 'Two-wheeler rider detected without wearing helmet',
    baseFineAmount: 1000.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 2000.00,
    gracePeriodDays: 30,
    lateFeePenalty: 200.00,
    pointsDeduction: 2,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 70.0
  },
  {
    violationType: 'no_seatbelt',
    violationCode: 'MV-SB-001',
    name: 'No Seatbelt',
    description: 'Driver or passenger detected without wearing seatbelt',
    baseFineAmount: 1000.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 2000.00,
    gracePeriodDays: 30,
    lateFeePenalty: 200.00,
    pointsDeduction: 2,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 65.0
  },
  {
    violationType: 'triple_riding',
    violationCode: 'MV-TR-001',
    name: 'Triple Riding',
    description: 'More than two persons detected on a two-wheeler',
    baseFineAmount: 1500.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 3000.00,
    gracePeriodDays: 30,
    lateFeePenalty: 300.00,
    pointsDeduction: 3,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 65.0
  },
  {
    violationType: 'illegal_parking',
    violationCode: 'MV-IP-001',
    name: 'Illegal Parking',
    description: 'Vehicle parked in no-parking zone or blocking traffic',
    baseFineAmount: 500.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 2000.00,
    gracePeriodDays: 30,
    lateFeePenalty: 100.00,
    pointsDeduction: 1,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 75.0
  },
  {
    violationType: 'signal_jump',
    violationCode: 'MV-SJ-001',
    name: 'Signal Jump',
    description: 'Vehicle jumped traffic signal before it turned green',
    baseFineAmount: 5000.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 10000.00,
    gracePeriodDays: 30,
    lateFeePenalty: 500.00,
    pointsDeduction: 4,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 80.0
  },
  {
    violationType: 'zebra_crossing',
    violationCode: 'MV-ZC-001',
    name: 'Zebra Crossing Violation',
    description: 'Vehicle stopped on or too close to pedestrian crossing',
    baseFineAmount: 500.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 1500.00,
    gracePeriodDays: 30,
    lateFeePenalty: 100.00,
    pointsDeduction: 2,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 70.0
  },
  {
    violationType: 'other',
    violationCode: 'MV-OT-001',
    name: 'Other Traffic Violation',
    description: 'Other traffic rule violation detected by AI',
    baseFineAmount: 500.00,
    repeatOffenderMultiplier: 1.5,
    maxFineAmount: 5000.00,
    gracePeriodDays: 30,
    lateFeePenalty: 100.00,
    pointsDeduction: 1,
    isActive: true,
    aiDetectionEnabled: true,
    minConfidenceThreshold: 80.0
  }
];

async function seedViolationRules() {
  try {
    console.log('Connecting to database...');
    await sequelize.authenticate();
    console.log('Database connection established.');

    // Sync ViolationRule model
    await ViolationRule.sync({ alter: true });
    console.log('ViolationRule table synced.');

    // Upsert violation rules
    for (const rule of violationRules) {
      const [record, created] = await ViolationRule.upsert(rule, {
        conflictFields: ['violation_type']
      });
      console.log(`${created ? 'Created' : 'Updated'} rule: ${rule.violationType}`);
    }

    console.log('\n✅ Violation rules seeded successfully!');
    console.log(`Total rules: ${violationRules.length}`);

    // Display summary
    const allRules = await ViolationRule.findAll({
      attributes: ['violationType', 'violationCode', 'baseFineAmount', 'isActive']
    });
    console.log('\nCurrent rules in database:');
    allRules.forEach(r => {
      console.log(`  - ${r.violationType}: ₹${r.baseFineAmount} (${r.isActive ? 'active' : 'inactive'})`);
    });

  } catch (error) {
    console.error('Error seeding violation rules:', error);
    process.exit(1);
  } finally {
    await sequelize.close();
    process.exit(0);
  }
}

seedViolationRules();
