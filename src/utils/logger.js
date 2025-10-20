import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOG_LEVELS = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3
};

/**
 * Simple logger utility
 */
class Logger {
  constructor(options = {}) {
    this.level = options.level || 'info';
    this.directory = options.directory || './logs';
    this.maxFiles = options.maxFiles || 30;
    
    this.ensureLogDirectory();
  }

  ensureLogDirectory() {
    const logDir = path.resolve(this.directory);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
  }

  shouldLog(level) {
    return LOG_LEVELS[level] >= LOG_LEVELS[this.level];
  }

  formatMessage(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const metaStr = Object.keys(meta).length > 0 ? JSON.stringify(meta) : '';
    return `[${timestamp}] [${level.toUpperCase()}] ${message} ${metaStr}`.trim();
  }

  writeToFile(level, message) {
    try {
      const date = new Date().toISOString().split('T')[0];
      const logFile = path.join(this.directory, `${date}.log`);
      fs.appendFileSync(logFile, message + '\n');
      
      // Clean old log files
      this.cleanOldLogs();
    } catch (error) {
      console.error('Failed to write log:', error.message);
    }
  }

  cleanOldLogs() {
    try {
      const files = fs.readdirSync(this.directory);
      const logFiles = files
        .filter(f => f.endsWith('.log'))
        .map(f => ({
          name: f,
          path: path.join(this.directory, f),
          time: fs.statSync(path.join(this.directory, f)).mtime.getTime()
        }))
        .sort((a, b) => b.time - a.time);

      // Remove old files
      if (logFiles.length > this.maxFiles) {
        logFiles.slice(this.maxFiles).forEach(file => {
          fs.unlinkSync(file.path);
        });
      }
    } catch (error) {
      // Ignore cleanup errors
    }
  }

  log(level, message, meta = {}) {
    if (!this.shouldLog(level)) return;

    const formatted = this.formatMessage(level, message, meta);
    
    // Console output
    console.log(formatted);
    
    // File output
    this.writeToFile(level, formatted);
  }

  debug(message, meta) {
    this.log('debug', message, meta);
  }

  info(message, meta) {
    this.log('info', message, meta);
  }

  warn(message, meta) {
    this.log('warn', message, meta);
  }

  error(message, meta) {
    this.log('error', message, meta);
  }
}

export default Logger;
