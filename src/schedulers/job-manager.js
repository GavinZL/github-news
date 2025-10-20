import TaskScheduler from './task-scheduler.js';
import DataCollector from '../collectors/index.js';
import MainProcessor from '../processors/index.js';
import StorageService from '../storage/index.js';
import HtmlGenerator from '../generators/index.js';
import config from '../utils/config.js';
import Logger from '../utils/logger.js';
import { formatDate } from '../utils/helpers.js';

const logger = new Logger(config.get('logging'));

/**
 * Job manager - manages all scheduled jobs
 */
class JobManager {
  constructor() {
    this.scheduler = new TaskScheduler();
    this.collector = new DataCollector();
    this.processor = new MainProcessor();
    this.storage = new StorageService();
    this.generator = new HtmlGenerator();
    this.config = config.getAll();
  }

  /**
   * Initialize and start all scheduled jobs
   */
  start() {
    logger.info('Initializing scheduled jobs');

    try {
      // Daily collection job
      if (this.config.schedule.dailyCollection) {
        this.scheduler.schedule(
          'daily-collection',
          this.config.schedule.dailyCollection,
          () => this.runCollectionJob('daily')
        );
      }

      // Weekly collection job
      if (this.config.schedule.weeklyCollection) {
        this.scheduler.schedule(
          'weekly-collection',
          this.config.schedule.weeklyCollection,
          () => this.runCollectionJob('weekly')
        );
      }

      // Daily HTML generation job
      if (this.config.schedule.dailyGenerate) {
        this.scheduler.schedule(
          'daily-generate',
          this.config.schedule.dailyGenerate,
          () => this.runGenerationJob('daily')
        );
      }

      // Weekly HTML generation job
      if (this.config.schedule.weeklyGenerate) {
        this.scheduler.schedule(
          'weekly-generate',
          this.config.schedule.weeklyGenerate,
          () => this.runGenerationJob('weekly')
        );
      }

      // Data cleanup job
      if (this.config.schedule.dataCleanup) {
        this.scheduler.schedule(
          'data-cleanup',
          this.config.schedule.dataCleanup,
          () => this.runCleanupJob()
        );
      }

      logger.info('All scheduled jobs initialized', {
        jobs: this.scheduler.list().map(j => j.name)
      });
    } catch (error) {
      logger.error('Failed to initialize scheduled jobs', { 
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Run collection job
   */
  async runCollectionJob(timeRange = 'daily') {
    logger.info(`Running collection job for ${timeRange}`);

    try {
      // Collect trending projects
      const projects = await this.collector.collectTrending({
        timeRange,
        enrichWithApi: true
      });

      logger.info(`Collected ${projects.length} projects`);

      // Process and analyze
      const { projects: analyzed, insights } = await this.processor.process(projects);

      logger.info('Projects processed and analyzed');

      // Save to database
      const saveResult = await this.storage.saveProjects(analyzed, timeRange);

      logger.info('Projects saved to database', saveResult);

      return {
        timeRange,
        collected: projects.length,
        analyzed: analyzed.length,
        saved: saveResult.saved,
        errors: saveResult.errors
      };
    } catch (error) {
      logger.error(`Collection job failed for ${timeRange}`, { 
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Run HTML generation job
   */
  async runGenerationJob(timeRange = 'daily') {
    logger.info(`Running HTML generation job for ${timeRange}`);

    try {
      // Get today's projects from database
      const projects = this.storage.getTodayProjects(timeRange);

      if (projects.length === 0) {
        logger.warn(`No projects found for ${timeRange} report`);
        return null;
      }

      // Process to get insights
      const { insights } = await this.processor.process(projects);

      // Generate HTML
      const result = await this.generator.generate(insights, {
        timeRange,
        date: formatDate()
      });

      // Log generation
      this.storage.logGeneration({
        filePath: result.filePath,
        fileSize: result.fileSize,
        projectCount: result.projectCount,
        status: result.status,
        errorMessage: result.errorMessage,
        timeRange
      });

      logger.info('HTML generation completed', result);

      return result;
    } catch (error) {
      logger.error(`HTML generation job failed for ${timeRange}`, { 
        error: error.message 
      });
      
      // Log failed generation
      this.storage.logGeneration({
        filePath: null,
        fileSize: 0,
        projectCount: 0,
        status: 'failed',
        errorMessage: error.message,
        timeRange
      });

      throw error;
    }
  }

  /**
   * Run cleanup job
   */
  async runCleanupJob() {
    logger.info('Running cleanup job');

    try {
      // Clean old database records
      const dbCleanup = this.storage.cleanOldData();
      
      // Delete old HTML files
      const htmlCleanup = this.generator.deleteOldReports(90);

      logger.info('Cleanup completed', {
        database: dbCleanup,
        htmlFiles: htmlCleanup
      });

      return {
        database: dbCleanup,
        htmlFiles: htmlCleanup
      };
    } catch (error) {
      logger.error('Cleanup job failed', { error: error.message });
      throw error;
    }
  }

  /**
   * Run collection and generation immediately
   */
  async runNow(timeRange = 'daily') {
    logger.info(`Running immediate job for ${timeRange}`);

    try {
      // Run collection
      const collectionResult = await this.runCollectionJob(timeRange);
      
      // Run generation
      const generationResult = await this.runGenerationJob(timeRange);

      return {
        collection: collectionResult,
        generation: generationResult
      };
    } catch (error) {
      logger.error(`Immediate job failed for ${timeRange}`, { 
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Stop all scheduled jobs
   */
  stop() {
    logger.info('Stopping job manager');
    this.scheduler.stopAll();
    this.storage.close();
  }

  /**
   * Get job status
   */
  getStatus() {
    return {
      scheduledJobs: this.scheduler.list(),
      storageStats: this.storage.getStats(),
      reports: this.generator.listReports()
    };
  }
}

export default JobManager;
