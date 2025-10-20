# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-01-15

### Added

#### Core Features
- **Data Collection Module**
  - GitHub Trending page scraper using Cheerio
  - GitHub API client for enriched data
  - Support for multiple time ranges (daily, weekly, monthly)
  - Support for language filtering
  - Concurrent data collection with rate limiting
  - Retry mechanism with exponential backoff

- **Data Processing Module**
  - Data cleaning and validation
  - Deduplication logic
  - Project filtering by criteria
  - Grouping by language and category
  - Rising projects identification

- **Trend Analysis Module**
  - Trending score calculation algorithm
  - Multi-factor scoring system (growth rate, stars, forks, activeness, contributors)
  - Configurable weight system
  - Historical trend analysis support

- **Storage Layer**
  - SQLite database integration
  - Three main tables: projects, trending_history, generation_logs
  - Automatic schema creation
  - Data retention and cleanup policies
  - Database backup functionality

- **HTML Generation Module**
  - Beautiful responsive HTML templates
  - Project cards with rich information
  - Summary statistics display
  - Language-based grouping
  - Rising stars section
  - Mobile-friendly design

- **Task Scheduling**
  - Cron-based job scheduler
  - Daily collection jobs
  - Weekly collection jobs
  - Daily HTML generation
  - Weekly HTML generation
  - Automatic data cleanup
  - Timezone support

#### Configuration
- Environment-based configuration system
- Default, development, and production configs
- Environment variable support for sensitive data
- Configurable scraping parameters
- Configurable scheduling
- Configurable output paths

#### CLI Scripts
- `npm start` - Start scheduled service
- `npm run collect` - Manual data collection
- `npm run generate` - Manual HTML generation
- Status checker script
- Cleanup script

#### Deployment
- Docker support with Dockerfile
- Docker Compose configuration
- PM2 ecosystem configuration
- systemd service example
- Installation script

#### Documentation
- Comprehensive README with quick start guide
- Detailed deployment guide (DEPLOYMENT.md)
- API documentation (API.md)
- Contributing guidelines (CONTRIBUTING.md)
- Architecture design documentation

#### Testing
- Jest testing framework setup
- Unit tests for utility functions
- Test coverage configuration

### Technical Stack
- **Runtime**: Node.js 16+
- **Database**: SQLite (better-sqlite3)
- **Scraping**: Cheerio, Axios
- **Scheduling**: node-cron
- **Testing**: Jest

### Project Structure
```
github-news/
├── src/
│   ├── collectors/        # Data collection
│   ├── processors/        # Data processing
│   ├── analyzers/         # Trend analysis
│   ├── generators/        # HTML generation
│   ├── storage/          # Database layer
│   ├── schedulers/       # Task scheduling
│   ├── templates/        # HTML templates
│   ├── utils/            # Utilities
│   ├── config/           # Configuration
│   └── scripts/          # CLI scripts
├── data/                 # Database files
├── output/              # Generated HTML
├── logs/                # Log files
└── tests/               # Test files
```

### Performance
- Concurrent data collection (configurable)
- Request rate limiting to avoid API throttling
- Efficient database queries with indexes
- Automatic cleanup of old data
- Memory-efficient stream processing

### Security
- Environment variables for sensitive data
- HTML escaping to prevent XSS
- Parameterized database queries
- .gitignore for sensitive files
- Secure default configurations

### Known Limitations
- Scraper depends on GitHub Trending page structure
- GitHub API rate limits (60/hour without token, 5000/hour with token)
- SQLite may not be suitable for very high concurrency
- No web interface yet (CLI and scheduled jobs only)

## [Unreleased]

### Planned Features
- Web dashboard for viewing reports
- Email notification support
- Telegram bot integration
- Multiple data sources (GitLab, Gitee)
- GraphQL API for data access
- Advanced filtering and search
- Custom report templates
- Data export (JSON, CSV)
- Real-time trending updates
- User authentication system
- API endpoint for external access

### Planned Improvements
- Enhanced error recovery
- Better caching strategies
- PostgreSQL support as alternative database
- Improved test coverage
- Performance optimizations
- Better documentation
- More language support in UI

---

## Version History

- **1.0.0** - Initial release with core functionality
