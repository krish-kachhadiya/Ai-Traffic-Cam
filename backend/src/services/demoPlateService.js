import models from '../models/index.js';
import logger from '../utils/logger.js';

const { Vehicle, User, SystemConfig } = models;

/**
 * 🎯 SMART DEMO PLATE SELECTION SERVICE
 * 
 * This service provides intelligent, controlled plate selection for demo mode.
 * 
 * Features:
 * - Random selection of 3-5 vehicles per video
 * - Smart vehicle type matching (car videos → car plates, bike videos → bike plates)
 * - Simulated confidence scores (78-95%)
 * - Guaranteed database matches
 * - Relational integrity
 */

// Video type classification based on violation type
const VIDEO_TYPE_MAPPING = {
  // Car-heavy violations
  'speed_violation': 'car',
  'no_seatbelt': 'car',
  'wrong_lane': 'car',
  
  // Bike-heavy violations
  'no_helmet': 'motorcycle',
  'helmet_violation': 'motorcycle',
  
  // Mixed violations (prefer based on detection)
  'red_light': 'mixed',
  'red_light_violation': 'mixed',
  'signal_violation': 'mixed',
  
  // Default
  'other': 'mixed'
};

/**
 * Get demo mode status from system config
 */
async function isDemoModeEnabled() {
  try {
    const config = await SystemConfig.findOne({
      where: { key: 'demoMode' }
    });
    
    return config?.value?.enabled === true;
  } catch (error) {
    logger.warn('Could not check demo mode status:', error.message);
    return false;
  }
}

/**
 * Get violation count range from system config (default 3-5)
 */
async function getViolationCountRange() {
  try {
    const config = await SystemConfig.findOne({
      where: { key: 'maxViolationsPerVideo' }
    });
    
    const min = config?.value?.min || 3;
    const max = config?.value?.max || 5;
    
    return { min, max };
  } catch (error) {
    logger.warn('Could not get violation count range:', error.message);
    return { min: 3, max: 5 };
  }
}

/**
 * Determine vehicle type preference based on detected violation
 */
function getVehicleTypePreference(violationType) {
  const normalized = violationType?.toLowerCase() || 'other';
  return VIDEO_TYPE_MAPPING[normalized] || 'mixed';
}

/**
 * Generate random confidence score (78-95%)
 */
function generateConfidence() {
  // Generate realistic confidence scores
  // Higher probability for 82-92% range
  const rand = Math.random();
  
  if (rand < 0.1) {
    // 10% chance: 78-82% (lower confidence)
    return 78 + Math.random() * 4;
  } else if (rand < 0.8) {
    // 70% chance: 82-92% (good confidence)
    return 82 + Math.random() * 10;
  } else {
    // 20% chance: 92-95% (high confidence)
    return 92 + Math.random() * 3;
  }
}

/**
 * Select random count between min and max
 */
