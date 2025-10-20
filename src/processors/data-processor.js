import Logger from '../utils/logger.js';
import config from '../utils/config.js';
import { groupBy } from '../utils/helpers.js';

const logger = new Logger(config.get('logging'));

/**
 * Data processor - filters, cleans, and transforms project data
 */
class DataProcessor {
  constructor(options = {}) {
    this.minStars = options.minStars || 0;
    this.excludeArchived = options.excludeArchived !== false;
    this.excludeDisabled = options.excludeDisabled !== false;
  }

  /**
   * Process and clean projects data
   */
  processProjects(projects) {
    logger.info(`Processing ${projects.length} projects`);

    let processed = [...projects];

    // Filter
    processed = this.filterProjects(processed);

    // Deduplicate
    processed = this.deduplicateProjects(processed);

    // Clean
    processed = this.cleanProjects(processed);

    logger.info(`Processed ${processed.length} projects`);

    return processed;
  }

  /**
   * Filter projects based on criteria
   */
  filterProjects(projects) {
    return projects.filter(project => {
      // Filter by minimum stars
      if (this.minStars > 0 && (project.stars || 0) < this.minStars) {
        return false;
      }

      // Filter archived repositories
      if (this.excludeArchived && project.archived) {
        return false;
      }

      // Filter disabled repositories
      if (this.excludeDisabled && project.disabled) {
        return false;
      }

      // Must have valid repository ID
      if (!project.repositoryId || !project.name || !project.owner) {
        return false;
      }

      return true;
    });
  }

  /**
   * Deduplicate projects by repository ID
   */
  deduplicateProjects(projects) {
    const seen = new Map();

    projects.forEach(project => {
      const existing = seen.get(project.repositoryId);
      
      if (!existing) {
        seen.set(project.repositoryId, project);
      } else {
        // Keep the one with more complete data
        if (this.isMoreComplete(project, existing)) {
          seen.set(project.repositoryId, project);
        }
      }
    });

    return Array.from(seen.values());
  }

  /**
   * Check if project1 has more complete data than project2
   */
  isMoreComplete(project1, project2) {
    const fields = ['description', 'language', 'license', 'topics', 'createdAt', 'updatedAt'];
    
    let score1 = 0;
    let score2 = 0;

    fields.forEach(field => {
      if (project1[field]) score1++;
      if (project2[field]) score2++;
    });

    return score1 > score2;
  }

  /**
   * Clean and normalize project data
   */
  cleanProjects(projects) {
    return projects.map(project => this.cleanProject(project));
  }

  /**
   * Clean individual project
   */
  cleanProject(project) {
    return {
      ...project,
      // Trim strings
      name: project.name?.trim(),
      owner: project.owner?.trim(),
      description: project.description?.trim() || '',
      language: project.language?.trim() || null,
      
      // Ensure numbers
      stars: parseInt(project.stars) || 0,
      forks: parseInt(project.forks) || 0,
      watchers: parseInt(project.watchers) || 0,
      openIssues: parseInt(project.openIssues) || 0,
      contributors: parseInt(project.contributors) || 0,
      todayStars: parseInt(project.todayStars) || 0,
      weeklyStars: parseInt(project.weeklyStars) || 0,
      monthlyStars: parseInt(project.monthlyStars) || 0,
      
      // Ensure arrays
      topics: Array.isArray(project.topics) ? project.topics : [],
      builtBy: Array.isArray(project.builtBy) ? project.builtBy : [],
      
      // Ensure booleans
      archived: !!project.archived,
      disabled: !!project.disabled
    };
  }

  /**
   * Group projects by language
   */
  groupByLanguage(projects) {
    const grouped = groupBy(projects, 'language');
    
    // Sort each group by trending score
    Object.keys(grouped).forEach(lang => {
      grouped[lang].sort((a, b) => (b.trendingScore || 0) - (a.trendingScore || 0));
    });

    return grouped;
  }

  /**
   * Group projects by category based on topics
   */
  groupByCategory(projects) {
    const categories = {
      'AI/ML': ['machine-learning', 'artificial-intelligence', 'deep-learning', 'neural-network', 'ai', 'ml'],
      'Web Development': ['web', 'frontend', 'backend', 'fullstack', 'javascript', 'react', 'vue', 'angular'],
      'Mobile': ['android', 'ios', 'mobile', 'react-native', 'flutter'],
      'DevOps': ['devops', 'docker', 'kubernetes', 'ci-cd', 'deployment'],
      'Database': ['database', 'sql', 'nosql', 'mongodb', 'postgresql'],
      'Security': ['security', 'authentication', 'encryption', 'cybersecurity'],
      'Tools': ['cli', 'tool', 'utility', 'productivity'],
      'Framework': ['framework', 'library'],
      'Other': []
    };

    const categorized = {};
    
    projects.forEach(project => {
      const topics = project.topics || [];
      const description = (project.description || '').toLowerCase();
      
      let assigned = false;
      
      for (const [category, keywords] of Object.entries(categories)) {
        if (category === 'Other') continue;
        
        const matches = keywords.some(keyword => 
          topics.some(topic => topic.toLowerCase().includes(keyword)) ||
          description.includes(keyword)
        );
        
        if (matches) {
          if (!categorized[category]) categorized[category] = [];
          categorized[category].push(project);
          assigned = true;
          break;
        }
      }
      
      if (!assigned) {
        if (!categorized['Other']) categorized['Other'] = [];
        categorized['Other'].push(project);
      }
    });

    return categorized;
  }

  /**
   * Identify new/rising projects
   */
  identifyRisingProjects(projects, threshold = 30) {
    // Projects created within threshold days with high growth
    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() - threshold);

    return projects.filter(project => {
      if (!project.createdAt) return false;
      
      const createdDate = new Date(project.createdAt);
      const isNew = createdDate >= thresholdDate;
      const hasHighGrowth = (project.todayStars || 0) > 10;
      
      return isNew && hasHighGrowth;
    });
  }

  /**
   * Get top projects by various metrics
   */
  getTopProjects(projects, options = {}) {
    const {
      limit = 10,
      sortBy = 'trendingScore'
    } = options;

    const sorted = [...projects].sort((a, b) => {
      const aValue = a[sortBy] || 0;
      const bValue = b[sortBy] || 0;
      return bValue - aValue;
    });

    return sorted.slice(0, limit);
  }

  /**
   * Calculate statistics
   */
  getStatistics(projects) {
    if (projects.length === 0) {
      return null;
    }

    const languages = groupBy(projects, 'language');
    const topLanguages = Object.entries(languages)
      .map(([lang, projs]) => ({ language: lang || 'Unknown', count: projs.length }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const totalStars = projects.reduce((sum, p) => sum + (p.stars || 0), 0);
    const totalForks = projects.reduce((sum, p) => sum + (p.forks || 0), 0);
    const totalGrowth = projects.reduce((sum, p) => sum + (p.todayStars || 0), 0);

    return {
      totalProjects: projects.length,
      totalStars,
      totalForks,
      totalGrowth,
      avgStars: Math.round(totalStars / projects.length),
      avgForks: Math.round(totalForks / projects.length),
      avgGrowth: Math.round(totalGrowth / projects.length),
      topLanguages,
      languageCount: Object.keys(languages).length
    };
  }
}

export default DataProcessor;
