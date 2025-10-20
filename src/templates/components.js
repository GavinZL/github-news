import { formatNumber, escapeHtml, truncate } from '../utils/helpers.js';

/**
 * Generate summary statistics section
 */
export function generateSummaryStats(stats) {
  if (!stats) return '';

  return `
    <div class="summary-stats">
      <div class="summary-card">
        <div class="value">${stats.totalProjects || 0}</div>
        <div class="label">Total Projects</div>
      </div>
      <div class="summary-card">
        <div class="value">${formatNumber(stats.totalStars || 0)}</div>
        <div class="label">Total Stars</div>
      </div>
      <div class="summary-card">
        <div class="value">${formatNumber(stats.totalGrowth || 0)}</div>
        <div class="label">Stars Today</div>
      </div>
      <div class="summary-card">
        <div class="value">${stats.languageCount || 0}</div>
        <div class="label">Languages</div>
      </div>
    </div>
  `;
}

/**
 * Generate project card HTML
 */
export function generateProjectCard(project, rank = null) {
  const {
    repositoryId,
    name,
    owner,
    url,
    description,
    language,
    stars,
    forks,
    todayStars,
    weeklyStars,
    monthlyStars,
    topics = [],
    trendingScore
  } = project;

  const displayStars = todayStars || weeklyStars || monthlyStars || 0;
  const growthLabel = todayStars ? 'today' : (weeklyStars ? 'this week' : 'this month');

  return `
    <div class="project-card">
      ${rank ? `<div class="project-rank">#${rank}</div>` : ''}
      
      <div class="project-header">
        <a href="${url}" class="project-title" target="_blank">
          ${escapeHtml(owner)}/${escapeHtml(name)}
        </a>
      </div>

      ${description ? `
        <div class="project-description">
          ${escapeHtml(truncate(description, 200))}
        </div>
      ` : ''}

      <div class="project-stats">
        <div class="stat">
          <span class="stat-icon">⭐</span>
          <span class="stat-value">${formatNumber(stars || 0)}</span>
          <span>stars</span>
        </div>

        ${displayStars > 0 ? `
          <div class="stat">
            <span class="trending-indicator">
              🔥 +${formatNumber(displayStars)} ${growthLabel}
            </span>
          </div>
        ` : ''}

        <div class="stat">
          <span class="stat-icon">🍴</span>
          <span class="stat-value">${formatNumber(forks || 0)}</span>
          <span>forks</span>
        </div>

        ${language ? `
          <div class="stat">
            <span class="language-tag">${escapeHtml(language)}</span>
          </div>
        ` : ''}

        ${trendingScore ? `
          <div class="stat">
            <span class="stat-icon">📊</span>
            <span class="stat-value">${trendingScore.toFixed(1)}</span>
            <span>score</span>
          </div>
        ` : ''}
      </div>

      ${topics && topics.length > 0 ? `
        <div class="topics">
          ${topics.slice(0, 5).map(topic => 
            `<span class="topic-tag">${escapeHtml(topic)}</span>`
          ).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

/**
 * Generate section with projects
 */
export function generateSection(title, projects, options = {}) {
  const { showRank = true, limit = null } = options;
  
  const displayProjects = limit ? projects.slice(0, limit) : projects;

  if (displayProjects.length === 0) {
    return '';
  }

  return `
    <div class="section">
      <h2 class="section-title">${escapeHtml(title)}</h2>
      ${displayProjects.map((project, index) => 
        generateProjectCard(project, showRank ? index + 1 : null)
      ).join('')}
    </div>
  `;
}

/**
 * Generate language-specific section
 */
export function generateLanguageSection(language, projects, limit = 5) {
  if (!projects || projects.length === 0) {
    return '';
  }

  const displayProjects = projects.slice(0, limit);

  return `
    <div class="language-section">
      <h3 class="language-header">${escapeHtml(language || 'Unknown')} (${projects.length})</h3>
      ${displayProjects.map((project, index) => 
        generateProjectCard(project, index + 1)
      ).join('')}
    </div>
  `;
}

/**
 * Generate top languages list
 */
export function generateTopLanguages(topLanguages) {
  if (!topLanguages || topLanguages.length === 0) {
    return '';
  }

  return `
    <div class="section">
      <h2 class="section-title">📈 Top Languages</h2>
      <div class="language-stats">
        ${topLanguages.map(({ language, count }) => `
          <div class="language-stat">
            <span class="language-name">${escapeHtml(language)}</span>
            <span class="language-count">${count} projects</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

/**
 * Generate full report content
 */
export function generateReportContent(insights) {
  const { summary, top, byLanguage, rising } = insights;

  let content = '';

  // Summary statistics
  if (summary) {
    content += generateSummaryStats(summary);
  }

  // Top trending projects
  if (top?.byScore && top.byScore.length > 0) {
    content += generateSection('🏆 Top Trending Projects', top.byScore, { 
      showRank: true,
      limit: 25
    });
  }

  // Rising stars (new projects)
  if (rising && rising.length > 0) {
    content += generateSection('🌟 Rising Stars', rising, { 
      showRank: true,
      limit: 10
    });
  }

  // By language sections
  if (byLanguage) {
    const languageEntries = Object.entries(byLanguage)
      .filter(([lang, projects]) => projects.length > 0)
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 10); // Top 10 languages

    if (languageEntries.length > 0) {
      content += '<div class="section"><h2 class="section-title">💻 By Language</h2>';
      
      languageEntries.forEach(([language, projects]) => {
        content += generateLanguageSection(language, projects, 5);
      });
      
      content += '</div>';
    }
  }

  return content;
}