function getRandomViolationCount(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Shuffle array (Fisher-Yates algorithm)
 */
function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Main function: Smart plate selection for demo mode
 * 
 * @param {string} violationType - Detected violation type
 * @param {number} detectionCount - Number of detections from AI (optional)
 * @returns {Array} Array of selected vehicles with simulated data
 */
async function selectDemoPlates(violationType, detectionCount = null) {
  try {
    logger.info('🎲 Smart plate selection initiated');
    logger.info(`   Violation type: ${violationType}`);
    
    // Get vehicle type preference
    const vehiclePreference = getVehicleTypePreference(violationType);
    logger.info(`   Vehicle preference: ${vehiclePreference}`);
    
    // Get violation count range
    const { min, max } = await getViolationCountRange();
    const targetCount = detectionCount || getRandomViolationCount(min, max);
    logger.info(`   Target violations: ${targetCount}`);
    
    // Fetch vehicles based on preference
    let vehicles;
    if (vehiclePreference === 'car') {
      // Get all cars
      vehicles = await Vehicle.findAll({
        where: { 
          vehicleType: 'car',
          isActive: true
        },
        include: [{
          model: User,
          as: 'owner',
          attributes: ['id', 'firstName', 'lastName', 'email', 'phone']
        }]
      });
    } else if (vehiclePreference === 'motorcycle') {
      // Get all bikes
      vehicles = await Vehicle.findAll({
        where: { 
          vehicleType: 'motorcycle',
          isActive: true
        },
        include: [{
          model: User,
          as: 'owner',
          attributes: ['id', 'firstName', 'lastName', 'email', 'phone']
        }]
      });
    } else {
      // Mixed: Get all vehicles
      vehicles = await Vehicle.findAll({
        where: { isActive: true },
        include: [{
          model: User,
          as: 'owner',
          attributes: ['id', 'firstName', 'lastName', 'email', 'phone']
        }]
      });
    }
    
    if (!vehicles || vehicles.length === 0) {
      logger.warn('⚠️  No vehicles found in database');
      return [];
    }
    
    logger.info(`   Available vehicles: ${vehicles.length}`);
    
    // Randomly select vehicles
    const shuffled = shuffleArray(vehicles);
    const selected = shuffled.slice(0, Math.min(targetCount, vehicles.length));
    
    // Generate simulated detection data
    const detections = selected.map(vehicle => ({
      // Vehicle data from DB
      vehicleId: vehicle.id,
      registrationNumber: vehicle.registrationNumber,
      vehicleType: vehicle.vehicleType,
      make: vehicle.make,
      model: vehicle.model,
      color: vehicle.color,
      
      // Owner data from DB
      userId: vehicle.owner.id,
      ownerName: `${vehicle.owner.firstName} ${vehicle.owner.lastName}`,
      ownerEmail: vehicle.owner.email,
      ownerPhone: vehicle.owner.phone,
      
      // Simulated AI detection data
      detectedPlate: vehicle.registrationNumber, // Perfect match for demo
      confidence: generateConfidence(),
      
      // Metadata
      isDemo: true,
      violationType: violationType
    }));
    
    logger.info(`✅ Selected ${detections.length} vehicles for demo violations`);
    detections.forEach(d => {
      logger.info(`   • ${d.registrationNumber} (${d.vehicleType}) - ${d.ownerName} - ${d.confidence.toFixed(1)}%`);
    });
    
    return detections;
    
  } catch (error) {
    logger.error('❌ Smart plate selection failed:', error);
    throw error;
  }
}

/**
 * Validate if a license plate exists in database
 */
async function validatePlateInDB(registrationNumber) {
  try {
    const vehicle = await Vehicle.findOne({
      where: { registrationNumber },
      include: [{
        model: User,
        as: 'owner',
        attributes: ['id', 'firstName', 'lastName', 'email']
      }]
    });
    
    return {
      exists: !!vehicle,
      vehicle: vehicle ? {
        id: vehicle.id,
        registrationNumber: vehicle.registrationNumber,
        vehicleType: vehicle.vehicleType,
        ownerId: vehicle.owner.id,
        ownerName: `${vehicle.owner.firstName} ${vehicle.owner.lastName}`
      } : null
    };
  } catch (error) {
    logger.error('Error validating plate:', error);
    return { exists: false, vehicle: null };
  }
}

/**
 * Get all available demo plates by type
 */
async function getAllDemoPlates() {
  try {
    const cars = await Vehicle.findAll({
      where: { 
        vehicleType: 'car',
        isActive: true
      },
      attributes: ['registrationNumber', 'make', 'model'],
      order: [['registrationNumber', 'ASC']]
    });
    
    const bikes = await Vehicle.findAll({
      where: { 
        vehicleType: 'motorcycle',
        isActive: true
      },
      attributes: ['registrationNumber', 'make', 'model'],
      order: [['registrationNumber', 'ASC']]
    });
    
    return {
      cars: cars.map(c => c.registrationNumber),
      bikes: bikes.map(b => b.registrationNumber),
      total: cars.length + bikes.length
    };
  } catch (error) {
    logger.error('Error getting demo plates:', error);
    return { cars: [], bikes: [], total: 0 };
  }
}

export default {
  selectDemoPlates,
  isDemoModeEnabled,
  validatePlateInDB,
  getAllDemoPlates,
  getVehicleTypePreference,
  generateConfidence
};
