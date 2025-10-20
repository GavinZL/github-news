import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import config from '../utils/config.js';
import Logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const logger = new Logger(config.get('logging'));

/**
 * Database manager for SQLite
 */
class DatabaseManager {
  constructor(options = {}) {
    this.dbPath = options.path || config.get('storage.path', './data/github-news.db');
    this.db = null;
    this.initialized = false;
  }

  /**
   * Initialize database connection and schema
   */
  initialize() {
    if (this.initialized) return;

    try {
      // Ensure data directory exists
      const dir = path.dirname(this.dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Open database connection
      this.db = new Database(this.dbPath);
      this.db.pragma('journal_mode = WAL');
      
      // Create tables
      this.createTables();
      
      this.initialized = true;
      logger.info('Database initialized successfully', { path: this.dbPath });
    } catch (error) {
      logger.error('Failed to initialize database', { error: error.message });
      throw error;
    }
  }

  /**
   * Create database tables
   */
  createTables() {
    // Projects table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        repository_id TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        owner TEXT NOT NULL,
        url TEXT NOT NULL,
        description TEXT,
        language TEXT,
        stars INTEGER DEFAULT 0,
        forks INTEGER DEFAULT 0,
        watchers INTEGER DEFAULT 0,
        open_issues INTEGER DEFAULT 0,
        contributors INTEGER DEFAULT 0,
        last_update DATETIME,
        created_at DATETIME,
        pushed_at DATETIME,
        license TEXT,
        topics TEXT,
        homepage TEXT,
        archived INTEGER DEFAULT 0,
        disabled INTEGER DEFAULT 0,
        collected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Trending history table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS trending_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        repository_id TEXT NOT NULL,
        stars INTEGER NOT NULL,
        forks INTEGER NOT NULL,
        today_stars INTEGER DEFAULT 0,
        weekly_stars INTEGER DEFAULT 0,
        monthly_stars INTEGER DEFAULT 0,
        trending_score REAL DEFAULT 0,
        record_date DATE NOT NULL,
        time_range TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(repository_id, record_date, time_range)
      )
    `);

    // Create index for trending_history
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_trending_history_repo_date 
      ON trending_history(repository_id, record_date)
    `);

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_trending_history_date 
      ON trending_history(record_date)
    `);

    // Generation logs table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS generation_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_path TEXT NOT NULL,
        file_size INTEGER,
        project_count INTEGER,
        status TEXT NOT NULL,
        error_message TEXT,
        time_range TEXT,
        generated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    logger.info('Database tables created successfully');
  }

  /**
   * Insert or update project
   */
  upsertProject(project) {
    if (!this.initialized) this.initialize();

    const stmt = this.db.prepare(`
      INSERT INTO projects (
        repository_id, name, owner, url, description, language,
        stars, forks, watchers, open_issues, contributors,
        last_update, created_at, pushed_at, license, topics,
        homepage, archived, disabled, collected_at, updated_at
      ) VALUES (
        @repositoryId, @name, @owner, @url, @description, @language,
        @stars, @forks, @watchers, @openIssues, @contributors,
        @updatedAt, @createdAt, @pushedAt, @license, @topics,
        @homepage, @archived, @disabled, @collectedAt, @updatedAt
      )
      ON CONFLICT(repository_id) DO UPDATE SET
        description = @description,
        language = @language,
        stars = @stars,
        forks = @forks,
        watchers = @watchers,
        open_issues = @openIssues,
        contributors = @contributors,
        last_update = @updatedAt,
        pushed_at = @pushedAt,
        license = @license,
        topics = @topics,
        homepage = @homepage,
        archived = @archived,
        disabled = @disabled,
        updated_at = CURRENT_TIMESTAMP
    `);

    try {
      const info = stmt.run({
        repositoryId: project.repositoryId,
        name: project.name,
        owner: project.owner,
        url: project.url,
        description: project.description || null,
        language: project.language || null,
        stars: project.stars || 0,
        forks: project.forks || 0,
        watchers: project.watchers || 0,
        openIssues: project.openIssues || 0,
        contributors: project.contributors || 0,
        updatedAt: project.updatedAt || project.lastUpdate || null,
        createdAt: project.createdAt || null,
        pushedAt: project.pushedAt || null,
        license: project.license || null,
        topics: JSON.stringify(project.topics || []),
        homepage: project.homepage || null,
        archived: project.archived ? 1 : 0,
        disabled: project.disabled ? 1 : 0,
        collectedAt: project.collectedAt || new Date().toISOString()
      });

      return info.changes > 0;
    } catch (error) {
      logger.error('Failed to upsert project', { 
        error: error.message,
        repositoryId: project.repositoryId 
      });
      throw error;
    }
  }

  /**
   * Insert trending history record
   */
  insertTrendingHistory(record) {
    if (!this.initialized) this.initialize();

    const stmt = this.db.prepare(`
      INSERT INTO trending_history (
        repository_id, stars, forks, today_stars, weekly_stars,
        monthly_stars, trending_score, record_date, time_range
      ) VALUES (
        @repositoryId, @stars, @forks, @todayStars, @weeklyStars,
        @monthlyStars, @trendingScore, @recordDate, @timeRange
      )
      ON CONFLICT(repository_id, record_date, time_range) DO UPDATE SET
        stars = @stars,
        forks = @forks,
        today_stars = @todayStars,
        weekly_stars = @weeklyStars,
        monthly_stars = @monthlyStars,
        trending_score = @trendingScore
    `);

    try {
      const info = stmt.run({
        repositoryId: record.repositoryId,
        stars: record.stars || 0,
        forks: record.forks || 0,
        todayStars: record.todayStars || 0,
        weeklyStars: record.weeklyStars || 0,
        monthlyStars: record.monthlyStars || 0,
        trendingScore: record.trendingScore || 0,
        recordDate: record.recordDate || new Date().toISOString().split('T')[0],
        timeRange: record.timeRange || 'daily'
      });

      return info.changes > 0;
    } catch (error) {
      logger.error('Failed to insert trending history', { 
        error: error.message,
        repositoryId: record.repositoryId 
      });
      throw error;
    }
  }

  /**
   * Get project by repository ID
   */
  getProject(repositoryId) {
    if (!this.initialized) this.initialize();

    const stmt = this.db.prepare(`
      SELECT * FROM projects WHERE repository_id = ?
    `);

    const row = stmt.get(repositoryId);
    return row ? this.parseProjectRow(row) : null;
  }

  /**
   * Get trending history for a project
   */
  getTrendingHistory(repositoryId, days = 30) {
    if (!this.initialized) this.initialize();

    const stmt = this.db.prepare(`
      SELECT * FROM trending_history
      WHERE repository_id = ?
        AND record_date >= date('now', '-' || ? || ' days')
      ORDER BY record_date DESC
    `);

    return stmt.all(repositoryId, days);
  }

  /**
   * Get projects by date
   */
  getProjectsByDate(date, timeRange = 'daily') {
    if (!this.initialized) this.initialize();

    const stmt = this.db.prepare(`
      SELECT p.*, th.trending_score, th.today_stars, th.weekly_stars, th.monthly_stars
      FROM projects p
      JOIN trending_history th ON p.repository_id = th.repository_id
      WHERE th.record_date = ? AND th.time_range = ?
      ORDER BY th.trending_score DESC
    `);

    const rows = stmt.all(date, timeRange);
    return rows.map(row => this.parseProjectRow(row));
  }

  /**
   * Parse project row from database
   */
  parseProjectRow(row) {
    return {
      ...row,
      topics: row.topics ? JSON.parse(row.topics) : [],
      archived: row.archived === 1,
      disabled: row.disabled === 1
    };
  }

  /**
   * Insert generation log
   */
  insertGenerationLog(log) {
    if (!this.initialized) this.initialize();

    const stmt = this.db.prepare(`
      INSERT INTO generation_logs (
        file_path, file_size, project_count, status,
        error_message, time_range
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);

