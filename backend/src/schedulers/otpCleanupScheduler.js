/**
 * OTP Cleanup Scheduler
 * Automatically removes expired and used OTPs from database
 * Runs every hour to keep database clean
 * 
 * Usage: Import and start in server.js
 */

import otpService from '../services/otpService.js';
import logger from '../utils/logger.js';

class OTPCleanupScheduler {
  constructor() {
    this.intervalId = null;
    this.intervalMs = 60 * 60 * 1000; // Run every 1 hour
  }

  /**
   * Start the cleanup scheduler
   */
  start() {
    logger.info('Starting OTP cleanup scheduler (runs every hour)');

    // Run immediately on start
    this.cleanup();

    // Then run periodically
    this.intervalId = setInterval(() => {
      this.cleanup();
    }, this.intervalMs);
  }

  /**
   * Stop the cleanup scheduler
   */
  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      logger.info('OTP cleanup scheduler stopped');
    }
  }

  /**
   * Execute cleanup
   */
  async cleanup() {
    try {
      logger.info('Running OTP cleanup job...');
      const deletedCount = await otpService.cleanupExpiredOTPs();
      
      if (deletedCount > 0) {
        logger.info(`✅ OTP cleanup complete: ${deletedCount} records removed`);
      } else {
        logger.info('✅ OTP cleanup complete: No expired records found');
      }
    } catch (error) {
      logger.error('❌ OTP cleanup job failed:', error);
    }
  }
}

export default new OTPCleanupScheduler();
