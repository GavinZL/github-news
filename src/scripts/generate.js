#!/usr/bin/env node

/**
 * Manual HTML generation script
 * Generates HTML report from existing database data
 */

import MainProcessor from '../processors/index.js';
import StorageService from '../storage/index.js';
import HtmlGenerator from '../generators/index.js';
import Logger from '../utils/logger.js';
import config from '../utils/config.js';
import { formatDate } from '../utils/helpers.js';

const logger = new Logger(config.get('logging'));

async function main() {
  const timeRange = process.argv[2] || 'daily';
  const date = process.argv[3] || formatDate();

  logger.info('Starting manual HTML generation', { timeRange, date });

  try {
    // Initialize services
    const processor = new MainProcessor();
    const storage = new StorageService();
    const generator = new HtmlGenerator();

    // Get projects from database
    logger.info('Loading projects from database...');
    const projects = storage.getProjectsByDate(date, timeRange);

    if (projects.length === 0) {
      console.log(`\n⚠️  No projects found for ${date} (${timeRange})`);
      console.log('Please run collection first: npm run collect');
      storage.close();
      return;
    }

    logger.info(`Loaded ${projects.length} projects`);

    // Process to get insights
    logger.info('Processing projects...');
    const { insights } = await processor.process(projects);

    // Display summary
    if (insights.summary) {
      console.log('\n📊 Report Summary:');
      console.log(`  Projects: ${insights.summary.totalProjects}`);
      console.log(`  Total Stars: ${insights.summary.totalStars?.toLocaleString()}`);
      console.log(`  Languages: ${insights.summary.languageCount}`);
    }

    // Generate HTML
    logger.info('Generating HTML report...');
    const result = await generator.generate(insights, { timeRange, date });

    if (result.status === 'success') {
      console.log(`\n✅ HTML report generated successfully`);
      console.log(`   File: ${result.filePath}`);
      console.log(`   Size: ${(result.fileSize / 1024).toFixed(2)} KB`);
      console.log(`   Projects: ${result.projectCount}`);

      // Log generation
      storage.logGeneration(result);
    } else {
      console.log(`\n❌ HTML generation failed`);
      console.log(`   Error: ${result.errorMessage}`);
    }

    // Cleanup
    storage.close();

    logger.info('HTML generation completed');
  } catch (error) {
    logger.error('HTML generation failed', { error: error.message });
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

main();
