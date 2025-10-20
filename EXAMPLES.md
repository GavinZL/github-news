# 使用示例

本文档提供实际的代码使用示例。

## 基础使用

### 1. 采集 GitHub Trending 项目

```javascript
import DataCollector from './src/collectors/index.js';

const collector = new DataCollector();

// 采集每日趋势
const projects = await collector.collectTrending({
  timeRange: 'daily',
  maxProjects: 25,
  enrichWithApi: true
});

console.log(`采集到 ${projects.length} 个项目`);
console.log('第一个项目:', projects[0]);
```

**输出示例:**
```javascript
{
  repositoryId: 'facebook/react',
  name: 'react',
  owner: 'facebook',
  url: 'https://github.com/facebook/react',
  description: 'A declarative, efficient, and flexible JavaScript library...',
  language: 'JavaScript',
  stars: 200000,
  forks: 40000,
  todayStars: 150,
  trendingScore: 85.5
}
```

### 2. 数据处理和分析

```javascript
import MainProcessor from './src/processors/index.js';

const processor = new MainProcessor();

// 处理项目数据
const { projects, insights } = await processor.process(rawProjects);

// 查看洞察数据
console.log('总项目数:', insights.summary.totalProjects);
console.log('总 Stars:', insights.summary.totalStars);
console.log('语言分布:', insights.summary.topLanguages);

// 查看 Top 5 项目
console.log('\nTop 5 热门项目:');
insights.top.byScore.slice(0, 5).forEach((project, index) => {
  console.log(`${index + 1}. ${project.repositoryId}`);
  console.log(`   Score: ${project.trendingScore}`);
  console.log(`   Stars: ${project.stars}`);
});
```

### 3. 保存到数据库

```javascript
import StorageService from './src/storage/index.js';

const storage = new StorageService();

// 保存项目
const result = await storage.saveProjects(projects, 'daily');

console.log(`成功保存 ${result.saved} 个项目`);
console.log(`错误: ${result.errors} 个`);

// 查询今天的项目
const todayProjects = storage.getTodayProjects('daily');
console.log(`今天有 ${todayProjects.length} 个项目`);

// 查询指定日期的项目
const dateProjects = storage.getProjectsByDate('2024-01-15', 'daily');

// 获取项目详情和历史
const projectWithHistory = storage.getProjectWithHistory('facebook/react', 30);
console.log('项目历史:', projectWithHistory.history);
```

### 4. 生成 HTML 报告

```javascript
import HtmlGenerator from './src/generators/index.js';
import { formatDate } from './src/utils/helpers.js';

const generator = new HtmlGenerator();

// 生成报告
const result = await generator.generate(insights, {
  timeRange: 'daily',
  date: formatDate()
});

if (result.status === 'success') {
  console.log('报告已生成:', result.filePath);
  console.log('文件大小:', result.fileSize, 'bytes');
  console.log('包含项目:', result.projectCount);
}

// 列出所有报告
const reports = generator.listReports();
reports.forEach(report => {
  console.log(`${report.fileName} - ${report.size} bytes`);
});
```

## 高级用法

### 1. 自定义采集语言

```javascript
const collector = new DataCollector();

// 采集特定语言
const jsProjects = await collector.collectByLanguage('javascript', {
  timeRange: 'weekly',
  enrichWithApi: true
});

console.log(`JavaScript 项目: ${jsProjects.length} 个`);

// 采集多种语言
const languages = ['javascript', 'python', 'go', 'rust'];
const results = await Promise.all(
  languages.map(lang => collector.collectByLanguage(lang))
);

results.forEach((projects, index) => {
  console.log(`${languages[index]}: ${projects.length} 个项目`);
});
```

### 2. 自定义趋势分析

