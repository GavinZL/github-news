#!/usr/bin/env node

/**
 * Cleanup script
 * Manually run cleanup tasks
 */

import StorageService from '../storage/index.js';
import HtmlGenerator from '../generators/index.js';
import Logger from '../utils/logger.js';
import config from '../utils/config.js';

const logger = new Logger(config.get('logging'));

async function main() {
  const retentionDays = parseInt(process.argv[2]) || 90;

  logger.info('Starting cleanup', { retentionDays });

  try {
    const storage = new StorageService();
    const generator = new HtmlGenerator();

    console.log('\n🧹 Running cleanup tasks...\n');

    // Clean database
    console.log(`Cleaning database records older than ${retentionDays} days...`);
    const dbResult = storage.cleanOldData(retentionDays);
    console.log(`✅ Deleted ${dbResult.historyDeleted} history records`);
    console.log(`✅ Deleted ${dbResult.logsDeleted} log records`);

    // Clean HTML files
    console.log(`\nCleaning HTML reports older than 90 days...`);
    const htmlResult = generator.deleteOldReports(90);
    console.log(`✅ Deleted ${htmlResult} HTML files`);

    console.log('\n✨ Cleanup completed!\n');

    storage.close();
  } catch (error) {
    logger.error('Cleanup failed', { error: error.message });
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

main();
