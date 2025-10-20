import Logger from '../utils/logger.js';
import config from '../utils/config.js';
import { daysBetween } from '../utils/helpers.js';

const logger = new Logger(config.get('logging'));

/**
 * Trend analyzer - calculates trending scores for projects
 */
class TrendAnalyzer {
  constructor(options = {}) {
    this.weights = options.weights || config.get('analysis.weights', {
      growthRate: 0.4,
      totalStars: 0.2,
      forkRate: 0.15,
      activeness: 0.15,
      contributors: 0.1
    });
    
    this.minStarsThreshold = options.minStarsThreshold || 
      config.get('analysis.minStarsThreshold', 10);
  }

  /**
   * Calculate trending score for a project
   */
  calculateTrendingScore(project, history = []) {
    try {
      const growthScore = this.calculateGrowthScore(project, history);
      const starsScore = this.calculateStarsScore(project);
      const forkScore = this.calculateForkScore(project);
      const activenessScore = this.calculateActivenessScore(project);
      const contributorsScore = this.calculateContributorsScore(project);

      const trendingScore = 
        growthScore * this.weights.growthRate +
        starsScore * this.weights.totalStars +
        forkScore * this.weights.forkRate +
        activenessScore * this.weights.activeness +
        contributorsScore * this.weights.contributors;

      return Math.round(trendingScore * 100) / 100;
    } catch (error) {
      logger.error('Failed to calculate trending score', {
        repositoryId: project.repositoryId,
        error: error.message
      });
      return 0;
    }
  }

  /**
   * Calculate growth rate score (0-100)
   */
  calculateGrowthScore(project, history) {
    const todayStars = project.todayStars || 0;
    const weeklyStars = project.weeklyStars || 0;
    const monthlyStars = project.monthlyStars || 0;

    // Use the most relevant growth metric
    let growth = todayStars;
    let days = 1;

    if (project.timeRange === 'weekly') {
      growth = weeklyStars;
      days = 7;
    } else if (project.timeRange === 'monthly') {
      growth = monthlyStars;
      days = 30;
    }

    // Calculate daily average growth rate
    const dailyGrowth = growth / days;

    // Use logarithmic scale to normalize extreme values
    // Score = 100 * log(growth + 1) / log(1000)
    // This gives a score of 100 for ~1000 stars/day, 50 for ~31 stars/day
    const score = Math.min(100, (Math.log(dailyGrowth + 1) / Math.log(1000)) * 100);

    return score;
  }

  /**
   * Calculate total stars score (0-100)
   */
  calculateStarsScore(project) {
    const stars = project.stars || 0;

    if (stars < this.minStarsThreshold) {
      return 0;
    }

    // Logarithmic scale
    // Score = 100 * log(stars) / log(100000)
    // This gives a score of 100 for 100k+ stars, 50 for ~316 stars
    const score = Math.min(100, (Math.log(stars) / Math.log(100000)) * 100);

    return score;
  }

  /**
   * Calculate fork rate score (0-100)
   */
  calculateForkScore(project) {
    const stars = project.stars || 0;
    const forks = project.forks || 0;

    if (stars === 0) return 0;

    // Fork to star ratio (typically 0.1 - 0.3 for active projects)
    const forkRate = forks / stars;

    // Optimal fork rate is around 0.2 (20%)
    // Score higher for rates between 0.1 and 0.3
    let score;
    if (forkRate < 0.05) {
      score = forkRate * 400; // 0-20
    } else if (forkRate <= 0.3) {
      score = 40 + (forkRate - 0.05) * 240; // 20-100
    } else {
      score = 100 - Math.min(50, (forkRate - 0.3) * 100); // 100-50
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Calculate activeness score based on last update (0-100)
   */
  calculateActivenessScore(project) {
    if (!project.pushedAt && !project.updatedAt) {
      return 50; // Default score if no date available
    }

    const lastUpdate = new Date(project.pushedAt || project.updatedAt);
    const now = new Date();
    const daysSinceUpdate = daysBetween(lastUpdate, now);

    // Score based on recency
    if (daysSinceUpdate <= 1) return 100;
    if (daysSinceUpdate <= 7) return 90;
    if (daysSinceUpdate <= 14) return 80;
    if (daysSinceUpdate <= 30) return 70;
    if (daysSinceUpdate <= 60) return 50;
    if (daysSinceUpdate <= 90) return 30;
    if (daysSinceUpdate <= 180) return 20;
    return 10;
  }

  /**
   * Calculate contributors score (0-100)
   */
  calculateContributorsScore(project) {
    const contributors = project.contributors || 0;

    if (contributors === 0) return 0;

    // Logarithmic scale
    // Score = 100 * log(contributors + 1) / log(100)
    // This gives a score of 100 for 100+ contributors, 50 for ~9 contributors
    const score = Math.min(100, (Math.log(contributors + 1) / Math.log(100)) * 100);

    return score;
  }

  /**
   * Analyze and score multiple projects
   */
  analyzeProjects(projects, historyMap = {}) {
    logger.info(`Analyzing ${projects.length} projects`);

    const analyzed = projects.map(project => {
      const history = historyMap[project.repositoryId] || [];
      const trendingScore = this.calculateTrendingScore(project, history);

      return {
        ...project,
        trendingScore,
        scores: {
          growth: this.calculateGrowthScore(project, history),
          stars: this.calculateStarsScore(project),
          forkRate: this.calculateForkScore(project),
          activeness: this.calculateActivenessScore(project),
          contributors: this.calculateContributorsScore(project)
        }
      };
    });

    // Sort by trending score
    analyzed.sort((a, b) => b.trendingScore - a.trendingScore);

    logger.info('Project analysis complete');

    return analyzed;
  }

  /**
   * Get statistics for analyzed projects
   */
  getAnalysisStats(projects) {
    if (projects.length === 0) {
      return null;
    }

    const scores = projects.map(p => p.trendingScore);
    const totalStars = projects.reduce((sum, p) => sum + (p.stars || 0), 0);
    const totalGrowth = projects.reduce((sum, p) => sum + (p.todayStars || 0), 0);

    return {
      count: projects.length,
      avgScore: scores.reduce((a, b) => a + b, 0) / scores.length,
      maxScore: Math.max(...scores),
      minScore: Math.min(...scores),
      totalStars,
      totalGrowth,
      avgStars: totalStars / projects.length,
      avgGrowth: totalGrowth / projects.length
    };
  }
}

export default TrendAnalyzer;
