import SystemSetting from '../models/SystemSetting.js';
import logger from '../utils/logger.js';

const DEFAULT_SETTINGS = {
  // AI Settings
  'ai.enable_detection': true,
  'ai.confidence_threshold': 0.75,
  'ai.auto_generate_challan': false,
  
  // Payment Settings
  'payment.test_mode': true,
  'payment.late_fee_percentage': 10,
  
  // Email Settings
  'email.smtp_host': 'smtp.gmail.com',
  'email.smtp_port': 587,
  'email.smtp_user': '',
  'email.smtp_password': '',
  'email.from_email': 'noreply@ai-trafficcam.com',
  
  // Security Settings
  'security.session_timeout_minutes': 30,
  'security.max_login_attempts': 5,
  'security.min_password_length': 8
};

class SystemSettingService {
  constructor() {
    this.cache = new Map();
    this.cacheExpiry = 60000; // 1 minute cache
    this.lastCacheUpdate = 0;
  }

  async get(key, defaultValue = null) {
    try {
      // Check cache first
      if (Date.now() - this.lastCacheUpdate < this.cacheExpiry && this.cache.has(key)) {
        return this.cache.get(key);
      }

      const setting = await SystemSetting.findByPk(key);
      
      if (setting) {
        this.cache.set(key, setting.value);
        return setting.value;
      }

      // Return default
      const fallback = defaultValue !== null ? defaultValue : DEFAULT_SETTINGS[key];
      return fallback !== undefined ? fallback : null;
    } catch (error) {
      logger.error(`Error getting setting ${key}:`, error);
      const fallback = defaultValue !== null ? defaultValue : DEFAULT_SETTINGS[key];
      return fallback !== undefined ? fallback : null;
    }
  }

  async set(key, value) {
    try {
      const [setting] = await SystemSetting.upsert({
        key,
        value,
        updatedAt: new Date()
      });

      this.cache.set(key, value);
      this.lastCacheUpdate = Date.now();

      logger.info(`System setting updated: ${key}`);
      return setting;
    } catch (error) {
      logger.error(`Error setting ${key}:`, error);
      throw error;
    }
  }

  async getAll() {
    try {
      const settings = await SystemSetting.findAll();
      const result = {};
      
      settings.forEach(setting => {
        result[setting.key] = setting.value;
        this.cache.set(setting.key, setting.value);
      });

      // Add defaults for missing keys
      Object.entries(DEFAULT_SETTINGS).forEach(([key, value]) => {
        if (!(key in result)) {
          result[key] = value;
        }
      });

      this.lastCacheUpdate = Date.now();
      return result;
    } catch (error) {
      logger.error('Error getting all settings:', error);
      return { ...DEFAULT_SETTINGS };
    }
  }

  async bulkUpdate(updates) {
    try {
      const promises = Object.entries(updates).map(([key, value]) =>
        SystemSetting.upsert({
          key,
          value,
          updatedAt: new Date()
        })
      );

      await Promise.all(promises);

      Object.entries(updates).forEach(([key, value]) => {
        this.cache.set(key, value);
      });

      this.lastCacheUpdate = Date.now();
      logger.info(`Bulk updated ${Object.keys(updates).length} settings`);
    } catch (error) {
      logger.error('Error bulk updating settings:', error);
      throw error;
    }
  }

  clearCache() {
    this.cache.clear();
    this.lastCacheUpdate = 0;
  }

  async initialize() {
    try {
      const existing = await SystemSetting.findAll();
      const existingKeys = new Set(existing.map(s => s.key));

      const toCreate = [];
      Object.entries(DEFAULT_SETTINGS).forEach(([key, value]) => {
        if (!existingKeys.has(key)) {
          toCreate.push({ key, value, updatedAt: new Date() });
        }
      });

      if (toCreate.length > 0) {
        await SystemSetting.bulkCreate(toCreate);
        logger.info(`Initialized ${toCreate.length} default settings`);
      }
    } catch (error) {
      logger.error('Error initializing settings:', error);
    }
  }
}

export default new SystemSettingService();
