import fs from 'fs';
import path from 'path';
import baseTemplate from '../templates/base-template.js';
import { generateReportContent } from '../templates/components.js';
import config from '../utils/config.js';
import Logger from '../utils/logger.js';
import { formatDate } from '../utils/helpers.js';

const logger = new Logger(config.get('logging'));

/**
 * HTML generator - creates HTML reports from project data
 */
class HtmlGenerator {
  constructor(options = {}) {
    this.outputPath = options.outputPath || config.get('output.path', './output');
    this.fileNamePattern = options.fileNamePattern || 
      config.get('output.fileNamePattern', 'trending-{date}.html');
    this.enableArchive = options.enableArchive !== false && 
      config.get('output.enableArchive', true);
    this.archivePath = options.archivePath || 
      config.get('output.archivePath', './output/archive');
  }

  /**
   * Generate HTML report
   */
  async generate(insights, metadata = {}) {
    try {
      logger.info('Generating HTML report');

      const {
        timeRange = 'daily',
        date = formatDate()
      } = metadata;

      // Generate content
      const content = generateReportContent(insights);

      // Generate full HTML
      const html = baseTemplate(content, {
        title: 'GitHub Trending Projects',
        generatedDate: date,
        timeRange,
        projectCount: insights.summary?.totalProjects || 0
      });

      // Determine file path
      const fileName = this.fileNamePattern
        .replace('{date}', date)
        .replace('{timeRange}', timeRange);

      const filePath = path.join(this.outputPath, fileName);

      // Ensure output directory exists
      this.ensureDirectory(this.outputPath);

      // Write file
      fs.writeFileSync(filePath, html, 'utf-8');

      const fileSize = fs.statSync(filePath).size;

      logger.info('HTML report generated successfully', {
        filePath,
        fileSize,
        projectCount: insights.summary?.totalProjects || 0
      });

      // Archive old files if enabled
      if (this.enableArchive) {
        this.archiveOldFiles();
      }

      return {
        filePath,
        fileName,
        fileSize,
        projectCount: insights.summary?.totalProjects || 0,
        status: 'success'
      };
    } catch (error) {
      logger.error('Failed to generate HTML report', { 
        error: error.message 
      });
      
      return {
        filePath: null,
        fileSize: 0,
        projectCount: 0,
        status: 'failed',
        errorMessage: error.message
      };
    }
  }

  /**
   * Ensure directory exists
   */
  ensureDirectory(dirPath) {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  /**
   * Archive old HTML files
   */
  archiveOldFiles(daysToKeep = 7) {
    try {
      if (!fs.existsSync(this.outputPath)) return;

      const files = fs.readdirSync(this.outputPath);
      const now = Date.now();
      const maxAge = daysToKeep * 24 * 60 * 60 * 1000;

      this.ensureDirectory(this.archivePath);

      files.forEach(file => {
        if (!file.endsWith('.html')) return;

        const filePath = path.join(this.outputPath, file);
        const stats = fs.statSync(filePath);
        const age = now - stats.mtime.getTime();

        if (age > maxAge) {
          const archiveFilePath = path.join(this.archivePath, file);
          fs.renameSync(filePath, archiveFilePath);
          logger.info('Archived old HTML file', { file, archiveFilePath });
        }
      });
    } catch (error) {
      logger.warn('Failed to archive old files', { error: error.message });
    }
  }

  /**
   * Generate multiple reports (daily, weekly, monthly)
   */
  async generateMultiple(insightsByRange) {
    const results = [];

    for (const [timeRange, insights] of Object.entries(insightsByRange)) {
      const result = await this.generate(insights, { timeRange });
      results.push({ timeRange, ...result });
    }

    return results;
  }

  /**
   * Get list of generated reports
   */
  listReports() {
    try {
      if (!fs.existsSync(this.outputPath)) {
        return [];
      }

      const files = fs.readdirSync(this.outputPath);
      
      return files
        .filter(file => file.endsWith('.html'))
        .map(file => {
          const filePath = path.join(this.outputPath, file);
          const stats = fs.statSync(filePath);
          
          return {
            fileName: file,
            filePath,
            size: stats.size,
            createdAt: stats.birthtime,
            modifiedAt: stats.mtime
          };
        })
        .sort((a, b) => b.modifiedAt - a.modifiedAt);
    } catch (error) {
      logger.error('Failed to list reports', { error: error.message });
      return [];
    }
  }

  /**
   * Delete old reports
   */
  deleteOldReports(daysToKeep = 30) {
    try {
      if (!fs.existsSync(this.outputPath)) return 0;

      const files = fs.readdirSync(this.outputPath);
      const now = Date.now();
      const maxAge = daysToKeep * 24 * 60 * 60 * 1000;
      let deleted = 0;

      files.forEach(file => {
        if (!file.endsWith('.html')) return;

        const filePath = path.join(this.outputPath, file);
        const stats = fs.statSync(filePath);
        const age = now - stats.mtime.getTime();

        if (age > maxAge) {
          fs.unlinkSync(filePath);
          deleted++;
          logger.info('Deleted old report', { file });
        }
      });

      logger.info(`Deleted ${deleted} old reports`);
      return deleted;
    } catch (error) {
      logger.error('Failed to delete old reports', { error: error.message });
      return 0;
    }
  }
}

export default HtmlGenerator;
