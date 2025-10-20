/**
 * Base HTML template for trending reports
 */
export default function baseTemplate(content, metadata = {}) {
  const {
    title = 'GitHub Trending Projects',
    generatedDate = new Date().toISOString().split('T')[0],
    timeRange = 'daily',
    projectCount = 0
  } = metadata;

  const timeRangeText = {
    'daily': 'Today',
    'weekly': 'This Week',
    'monthly': 'This Month'
  }[timeRange] || 'Today';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="GitHub Trending Projects - ${timeRangeText}">
  <title>${title} - ${generatedDate}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      line-height: 1.6;
      color: #24292e;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 20px;
    }

    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: white;
      border-radius: 12px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
      overflow: hidden;
    }

    header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 40px;
      text-align: center;
    }

    header h1 {
      font-size: 2.5em;
      margin-bottom: 10px;
      font-weight: 700;
    }

    header .subtitle {
      font-size: 1.2em;
      opacity: 0.9;
    }

    header .meta {
      margin-top: 20px;
      font-size: 0.95em;
      opacity: 0.8;
    }

    .content {
      padding: 40px;
    }

    .section {
      margin-bottom: 50px;
    }

    .section-title {
      font-size: 2em;
      color: #24292e;
      margin-bottom: 20px;
      padding-bottom: 10px;
      border-bottom: 3px solid #667eea;
    }

    .project-card {
      background: #fff;
      border: 1px solid #e1e4e8;
      border-radius: 8px;
      padding: 24px;
      margin-bottom: 20px;
      transition: all 0.3s ease;
      position: relative;
    }

    .project-card:hover {
      box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
      transform: translateY(-2px);
      border-color: #667eea;
    }

    .project-rank {
      position: absolute;
      top: 20px;
      right: 20px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
      font-size: 1.1em;
    }

    .project-header {
      margin-bottom: 15px;
    }

    .project-title {
      font-size: 1.5em;
      color: #0366d6;
      text-decoration: none;
      font-weight: 600;
      display: inline-block;
      margin-bottom: 8px;
    }

    .project-title:hover {
      text-decoration: underline;
    }

    .project-description {
      color: #586069;
      font-size: 1em;
      line-height: 1.5;
      margin-bottom: 15px;
    }

    .project-stats {
      display: flex;
      flex-wrap: wrap;
      gap: 20px;
      margin-bottom: 15px;
    }

    .stat {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 0.9em;
      color: #586069;
    }

    .stat-icon {
      font-weight: bold;
    }

    .stat-value {
      font-weight: 600;
      color: #24292e;
    }

    .stat-growth {
      color: #28a745;
      font-weight: 600;
    }

    .language-tag {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 12px;
      font-size: 0.85em;
      background: #f1f8ff;
      color: #0366d6;
      margin-right: 8px;
    }

    .topics {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 10px;
    }

    .topic-tag {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 12px;
      font-size: 0.8em;
      background: #f6f8fa;
      color: #586069;
      border: 1px solid #e1e4e8;
    }

    .trending-indicator {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 6px 12px;
      background: #d4edda;
      color: #155724;
      border-radius: 6px;
      font-size: 0.9em;
      font-weight: 600;
    }

    .summary-stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin-bottom: 40px;
    }

    .summary-card {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 25px;
      border-radius: 10px;
      text-align: center;
    }

    .summary-card .value {
      font-size: 2.5em;
      font-weight: bold;
      margin-bottom: 5px;
    }

    .summary-card .label {
      font-size: 0.95em;
      opacity: 0.9;
    }

    .language-section {
      margin-bottom: 40px;
    }

    .language-header {
      font-size: 1.5em;
      color: #24292e;
      margin-bottom: 15px;
      padding-left: 10px;
      border-left: 4px solid #667eea;
    }

    footer {
      background: #f6f8fa;
      padding: 30px;
      text-align: center;
      color: #586069;
      border-top: 1px solid #e1e4e8;
    }

    footer a {
      color: #0366d6;
      text-decoration: none;
    }

    footer a:hover {
      text-decoration: underline;
    }

    @media (max-width: 768px) {
      body {
        padding: 10px;
      }

      header h1 {
        font-size: 1.8em;
      }

      .content {
        padding: 20px;
      }

      .project-stats {
        flex-direction: column;
        gap: 10px;
      }

      .summary-stats {
        grid-template-columns: 1fr;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>🚀 GitHub Trending Projects</h1>
      <div class="subtitle">${timeRangeText}'s Hottest Repositories</div>
      <div class="meta">
        Generated on ${generatedDate} • ${projectCount} Projects
      </div>
    </header>

    <div class="content">
      ${content}
    </div>

    <footer>
      <p>
        Generated by <strong>GitHub Trending News</strong><br>
        Data collected from <a href="https://github.com/trending" target="_blank">GitHub Trending</a>
      </p>
      <p style="margin-top: 10px; font-size: 0.9em;">
        Last updated: ${new Date().toISOString()}
      </p>
    </footer>
  </div>
</body>
</html>`;
}
