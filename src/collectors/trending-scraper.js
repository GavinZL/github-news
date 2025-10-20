import axios from 'axios';
import * as cheerio from 'cheerio';
import config from '../utils/config.js';
import Logger from '../utils/logger.js';
import { retry, sleep } from '../utils/helpers.js';

const logger = new Logger(config.get('logging'));

/**
 * GitHub Trending Scraper
 * Scrapes trending repositories from GitHub Trending page
 */
class TrendingScraper {
  constructor(options = {}) {
    this.baseUrl = 'https://github.com/trending';
    this.timeout = options.timeout || config.get('scraping.timeout', 30000);
    this.userAgent = options.userAgent || config.get('scraping.userAgent');
    this.retryTimes = options.retryTimes || config.get('scraping.retryTimes', 3);
  }

  /**
   * Fetch trending repositories
   */
  async fetchTrending(options = {}) {
    const {
      language = '',
      since = 'daily',
      spokenLanguage = ''
    } = options;

    const url = this.buildUrl(language, since, spokenLanguage);
    
    logger.info(`Fetching trending from: ${url}`);

    try {
      const html = await retry(
        () => this.fetchPage(url),
        {
          maxAttempts: this.retryTimes,
          delay: 1000,
          onRetry: (error, attempt, waitTime) => {
            logger.warn(`Retry attempt ${attempt} after ${waitTime}ms`, { error: error.message });
          }
        }
      );

      const projects = this.parseHtml(html, since);
      
      logger.info(`Successfully fetched ${projects.length} trending projects`);
      
      return projects;
    } catch (error) {
      logger.error('Failed to fetch trending repositories', { 
        error: error.message,
        url 
      });
      throw error;
    }
  }

  /**
   * Build trending URL
   */
  buildUrl(language, since, spokenLanguage) {
    let url = this.baseUrl;
    
    if (language) {
      url += `/${language}`;
    }
    
    const params = new URLSearchParams();
    if (since) params.append('since', since);
    if (spokenLanguage) params.append('spoken_language_code', spokenLanguage);
    
    const queryString = params.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
    
    return url;
  }

  /**
   * Fetch HTML page
   */
  async fetchPage(url) {
    const response = await axios.get(url, {
      timeout: this.timeout,
      headers: {
        'User-Agent': this.userAgent,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
      }
    });

    return response.data;
  }

  /**
   * Parse HTML to extract project information
   */
  parseHtml(html, timeRange) {
    const $ = cheerio.load(html);
    const projects = [];

    // GitHub trending uses article.Box-row for each repository
    $('article.Box-row').each((index, element) => {
      try {
        const project = this.parseProjectElement($, element, timeRange);
        if (project) {
          projects.push(project);
        }
      } catch (error) {
        logger.warn('Failed to parse project element', { 
          error: error.message,
          index 
        });
      }
    });

    return projects;
  }

  /**
   * Parse individual project element
   */
  parseProjectElement($, element, timeRange) {
    const $el = $(element);

    // Extract repository name and owner
    const repoLink = $el.find('h2 a').attr('href');
    if (!repoLink) return null;

    const [, owner, name] = repoLink.split('/');
    const repositoryId = `${owner}/${name}`;

    // Extract description
    const description = $el.find('p').text().trim() || '';

    // Extract language
    const languageEl = $el.find('[itemprop="programmingLanguage"]');
    const language = languageEl.text().trim() || null;

    // Extract stars
    const starsText = this.extractStarsCount($, $el);
    const stars = this.parseNumber(starsText);

    // Extract forks
    const forksText = this.extractForksCount($, $el);
    const forks = this.parseNumber(forksText);

    // Extract today's stars (or weekly/monthly based on timeRange)
    const todayStarsText = this.extractTodayStars($, $el);
    const todayStars = this.parseNumber(todayStarsText);

    // Extract built by (contributors)
    const builtBy = this.extractBuiltBy($, $el);

    return {
      repositoryId,
      name,
      owner,
      url: `https://github.com${repoLink}`,
      description,
      language,
      stars,
      forks,
      todayStars,
      weeklyStars: timeRange === 'weekly' ? todayStars : null,
      monthlyStars: timeRange === 'monthly' ? todayStars : null,
      contributors: builtBy.length,
      builtBy,
      collectedAt: new Date().toISOString(),
      timeRange
    };
  }

  /**
   * Extract stars count
   */
  extractStarsCount($, $el) {
    const starsEl = $el.find('a[href*="/stargazers"]');
    return starsEl.text().trim();
  }

  /**
   * Extract forks count
   */
  extractForksCount($, $el) {
    const forksEl = $el.find('a[href*="/forks"]');
    return forksEl.text().trim();
  }

  /**
   * Extract today's star count
   */
  extractTodayStars($, $el) {
    // Look for the stars today span
    const todayEl = $el.find('span.d-inline-block.float-sm-right');
    const text = todayEl.text().trim();
    
    // Extract number from text like "1,234 stars today"
    const match = text.match(/[\d,]+/);
    return match ? match[0] : '0';
  }

  /**
   * Extract built by contributors
   */
  extractBuiltBy($, $el) {
    const contributors = [];
    $el.find('a[href*="/"]').each((i, link) => {
      const href = $(link).attr('href');
      if (href && href.startsWith('/') && !href.includes('/trending')) {
        const username = href.split('/')[1];
        if (username && !contributors.includes(username)) {
          contributors.push(username);
        }
      }
    });
    return contributors.slice(0, 5); // Limit to 5
  }

  /**
   * Parse number from string (handles commas)
   */
  parseNumber(str) {
    if (!str) return 0;
    
    // Remove commas and k suffix
    const cleaned = str.replace(/,/g, '').toLowerCase();
    
    if (cleaned.includes('k')) {
      return Math.round(parseFloat(cleaned) * 1000);
    }
    
    return parseInt(cleaned, 10) || 0;
  }

  /**
   * Fetch multiple languages in parallel
   */
  async fetchMultipleLanguages(languages, options = {}) {
    const { concurrency = 5, delay = 1000 } = options;
    const results = [];

    for (let i = 0; i < languages.length; i += concurrency) {
      const batch = languages.slice(i, i + concurrency);
      
      const promises = batch.map(async (lang) => {
        try {
          const projects = await this.fetchTrending({ 
            language: lang === 'all' ? '' : lang,
            since: options.since || 'daily'
          });
          return { language: lang, projects };
        } catch (error) {
          logger.error(`Failed to fetch ${lang}`, { error: error.message });
          return { language: lang, projects: [] };
        }
      });

      const batchResults = await Promise.all(promises);
      results.push(...batchResults);

      // Delay between batches to avoid rate limiting
      if (i + concurrency < languages.length) {
        await sleep(delay);
      }
    }

    return results;
  }
}

export default TrendingScraper;
