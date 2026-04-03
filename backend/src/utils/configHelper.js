import systemSettingService from '../services/systemSettingService.js';

/**
 * Get AI-specific configuration with typed values
 * ENFORCED: Values are read from system_settings table
 * @returns {Promise<Object>} AI config object
 */
export async function getAIConfig() {
  return {
    aiEnabled: await systemSettingService.get('ai.enable_detection'),
    minDetectionConfidence: await systemSettingService.get('ai.confidence_threshold'),
    detectionConfidenceThreshold: await systemSettingService.get('ai.confidence_threshold'),
    autoGenerateChallan: await systemSettingService.get('ai.auto_generate_challan'),
  };
}

/**
 * Clear the configuration cache
 */
export function clearConfigCache() {
  systemSettingService.clearCache();
}