```javascript
import TrendAnalyzer from './src/analyzers/trend-analyzer.js';

// 自定义权重
const analyzer = new TrendAnalyzer({
  weights: {
    growthRate: 0.5,    // 增长率权重 50%
    totalStars: 0.3,    // 总星数权重 30%
    forkRate: 0.1,      // Fork率权重 10%
    activeness: 0.05,   // 活跃度权重 5%
    contributors: 0.05  // 贡献者权重 5%
  }
});

// 分析项目
const analyzed = analyzer.analyzeProjects(projects);

// 查看详细评分
analyzed.forEach(project => {
  console.log(project.repositoryId);
  console.log('  总分:', project.trendingScore);
  console.log('  增长分:', project.scores.growth);
  console.log('  星数分:', project.scores.stars);
  console.log('  Fork分:', project.scores.forkRate);
});
```

### 3. 数据分组和筛选

```javascript
import DataProcessor from './src/processors/data-processor.js';

const processor = new DataProcessor({
  minStars: 100,           // 最少 100 stars
  excludeArchived: true,   // 排除归档项目
  excludeDisabled: true    // 排除禁用项目
});

// 处理数据
const processed = processor.processProjects(rawProjects);

// 按语言分组
const byLanguage = processor.groupByLanguage(processed);
Object.keys(byLanguage).forEach(lang => {
  console.log(`${lang}: ${byLanguage[lang].length} 个项目`);
});

// 按分类分组
const byCategory = processor.groupByCategory(processed);
console.log('AI/ML 项目:', byCategory['AI/ML']?.length || 0);
console.log('Web 开发:', byCategory['Web Development']?.length || 0);

// 识别新秀项目
const rising = processor.identifyRisingProjects(processed, 30);
console.log(`新秀项目 (30天内): ${rising.length} 个`);

// 获取 Top 项目
const topByStars = processor.getTopProjects(processed, {
  sortBy: 'stars',
  limit: 10
});

const topByGrowth = processor.getTopProjects(processed, {
  sortBy: 'todayStars',
  limit: 10
});
```

### 4. 定时任务管理

```javascript
import JobManager from './src/schedulers/index.js';

const jobManager = new JobManager();

// 启动所有定时任务
jobManager.start();

// 立即执行任务
const result = await jobManager.runNow('daily');
console.log('采集结果:', result.collection);
console.log('生成结果:', result.generation);

// 获取系统状态
const status = jobManager.getStatus();
console.log('已调度任务:', status.scheduledJobs);
console.log('数据库统计:', status.storageStats);
console.log('已生成报告:', status.reports);

// 停止所有任务
jobManager.stop();
```

### 5. 使用配置系统

```javascript
import config from './src/utils/config.js';

// 获取单个配置
const timeout = config.get('scraping.timeout');
const maxProjects = config.get('scraping.maxProjects');

// 使用默认值
const retryTimes = config.get('scraping.retryTimes', 3);

// 获取所有配置
const allConfig = config.getAll();
console.log('完整配置:', allConfig);

// 在代码中使用配置
const collector = new DataCollector({
  timeout: config.get('scraping.timeout'),
  retryTimes: config.get('scraping.retryTimes')
});
```

### 6. 日志记录

```javascript
import Logger from './src/utils/logger.js';
import config from './src/utils/config.js';

const logger = new Logger(config.get('logging'));

// 不同级别的日志
logger.debug('调试信息', { data: someData });
logger.info('操作成功', { count: 25 });
logger.warn('警告信息', { issue: 'rate limit' });
logger.error('发生错误', { error: error.message });

// 日志会自动写入文件和控制台
```

### 7. 工具函数使用

```javascript
import {
  formatNumber,
  formatDate,
  escapeHtml,
  truncate,
  sleep,
  retry,
  groupBy,
  chunk
} from './src/utils/helpers.js';

// 格式化数字
console.log(formatNumber(1234567)); // "1,234,567"

// 格式化日期
console.log(formatDate(new Date())); // "2024-01-15"

// HTML 转义
const safe = escapeHtml('<script>alert("xss")</script>');

// 文本截断
const short = truncate('很长的文本...', 50);

// 延迟执行
await sleep(1000); // 等待 1 秒

// 重试机制
const data = await retry(
  () => fetchSomeData(),
  {
    maxAttempts: 3,
    delay: 1000,
    backoff: 2,
    onRetry: (error, attempt) => {
      console.log(`重试 ${attempt} 次:`, error.message);
    }
  }
);

// 数组分组
const grouped = groupBy(projects, 'language');

// 数组分块
const batches = chunk(projects, 10); // 每批 10 个
```

