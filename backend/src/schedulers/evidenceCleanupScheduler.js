/**
 * Evidence Cleanup Scheduler
 * 
 * Schedules periodic cleanup of old evidence files.
 * Uses BullMQ if Redis is available, otherwise runs in fallback mode.
 */

import evidenceCleanupService from '../services/evidenceCleanupService.js';
import logger from '../utils/logger.js';

// Redis/BullMQ module references (loaded dynamically)
let Queue, Worker, Redis;
let connection = null;
let cleanupQueue = null;
let cleanupWorker = null;
let redisAvailable = false;

// Redis configuration from environment
const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT, 10) || 6379;
const REDIS_PASSWORD = process.env.REDIS_PASSWORD;

/**
 * Attempt to initialize Redis connection and BullMQ
 */
async function initializeRedis() {
  // Check if Redis is enabled via environment variable
  const redisEnabled = process.env.ENABLE_REDIS === 'true';
  if (!redisEnabled) {
    logger.info('[CleanupScheduler] Redis disabled – running in direct mode');
    redisAvailable = false;
    return false;
  }
  
  try {
    const bullmq = await import('bullmq');
    const ioredis = await import('ioredis');
    
    Queue = bullmq.Queue;
    Worker = bullmq.Worker;
    Redis = ioredis.default;

    connection = new Redis({
      host: REDIS_HOST,
      port: REDIS_PORT,
      password: REDIS_PASSWORD,
      maxRetriesPerRequest: null,
      lazyConnect: true,
    });

    await connection.connect();
    redisAvailable = true;
    logger.info('[CleanupScheduler] Redis connected successfully');
    return true;
  } catch (error) {
    redisAvailable = false;
    logger.warn('[CleanupScheduler] Redis not available. Using fallback mode.');
    return false;
  }
}

/**
 * Initialize the cleanup scheduler
 */
async function initializeCleanupScheduler() {
  const hasRedis = await initializeRedis();

  if (!hasRedis) {
    logger.info('[CleanupScheduler] Running in fallback mode (manual cleanup only)');
    return true;
  }

  try {
    cleanupQueue = new Queue('evidence-cleanup', {
      connection,
      defaultJobOptions: {
        removeOnComplete: { age: 7 * 24 * 3600, count: 10 },
        removeOnFail: { age: 30 * 24 * 3600, count: 50 },
      },
    });

    cleanupWorker = new Worker(
      'evidence-cleanup',
      async (job) => {
        logger.info('[CleanupScheduler] Starting evidence cleanup job');
        try {
          const stats = await evidenceCleanupService.runCleanup();
          logger.info('[CleanupScheduler] Cleanup completed', { jobId: job.id });
          return stats;
        } catch (error) {
          logger.error('[CleanupScheduler] Cleanup job failed', { error: error.message });
          throw error;
        }
      },
      { connection, concurrency: 1 }
    );

    cleanupWorker.on('completed', (job) => {
      logger.info('[CleanupScheduler] Job completed', { jobId: job.id });
    });

    cleanupWorker.on('failed', (job, err) => {
      logger.error('[CleanupScheduler] Job failed', { jobId: job?.id, error: err.message });
    });

    cleanupWorker.on('error', (err) => {
      logger.error('[CleanupScheduler] Worker error', { error: err.message });
    });

    const repeatableJobs = await cleanupQueue.getRepeatableJobs();
    for (const job of repeatableJobs) {
      if (job.name === 'daily-evidence-cleanup') {
        await cleanupQueue.removeRepeatableByKey(job.key);
      }
    }

    await cleanupQueue.add('daily-evidence-cleanup', {}, {
      repeat: { pattern: '0 2 * * *' },
      jobId: 'daily-evidence-cleanup',
    });

    logger.info('[CleanupScheduler] Initialized - scheduled for 2:00 AM daily');
    return true;
  } catch (error) {
    logger.error('[CleanupScheduler] Initialization failed', { error: error.message });
    return false;
  }
}

/**
 * Trigger immediate cleanup
 */
async function triggerImmediateCleanup() {
  try {
    if (redisAvailable && cleanupQueue) {
      const job = await cleanupQueue.add('manual-cleanup', {}, {
        jobId: 'manual-cleanup-' + Date.now(),
        priority: 1,
      });
      logger.info('[CleanupScheduler] Manual cleanup triggered', { jobId: job.id });
      const result = await job.waitUntilFinished(cleanupQueue.events);
      return result;
    } else {
      logger.info('[CleanupScheduler] Running manual cleanup directly (no Redis)');
      const stats = await evidenceCleanupService.runCleanup();
      return stats;
    }
  } catch (error) {
    logger.error('[CleanupScheduler] Manual cleanup failed', { error: error.message });
    throw error;
  }
}

/**
 * Get cleanup job statistics
 */
async function getCleanupStats() {
  if (!redisAvailable || !cleanupQueue) {
    return { status: 'fallback-mode', message: 'Redis not available' };
  }

  try {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      cleanupQueue.getWaitingCount(),
      cleanupQueue.getActiveCount(),
      cleanupQueue.getCompletedCount(),
      cleanupQueue.getFailedCount(),
      cleanupQueue.getDelayedCount(),
    ]);
    return { waiting, active, completed, failed, delayed };
  } catch (error) {
    logger.error('[CleanupScheduler] Failed to get stats', { error: error.message });
    return null;
  }
}

/**
 * Graceful shutdown
 */
async function shutdown() {
  logger.info('[CleanupScheduler] Shutting down...');
  try {
    if (cleanupWorker) await cleanupWorker.close();
    if (cleanupQueue) await cleanupQueue.close();
    if (connection) await connection.quit();
    logger.info('[CleanupScheduler] Shutdown complete');
  } catch (error) {
    logger.error('[CleanupScheduler] Shutdown error', { error: error.message });
  }
}

export {
  initializeCleanupScheduler,
  triggerImmediateCleanup,
  getCleanupStats,
  shutdown,
  cleanupQueue,
  cleanupWorker,
};
