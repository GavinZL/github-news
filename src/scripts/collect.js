#!/usr/bin/env node

/**
 * Manual collection script
 * Runs data collection without scheduling
 */

import DataCollector from '../collectors/index.js';
import MainProcessor from '../processors/index.js';
import StorageService from '../storage/index.js';
import Logger from '../utils/logger.js';
import config from '../utils/config.js';

const logger = new Logger(config.get('logging'));

async function main() {
  const timeRange = process.argv[2] || 'daily';
  const enrichWithApi = process.argv.includes('--no-api') ? false : true;

  logger.info('Starting manual collection', { timeRange, enrichWithApi });

  try {
    // Initialize services
    const collector = new DataCollector();
    const processor = new MainProcessor();
    const storage = new StorageService();

    // Collect projects
    logger.info('Collecting trending projects...');
    const projects = await collector.collectTrending({
      timeRange,
      enrichWithApi
    });

    logger.info(`Collected ${projects.length} projects`);

    // Process and analyze
    logger.info('Processing and analyzing projects...');
    const { projects: analyzed, insights } = await processor.process(projects);

    logger.info(`Analyzed ${analyzed.length} projects`);

    // Display summary
    if (insights.summary) {
      console.log('\n📊 Summary Statistics:');
      console.log(`  Total Projects: ${insights.summary.totalProjects}`);
      console.log(`  Total Stars: ${insights.summary.totalStars?.toLocaleString()}`);
      console.log(`  Total Growth: ${insights.summary.totalGrowth?.toLocaleString()}`);
      console.log(`  Languages: ${insights.summary.languageCount}`);
    }

    // Display top projects
    if (insights.top?.byScore && insights.top.byScore.length > 0) {
      console.log('\n🏆 Top 5 Trending Projects:');
      insights.top.byScore.slice(0, 5).forEach((project, index) => {
        console.log(`  ${index + 1}. ${project.repositoryId}`);
        console.log(`     ⭐ ${project.stars?.toLocaleString()} stars (+${project.todayStars || 0} today)`);
        console.log(`     📊 Score: ${project.trendingScore?.toFixed(1)}`);
      });
    }

    // Save to database
    logger.info('Saving to database...');
    const saveResult = await storage.saveProjects(analyzed, timeRange);

    console.log(`\n✅ Saved ${saveResult.saved} projects to database`);
    if (saveResult.errors > 0) {
      console.log(`⚠️  ${saveResult.errors} errors occurred`);
    }

    // Cleanup
    storage.close();

    logger.info('Collection completed successfully');
  } catch (error) {
    logger.error('Collection failed', { error: error.message });
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

main();
