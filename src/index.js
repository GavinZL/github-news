#!/usr/bin/env node

import JobManager from './schedulers/index.js';
import Logger from './utils/logger.js';
import config from './utils/config.js';

const logger = new Logger(config.get('logging'));

/**
 * Main application entry point
 */
class Application {
  constructor() {
    this.jobManager = null;
    this.isRunning = false;
  }

  /**
   * Start the application
   */
  async start() {
    try {
      logger.info('Starting GitHub Trending News application');
      logger.info('Environment:', { env: process.env.NODE_ENV || 'development' });

      // Initialize job manager
      this.jobManager = new JobManager();

      // Start scheduled jobs
      this.jobManager.start();

      this.isRunning = true;

      // Log initial status
      const status = this.jobManager.getStatus();
      logger.info('Application started successfully', {
        scheduledJobs: status.scheduledJobs.length,
        storageStats: status.storageStats
      });

      // Setup graceful shutdown
      this.setupShutdown();

      logger.info('Application is running. Press Ctrl+C to stop.');
    } catch (error) {
      logger.error('Failed to start application', { error: error.message });
      process.exit(1);
    }
  }

  /**
   * Stop the application
   */
  async stop() {
    if (!this.isRunning) return;

    try {
      logger.info('Stopping application');

      if (this.jobManager) {
        this.jobManager.stop();
      }

      this.isRunning = false;
      logger.info('Application stopped successfully');
    } catch (error) {
      logger.error('Error during shutdown', { error: error.message });
    }
  }

  /**
   * Setup graceful shutdown handlers
   */
  setupShutdown() {
    const shutdown = async (signal) => {
      logger.info(`Received ${signal}, shutting down gracefully`);
      await this.stop();
      process.exit(0);
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

    process.on('uncaughtException', (error) => {
      logger.error('Uncaught exception', { error: error.message, stack: error.stack });
      process.exit(1);
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled rejection', { 
        reason: reason?.message || reason,
        promise 
      });
    });
  }
}

// Run application if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const app = new Application();
  app.start();
}

export default Application;
