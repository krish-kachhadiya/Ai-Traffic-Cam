import { Sequelize } from 'sequelize';
import config from './index.js';
import logger from '../utils/logger.js';

// Create Sequelize instance with explicit configuration
const sequelize = new Sequelize(config.database.url, {
  dialect: 'postgres',
  logging: config.database.logging,
  pool: {
    max: 20,
    min: 5,
    acquire: 60000,
    idle: 10000
  },
  dialectOptions: config.database.ssl ? {
    ssl: {
      require: true,
      rejectUnauthorized: false
    },
    connectTimeout: 60000
  } : {
    connectTimeout: 60000
  }
});

// Test database connection
export const connectDatabase = async () => {
  try {
    await sequelize.authenticate();
    logger.info('✅ Database connection established successfully');
    logger.info(`📊 Connection Pool: max=20, min=5, acquire=60000ms`);
    
    return true;
  } catch (error) {
    logger.error('❌ Unable to connect to the database:', error.message);
    throw error;
  }
};

// Health check for database
export const checkDatabaseHealth = async () => {
  try {
    await sequelize.query('SELECT 1+1 AS result');
    const poolStatus = {
      size: sequelize.connectionManager.pool.size,
      available: sequelize.connectionManager.pool.available,
      using: sequelize.connectionManager.pool.using,
      waiting: sequelize.connectionManager.pool.pending
    };
    return { healthy: true, pool: poolStatus };
  } catch (error) {
    logger.error('Database health check failed:', error);
    return { healthy: false, error: error.message };
  }
};

// Graceful shutdown
export const closeDatabaseConnection = async () => {
  try {
    await sequelize.connectionManager.close();
    logger.info('✅ Database connections closed gracefully');
  } catch (error) {
    logger.error('❌ Error closing database connections:', error);
    throw error;
  }
};

// Sync database models
export const syncDatabase = async (force = false) => {
  try {
    // PRODUCTION SAFETY: Never sync/alter database in production
    if (config.env === 'production') {
      logger.warn('⚠️  Skipping database sync in production mode');
      logger.warn('⚠️  Use migrations for schema changes in production');
      return true;
    }
    
    // Just sync without dropping or altering existing production-like tables
    // Changing alter to false avoids the "relation doesn't exist" bug on Neon DBs
    // with complex column constraints that sequelize attempts to alter.
    await sequelize.sync({ force, alter: false });
    logger.info('✅ Database synchronized successfully (alter disabled)');
    return true;
  } catch (error) {
    logger.error('❌ Database synchronization failed:', error);
    throw error;
  }
};

export default sequelize;
