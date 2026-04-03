import express from 'express';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import vehicleRoutes from './vehicleRoutes.js';
import violationRoutes from './violationRoutes.js';
import disputeRoutes from './disputeRoutes.js';
import paymentRoutes from './paymentRoutes.js';
import adminRoutes from './adminRoutes.js';
import videoRoutes from './videoRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import evidenceRoutes from './evidenceRoutes.js';
import logger from '../utils/logger.js';

const router = express.Router();

// Health check endpoint with DB ping (PRODUCTION)
router.get('/health', async (req, res) => {
  try {
    // Import sequelize (default export)
    const sequelizeModule = await import('../config/database.js');
    const sequelize = sequelizeModule.default;
    
    // Ping database
    await sequelize.authenticate();
    
    res.status(200).json({
      success: true,
      message: 'AI TrafficCam API is running',
      timestamp: new Date().toISOString(),
      version: process.env.API_VERSION || 'v1',
      database: 'connected',
      uptime: process.uptime()
    });
  } catch (error) {
    logger.error('Health check failed:', error);
    res.status(503).json({
      success: false,
      message: 'Service unhealthy',
      timestamp: new Date().toISOString(),
      database: 'disconnected',
      error: error.message
    });
  }
});

// Readiness check endpoint (PRODUCTION - K8s/Docker)
router.get('/ready', async (req, res) => {
  try {
    // Import sequelize (default export)
    const sequelizeModule = await import('../config/database.js');
    const sequelize = sequelizeModule.default;
    
    // Check if database is ready
    await sequelize.authenticate();
    
    res.status(200).json({
      success: true,
      message: 'Service ready to accept traffic',
      timestamp: new Date().toISOString(),
      database: 'ready'
    });
  } catch (error) {
    logger.error('Readiness check failed:', error);
    res.status(503).json({
      success: false,
      message: 'Service not ready',
      timestamp: new Date().toISOString(),
      database: 'not ready',
      error: error.message
    });
  }
});

// Mount routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/vehicles', vehicleRoutes);
router.use('/videos', videoRoutes);
router.use('/violations', violationRoutes);
router.use('/disputes', disputeRoutes);
router.use('/payments', paymentRoutes);
router.use('/admin', adminRoutes);
router.use('/notifications', notificationRoutes);
router.use('/evidence', evidenceRoutes); // Evidence upload endpoint for AI service

export default router;
