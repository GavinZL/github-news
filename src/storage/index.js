import DatabaseManager from './database.js';
import Logger from '../utils/logger.js';
import config from '../utils/config.js';

const logger = new Logger(config.get('logging'));

/**
 * Storage service - higher level abstraction over database
 */
class StorageService {
  constructor() {
    this.db = new DatabaseManager();
    this.db.initialize();
  }

  /**
   * Save collected projects
   */
  async saveProjects(projects, timeRange = 'daily') {
    logger.info(`Saving ${projects.length} projects to database`);

    const recordDate = new Date().toISOString().split('T')[0];
    let saved = 0;
    let errors = 0;

    for (const project of projects) {
      try {
        // Save project
        this.db.upsertProject(project);

        // Save trending history
        this.db.insertTrendingHistory({
          repositoryId: project.repositoryId,
          stars: project.stars,
          forks: project.forks,
          todayStars: project.todayStars || 0,
          weeklyStars: project.weeklyStars || 0,
          monthlyStars: project.monthlyStars || 0,
          trendingScore: project.trendingScore || 0,
          recordDate,
          timeRange
        });

        saved++;
      } catch (error) {
        errors++;
        logger.error('Failed to save project', {
          repositoryId: project.repositoryId,
          error: error.message
        });
      }
    }

    logger.info(`Saved ${saved} projects, ${errors} errors`);

    return { saved, errors };
  }

  /**
   * Get projects for a specific date
   */
  getProjectsByDate(date, timeRange = 'daily') {
    return this.db.getProjectsByDate(date, timeRange);
  }

  /**
   * Get today's projects
   */
  getTodayProjects(timeRange = 'daily') {
    const today = new Date().toISOString().split('T')[0];
    return this.getProjectsByDate(today, timeRange);
  }

  /**
   * Get project details with history
   */
  getProjectWithHistory(repositoryId, historyDays = 30) {
    const project = this.db.getProject(repositoryId);
    if (!project) return null;

    const history = this.db.getTrendingHistory(repositoryId, historyDays);

    return {
      ...project,
      history
    };
  }

  /**
   * Log HTML generation
   */
  logGeneration(log) {
    return this.db.insertGenerationLog(log);
  }

  /**
   * Clean old data
   */
  cleanOldData(retentionDays) {
    const days = retentionDays || config.get('storage.historyRetentionDays', 90);
    return this.db.cleanOldData(days);
  }

  /**
   * Get storage statistics
   */
  getStats() {
    return this.db.getStats();
  }

  /**
   * Backup database
   */
  backup(backupPath) {
    return this.db.backup(backupPath);
  }

  /**
   * Close connection
   */
  close() {
    this.db.close();
  }
}

export default StorageService;