    try {
      const info = stmt.run(
        log.filePath,
        log.fileSize || null,
        log.projectCount || 0,
        log.status,
        log.errorMessage || null,
        log.timeRange || 'daily'
      );

      return info.lastInsertRowid;
    } catch (error) {
      logger.error('Failed to insert generation log', { error: error.message });
      throw error;
    }
  }

  /**
   * Clean old data
   */
  cleanOldData(retentionDays = 90) {
    if (!this.initialized) this.initialize();

    try {
      // Clean old trending history
      const deleteHistory = this.db.prepare(`
        DELETE FROM trending_history
        WHERE record_date < date('now', '-' || ? || ' days')
      `);
      
      const historyInfo = deleteHistory.run(retentionDays);
      
      // Clean old generation logs
      const deleteLogs = this.db.prepare(`
        DELETE FROM generation_logs
        WHERE generated_at < datetime('now', '-30 days')
        AND status = 'success'
      `);
      
      const logsInfo = deleteLogs.run();

      logger.info('Cleaned old data', {
        historyDeleted: historyInfo.changes,
        logsDeleted: logsInfo.changes
      });

      return {
        historyDeleted: historyInfo.changes,
        logsDeleted: logsInfo.changes
      };
    } catch (error) {
      logger.error('Failed to clean old data', { error: error.message });
      throw error;
    }
  }

  /**
   * Get database statistics
   */
  getStats() {
    if (!this.initialized) this.initialize();

    const projectsCount = this.db.prepare('SELECT COUNT(*) as count FROM projects').get();
    const historyCount = this.db.prepare('SELECT COUNT(*) as count FROM trending_history').get();
    const logsCount = this.db.prepare('SELECT COUNT(*) as count FROM generation_logs').get();

    return {
      projects: projectsCount.count,
      history: historyCount.count,
      logs: logsCount.count,
      dbPath: this.dbPath,
      dbSize: fs.existsSync(this.dbPath) ? fs.statSync(this.dbPath).size : 0
    };
  }

  /**
   * Close database connection
   */
  close() {
    if (this.db) {
      this.db.close();
      this.initialized = false;
      logger.info('Database connection closed');
    }
  }

  /**
   * Backup database
   */
  backup(backupPath) {
    if (!this.initialized) this.initialize();

    try {
      const dir = path.dirname(backupPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      this.db.backup(backupPath);
      logger.info('Database backed up successfully', { backupPath });
      
      return true;
    } catch (error) {
      logger.error('Failed to backup database', { error: error.message });
      return false;
    }
  }
}

export default DatabaseManager;

