import TrendAnalyzer from '../analyzers/trend-analyzer.js';
import DataProcessor from './data-processor.js';
import Logger from '../utils/logger.js';
import config from '../utils/config.js';

const logger = new Logger(config.get('logging'));

/**
 * Main processor - orchestrates data processing and analysis
 */
class MainProcessor {
  constructor(options = {}) {
    this.analyzer = new TrendAnalyzer(options);
    this.processor = new DataProcessor(options);
  }

  /**
   * Process and analyze collected projects
   */
  async process(projects, historyMap = {}) {
    logger.info(`Starting processing of ${projects.length} projects`);

    try {
      // Step 1: Clean and filter
      const cleaned = this.processor.processProjects(projects);
      logger.info(`Cleaned: ${cleaned.length} projects`);

      // Step 2: Analyze and score
      const analyzed = this.analyzer.analyzeProjects(cleaned, historyMap);
      logger.info(`Analyzed: ${analyzed.length} projects`);

      // Step 3: Generate insights
      const insights = this.generateInsights(analyzed);

      return {
        projects: analyzed,
        insights
      };
    } catch (error) {
      logger.error('Failed to process projects', { error: error.message });
      throw error;
    }
  }

  /**
   * Generate insights from analyzed projects
   */
  generateInsights(projects) {
    const insights = {
      summary: this.processor.getStatistics(projects),
      byLanguage: this.processor.groupByLanguage(projects),
      byCategory: this.processor.groupByCategory(projects),
      rising: this.processor.identifyRisingProjects(projects),
      top: {
        byScore: this.processor.getTopProjects(projects, { sortBy: 'trendingScore', limit: 10 }),
        byStars: this.processor.getTopProjects(projects, { sortBy: 'stars', limit: 10 }),
        byGrowth: this.processor.getTopProjects(projects, { sortBy: 'todayStars', limit: 10 })
      }
    };

    return insights;
  }

  /**
   * Get language-specific insights
   */
  getLanguageInsights(projects, language) {
    const filtered = projects.filter(p => 
      (p.language || '').toLowerCase() === language.toLowerCase()
    );

    if (filtered.length === 0) {
      return null;
    }

    return {
      language,
      count: filtered.length,
      projects: filtered,
      statistics: this.processor.getStatistics(filtered),
      top: this.processor.getTopProjects(filtered, { limit: 5 })
    };
  }
}

export default MainProcessor;
