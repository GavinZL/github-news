import cron from 'node-cron';
import config from '../utils/config.js';
import Logger from '../utils/logger.js';

const logger = new Logger(config.get('logging'));

/**
 * Task scheduler - manages cron jobs
 */
class TaskScheduler {
  constructor() {
    this.jobs = new Map();
    this.config = config.getAll();
  }

  /**
   * Schedule a task
   */
  schedule(name, cronExpression, task, options = {}) {
    try {
      // Validate cron expression
      if (!cron.validate(cronExpression)) {
        throw new Error(`Invalid cron expression: ${cronExpression}`);
      }

      // Stop existing job if any
      if (this.jobs.has(name)) {
        this.stop(name);
      }

      // Create new job
      const job = cron.schedule(cronExpression, async () => {
        logger.info(`Starting scheduled task: ${name}`);
        const startTime = Date.now();

        try {
          await task();
          const duration = Date.now() - startTime;
          logger.info(`Completed scheduled task: ${name}`, { 
            duration: `${duration}ms` 
          });
        } catch (error) {
          logger.error(`Failed scheduled task: ${name}`, { 
            error: error.message 
          });
        }
      }, {
        timezone: options.timezone || this.config.schedule?.timezone || 'Asia/Shanghai'
      });

      this.jobs.set(name, {
        job,
        cronExpression,
        options,
        createdAt: new Date()
      });

      logger.info(`Scheduled task: ${name}`, { cronExpression });

      return job;
    } catch (error) {
      logger.error(`Failed to schedule task: ${name}`, { 
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Stop a scheduled task
   */
  stop(name) {
    const jobInfo = this.jobs.get(name);
    
    if (jobInfo) {
      jobInfo.job.stop();
      this.jobs.delete(name);
      logger.info(`Stopped scheduled task: ${name}`);
      return true;
    }
    
    return false;
  }

  /**
   * Stop all scheduled tasks
   */
  stopAll() {
    logger.info('Stopping all scheduled tasks');
    
    for (const [name, jobInfo] of this.jobs.entries()) {
      jobInfo.job.stop();
    }
    
    this.jobs.clear();
    logger.info('All scheduled tasks stopped');
  }

  /**
   * Get list of scheduled tasks
   */
  list() {
    const tasks = [];
    
    for (const [name, jobInfo] of this.jobs.entries()) {
      tasks.push({
        name,
        cronExpression: jobInfo.cronExpression,
        timezone: jobInfo.options.timezone,
        createdAt: jobInfo.createdAt
      });
    }
    
    return tasks;
  }

  /**
   * Check if a task is scheduled
   */
  isScheduled(name) {
    return this.jobs.has(name);
  }

  /**
   * Get task info
   */
  getTask(name) {
    const jobInfo = this.jobs.get(name);
    
    if (!jobInfo) return null;
    
    return {
      name,
      cronExpression: jobInfo.cronExpression,
      timezone: jobInfo.options.timezone,
      createdAt: jobInfo.createdAt
    };
  }
}

export default TaskScheduler;
