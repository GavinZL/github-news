#!/usr/bin/env node

/**
 * Status checker script
 * Displays current system status
 */

import StorageService from '../storage/index.js';
import HtmlGenerator from '../generators/index.js';

async function main() {
  try {
    const storage = new StorageService();
    const generator = new HtmlGenerator();

    console.log('\n📊 GitHub Trending News - System Status\n');
    console.log('=' .repeat(50));

    // Database statistics
    const dbStats = storage.getStats();
    console.log('\n💾 Database Statistics:');
    console.log(`  Total Projects: ${dbStats.projects}`);
    console.log(`  History Records: ${dbStats.history}`);
    console.log(`  Generation Logs: ${dbStats.logs}`);
    console.log(`  Database Size: ${(dbStats.dbSize / 1024).toFixed(2)} KB`);
    console.log(`  Database Path: ${dbStats.dbPath}`);

    // Recent reports
    const reports = generator.listReports();
    console.log('\n📄 Recent Reports:');
    if (reports.length > 0) {
      reports.slice(0, 5).forEach((report, index) => {
        const date = report.modifiedAt.toISOString().split('T')[0];
        const size = (report.size / 1024).toFixed(2);
        console.log(`  ${index + 1}. ${report.fileName} (${size} KB) - ${date}`);
      });
    } else {
      console.log('  No reports generated yet');
    }

    // Latest projects
    const latestProjects = storage.getTodayProjects('daily');
    console.log(`\n🚀 Latest Projects (Today): ${latestProjects.length}`);
    if (latestProjects.length > 0) {
      latestProjects.slice(0, 5).forEach((project, index) => {
        console.log(`  ${index + 1}. ${project.repositoryId} - ⭐ ${project.stars?.toLocaleString()}`);
      });
    }

    console.log('\n' + '='.repeat(50) + '\n');

    storage.close();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

main();