## 完整工作流示例

```javascript
import DataCollector from './src/collectors/index.js';
import MainProcessor from './src/processors/index.js';
import StorageService from './src/storage/index.js';
import HtmlGenerator from './src/generators/index.js';
import Logger from './src/utils/logger.js';

const logger = new Logger({ level: 'info' });

async function dailyWorkflow() {
  try {
    logger.info('开始每日工作流');

    // 1. 采集数据
    logger.info('步骤 1: 采集数据');
    const collector = new DataCollector();
    const rawProjects = await collector.collectTrending({
      timeRange: 'daily',
      maxProjects: 25,
      enrichWithApi: true
    });
    logger.info(`采集到 ${rawProjects.length} 个项目`);

    // 2. 处理和分析
    logger.info('步骤 2: 处理数据');
    const processor = new MainProcessor();
    const { projects, insights } = await processor.process(rawProjects);
    logger.info(`处理完成: ${projects.length} 个项目`);

    // 3. 保存到数据库
    logger.info('步骤 3: 保存数据');
    const storage = new StorageService();
    const saveResult = await storage.saveProjects(projects, 'daily');
    logger.info(`保存成功: ${saveResult.saved} 个项目`);

    // 4. 生成 HTML 报告
    logger.info('步骤 4: 生成报告');
    const generator = new HtmlGenerator();
    const htmlResult = await generator.generate(insights, {
      timeRange: 'daily',
      date: new Date().toISOString().split('T')[0]
    });

    if (htmlResult.status === 'success') {
      logger.info('报告生成成功', { path: htmlResult.filePath });
      
      // 5. 记录生成日志
      storage.logGeneration(htmlResult);
    }

    // 6. 清理
    storage.close();

    logger.info('每日工作流完成');

    return {
      collected: rawProjects.length,
      processed: projects.length,
      saved: saveResult.saved,
      report: htmlResult.filePath
    };
  } catch (error) {
    logger.error('工作流失败', { error: error.message });
    throw error;
  }
}

// 执行工作流
dailyWorkflow()
  .then(result => console.log('完成:', result))
  .catch(error => console.error('错误:', error));
```

## API 客户端使用

```javascript
import GitHubApiClient from './src/collectors/github-api.js';

const client = new GitHubApiClient({
  token: process.env.GITHUB_TOKEN
});

// 获取仓库信息
const repo = await client.getRepository('facebook', 'react');
console.log('仓库信息:', repo);

// 获取贡献者
const contributors = await client.getContributors('facebook', 'react', 10);
console.log('贡献者:', contributors);

// 获取语言统计
const languages = await client.getLanguages('facebook', 'react');
console.log('语言分布:', languages);

// 检查 API 限流
const rateLimit = await client.getRateLimit();
console.log('剩余请求:', rateLimit.remaining);
console.log('重置时间:', new Date(rateLimit.reset * 1000));

// 搜索仓库
const searchResults = await client.searchRepositories(
  'language:javascript stars:>10000',
  { sort: 'stars', order: 'desc', perPage: 10 }
);
console.log('搜索结果:', searchResults);
```

## 错误处理示例

```javascript
import DataCollector from './src/collectors/index.js';
import Logger from './src/utils/logger.js';

const logger = new Logger({ level: 'info' });

async function robustCollection() {
  const collector = new DataCollector();
  
  try {
    const projects = await collector.collectTrending();
    return projects;
  } catch (error) {
    // 记录错误
    logger.error('采集失败', {
      error: error.message,
      stack: error.stack
    });

    // 根据错误类型处理
    if (error.response?.status === 429) {
      logger.warn('API 限流,使用缓存数据');
      // 使用缓存或降级方案
    } else if (error.code === 'ECONNREFUSED') {
      logger.error('网络连接失败');
      throw new Error('无法连接到 GitHub');
    }

    // 返回空数组而不是抛出异常
    return [];
  }
}
```

---

更多示例请参考源代码中的注释和测试文件。
