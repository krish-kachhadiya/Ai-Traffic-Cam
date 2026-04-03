/**
 * PM2 Ecosystem Configuration
 * Production-ready process management
 * 
 * Features:
 * - Auto-restart on crash
 * - Cluster mode for production (multi-core)
 * - Memory limit (1GB per instance)
 * - Log rotation
 * - Graceful shutdown
 * 
 * Usage:
 *   Development: pm2 start ecosystem.config.js
 *   Production:  pm2 start ecosystem.config.js --env production
 *   Monitor:     pm2 monit
 *   Logs:        pm2 logs ai-trafficcam-backend
 *   Restart:     pm2 restart ai-trafficcam-backend
 *   Stop:        pm2 stop ai-trafficcam-backend
 */

module.exports = {
  apps: [
    {
      name: 'ai-trafficcam-backend',
      script: './src/server.js',
      
      // Cluster mode in production (multi-core), fork in dev (easier debugging)
      instances: process.env.NODE_ENV === 'production' ? 'max' : 1,
      exec_mode: process.env.NODE_ENV === 'production' ? 'cluster' : 'fork',
      
      // Don't watch files (use build systems for that)
      watch: false,
      ignore_watch: ['node_modules', 'logs', 'uploads'],
      
      // Environment variables - Development
      env: {
        NODE_ENV: 'development',
        PORT: 5001
      },
      
      // Environment variables - Production
      env_production: {
        NODE_ENV: 'production',
        PORT: 5001
      },
      
      // Logging configuration
      error_file: './logs/pm2-error.log',
      out_file: './logs/pm2-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true, // Combine logs from all instances
      
      // Memory management
      max_memory_restart: '1G', // Restart if memory exceeds 1GB
      
      // Restart behavior
      autorestart: true,
      max_restarts: 10, // Max 10 restarts in 1 minute, then give up
      min_uptime: '10s', // Min uptime to be considered stable
      restart_delay: 4000, // Wait 4s before restart after crash
      
      // Process management
      kill_timeout: 5000, // Time to wait for graceful shutdown before SIGKILL
      listen_timeout: 10000, // Time to wait for app to listen before restart
      shutdown_with_message: true, // Allow graceful shutdown via process message
      
      // Advanced options
      node_args: '--max-old-space-size=1024', // Max 1GB heap size
      
      // Monitoring
      instance_var: 'INSTANCE_ID',
      
      // Cron restart (optional - restart daily at 3 AM)
      // cron_restart: '0 3 * * *',
      
      // Post-deployment hook
      // post_update: ['npm install', 'npm run migrate']
    }
  ],
  
  // Deployment configuration (optional)
  deploy: {
    production: {
      user: 'ubuntu',
      host: ['your-server-ip'],
      ref: 'origin/main',
      repo: 'git@github.com:your-repo/ai-trafficcam.git',
      path: '/var/www/ai-trafficcam',
      'post-deploy': 'npm install && pm2 reload ecosystem.config.js --env production && pm2 save'
    }
  }
};
