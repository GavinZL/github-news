import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config();

/**
 * Load and merge configuration files
 */
class ConfigManager {
  constructor() {
    this.env = process.env.NODE_ENV || 'development';
    this.config = this.loadConfig();
  }

  loadConfig() {
    const configDir = path.join(__dirname, '../config');
    
    // Load default config
    const defaultConfig = this.loadJsonFile(path.join(configDir, 'default.json'));
    
    // Load environment-specific config
    const envConfigPath = path.join(configDir, `${this.env}.json`);
    const envConfig = fs.existsSync(envConfigPath) 
      ? this.loadJsonFile(envConfigPath) 
      : {};
    
    // Merge configs (env config overrides default)
    const merged = this.deepMerge(defaultConfig, envConfig);
    
    // Override with environment variables
    return this.applyEnvVariables(merged);
  }

  loadJsonFile(filePath) {
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(content);
    } catch (error) {
      console.error(`Failed to load config file: ${filePath}`, error.message);
      return {};
    }
  }

  deepMerge(target, source) {
    const result = { ...target };
    
    for (const key in source) {
      if (source[key] instanceof Object && !Array.isArray(source[key])) {
        result[key] = this.deepMerge(result[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
    
    return result;
  }

  applyEnvVariables(config) {
    // Override with environment variables
    if (process.env.GITHUB_TOKEN) {
      config.github = config.github || {};
      config.github.token = process.env.GITHUB_TOKEN;
    }
    
    if (process.env.DATABASE_URL) {
      config.storage.url = process.env.DATABASE_URL;
    }
    
    if (process.env.ADMIN_EMAIL) {
      config.admin = config.admin || {};
      config.admin.email = process.env.ADMIN_EMAIL;
    }
    
    return config;
  }

  get(key, defaultValue = null) {
    const keys = key.split('.');
    let value = this.config;
    
    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        return defaultValue;
      }
    }
    
    return value;
  }

  getAll() {
    return { ...this.config };
  }
}

// Singleton instance
const configManager = new ConfigManager();

export default configManager;
