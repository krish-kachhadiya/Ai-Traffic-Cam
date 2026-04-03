import sequelize from '../config/database.js';
import SystemSetting from '../models/SystemSetting.js';
import systemSettingService from '../services/systemSettingService.js';
import logger from '../utils/logger.js';

async function initializeSystemSettings() {
  try {
    logger.info('Starting system settings initialization...');

    // Create system_settings table if it doesn't exist
    await SystemSetting.sync({ alter: true });
    logger.info('system_settings table synced');

    // Initialize default settings
    await systemSettingService.initialize();
    logger.info('Default settings initialized');

    // Verify
    const allSettings = await systemSettingService.getAll();
    logger.info(`Total settings: ${Object.keys(allSettings).length}`);
    logger.info('Settings keys:', Object.keys(allSettings));

    logger.info('✅ System settings initialization complete');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Initialization failed:', error);
    process.exit(1);
  }
}

initializeSystemSettings();
