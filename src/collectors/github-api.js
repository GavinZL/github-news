import axios from 'axios';
import config from '../utils/config.js';
import Logger from '../utils/logger.js';
import { retry, sleep } from '../utils/helpers.js';

const logger = new Logger(config.get('logging'));

/**
 * GitHub API Client
 * Fetches additional repository details from GitHub API
 */
class GitHubApiClient {
  constructor(options = {}) {
    this.baseUrl = 'https://api.github.com';
    this.token = options.token || config.get('github.token');
    this.timeout = options.timeout || config.get('scraping.timeout', 30000);
    
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: this.timeout,
      headers: this.getHeaders()
    });
  }

  /**
   * Get request headers
   */
  getHeaders() {
    const headers = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'GitHub-Trending-News-Bot'
    };

    if (this.token) {
      headers['Authorization'] = `token ${this.token}`;
    }

    return headers;
  }

  /**
   * Get repository details
   */
  async getRepository(owner, repo) {
    try {
      const response = await retry(
        () => this.client.get(`/repos/${owner}/${repo}`),
        {
          maxAttempts: 3,
          delay: 1000,
          onRetry: (error, attempt) => {
            logger.warn(`Retrying API request for ${owner}/${repo}, attempt ${attempt}`);
          }
        }
      );

      return this.parseRepositoryData(response.data);
    } catch (error) {
      if (error.response?.status === 404) {
        logger.warn(`Repository not found: ${owner}/${repo}`);
        return null;
      }
      
      logger.error(`Failed to fetch repository: ${owner}/${repo}`, { 
        error: error.message 
      });
      
      return null;
    }
  }

  /**
   * Parse repository data from API response
   */
  parseRepositoryData(data) {
    return {
      repositoryId: data.full_name,
      name: data.name,
      owner: data.owner.login,
      url: data.html_url,
      description: data.description,
      language: data.language,
      stars: data.stargazers_count,
      forks: data.forks_count,
      watchers: data.watchers_count,
      openIssues: data.open_issues_count,
      license: data.license?.spdx_id || null,
      topics: data.topics || [],
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      pushedAt: data.pushed_at,
      size: data.size,
      defaultBranch: data.default_branch,
      homepage: data.homepage,
      archived: data.archived,
      disabled: data.disabled
    };
  }

  /**
   * Get repository contributors
   */
  async getContributors(owner, repo, perPage = 10) {
    try {
      const response = await this.client.get(`/repos/${owner}/${repo}/contributors`, {
        params: { per_page: perPage }
      });

      return response.data.map(contributor => ({
        username: contributor.login,
        contributions: contributor.contributions,
        url: contributor.html_url
      }));
    } catch (error) {
      logger.warn(`Failed to fetch contributors for ${owner}/${repo}`, {
        error: error.message
      });
      return [];
    }
  }

  /**
   * Get repository commit activity
   */
  async getCommitActivity(owner, repo) {
    try {
      const response = await this.client.get(`/repos/${owner}/${repo}/stats/commit_activity`);
      return response.data;
    } catch (error) {
      logger.warn(`Failed to fetch commit activity for ${owner}/${repo}`, {
        error: error.message
      });
      return [];
    }
  }

  /**
   * Get repository languages
   */
  async getLanguages(owner, repo) {
    try {
      const response = await this.client.get(`/repos/${owner}/${repo}/languages`);
      return response.data;
    } catch (error) {
      logger.warn(`Failed to fetch languages for ${owner}/${repo}`, {
        error: error.message
      });
      return {};
    }
  }

  /**
   * Enrich project data with API information
   */
  async enrichProject(project) {
    try {
      const repoData = await this.getRepository(project.owner, project.name);
      
      if (!repoData) {
        return project;
      }

      // Merge scraped data with API data
      return {
        ...project,
        ...repoData,
        // Preserve scraped star growth data
        todayStars: project.todayStars,
        weeklyStars: project.weeklyStars,
        monthlyStars: project.monthlyStars
      };
    } catch (error) {
      logger.error(`Failed to enrich project ${project.repositoryId}`, {
        error: error.message
      });
      return project;
    }
  }

  /**
   * Enrich multiple projects with rate limiting
   */
  async enrichProjects(projects, options = {}) {
    const { concurrency = 5, delay = 200 } = options;
    const enriched = [];

    logger.info(`Enriching ${projects.length} projects with GitHub API data`);

    for (let i = 0; i < projects.length; i += concurrency) {
      const batch = projects.slice(i, i + concurrency);
      
      const promises = batch.map(project => this.enrichProject(project));
      const results = await Promise.all(promises);
      
      enriched.push(...results);

      // Rate limiting delay
      if (i + concurrency < projects.length) {
        await sleep(delay);
      }
    }

    logger.info(`Successfully enriched ${enriched.length} projects`);

    return enriched;
  }

  /**
   * Check rate limit status
   */
  async getRateLimit() {
    try {
      const response = await this.client.get('/rate_limit');
      return response.data.rate;
    } catch (error) {
      logger.error('Failed to check rate limit', { error: error.message });
      return null;
    }
  }

  /**
   * Search repositories
   */
  async searchRepositories(query, options = {}) {
    const {
      sort = 'stars',
      order = 'desc',
      perPage = 30
    } = options;

    try {
      const response = await this.client.get('/search/repositories', {
        params: {
          q: query,
          sort,
          order,
          per_page: perPage
        }
      });

      return response.data.items.map(item => this.parseRepositoryData(item));
    } catch (error) {
      logger.error('Failed to search repositories', { 
        error: error.message,
        query 
      });
      return [];
    }
  }
}

export default GitHubApiClient;
