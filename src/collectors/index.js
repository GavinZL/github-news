import TrendingScraper from './trending-scraper.js';
import GitHubApiClient from './github-api.js';
import config from '../utils/config.js';
import Logger from '../utils/logger.js';

const logger = new Logger(config.get('logging'));

/**
 * Main data collector
 * Orchestrates data collection from multiple sources
 */
class DataCollector {
  constructor(options = {}) {
    this.scraper = new TrendingScraper(options);
    this.apiClient = new GitHubApiClient(options);
    this.config = config.getAll();
  }

  /**
   * Collect trending projects
   */
  async collectTrending(options = {}) {
    const {
      timeRange = this.config.scraping.timeRange,
      languages = this.config.scraping.languages,
      maxProjects = this.config.scraping.maxProjects,
      enrichWithApi = true
    } = options;

    logger.info('Starting trending collection', { timeRange, languages });

    try {
      // Fetch trending for specified languages
      let allProjects = [];

      if (languages.includes('all')) {
        // Fetch all languages
        const projects = await this.scraper.fetchTrending({ since: timeRange });
        allProjects = projects;
      } else {
        // Fetch multiple languages
        const results = await this.scraper.fetchMultipleLanguages(languages, {
          since: timeRange,
          concurrency: this.config.scraping.concurrency,
          delay: this.config.scraping.requestDelay
        });

        // Flatten and deduplicate
        allProjects = this.deduplicateProjects(
          results.flatMap(r => r.projects)
        );
      }

      logger.info(`Collected ${allProjects.length} projects from trending`);

      // Limit to max projects
      const limitedProjects = allProjects.slice(0, maxProjects);

      // Enrich with GitHub API if enabled
      if (enrichWithApi && this.apiClient.token) {
        logger.info('Enriching projects with GitHub API data');
        const enriched = await this.apiClient.enrichProjects(limitedProjects, {
          concurrency: this.config.scraping.concurrency,
          delay: this.config.scraping.requestDelay
        });
        return enriched;
      }

      return limitedProjects;
    } catch (error) {
      logger.error('Failed to collect trending projects', { 
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Deduplicate projects by repository ID
   */
  deduplicateProjects(projects) {
    const seen = new Set();
    return projects.filter(project => {
      if (seen.has(project.repositoryId)) {
        return false;
      }
      seen.add(project.repositoryId);
      return true;
    });
  }

  /**
   * Collect projects for specific language
   */
  async collectByLanguage(language, options = {}) {
    const {
      timeRange = 'daily',
      enrichWithApi = true
    } = options;

    logger.info(`Collecting trending for language: ${language}`);

    try {
      const projects = await this.scraper.fetchTrending({
        language: language === 'all' ? '' : language,
        since: timeRange
      });

      if (enrichWithApi && this.apiClient.token) {
        return await this.apiClient.enrichProjects(projects);
      }

      return projects;
    } catch (error) {
      logger.error(`Failed to collect trending for ${language}`, {
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Get collection statistics
   */
  async getStats() {
    try {
      const rateLimit = await this.apiClient.getRateLimit();
      
      return {
        apiToken: !!this.apiClient.token,
        rateLimit: rateLimit ? {
          limit: rateLimit.limit,
          remaining: rateLimit.remaining,
          reset: new Date(rateLimit.reset * 1000).toISOString()
        } : null,
        config: {
          maxProjects: this.config.scraping.maxProjects,
          timeRange: this.config.scraping.timeRange,
          languages: this.config.scraping.languages
        }
      };
    } catch (error) {
      logger.error('Failed to get stats', { error: error.message });
      return null;
    }
  }
}

export default DataCollector;
