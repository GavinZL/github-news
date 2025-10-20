# API 文档

本文档描述系统各模块的主要 API 接口。

## 数据采集模块 (Collectors)

### DataCollector

数据采集的主要接口。

#### 方法

##### `collectTrending(options)`

采集 GitHub 趋势项目。

**参数:**
- `options.timeRange` (string): 时间范围 - 'daily', 'weekly', 'monthly'
- `options.languages` (array): 编程语言列表
- `options.maxProjects` (number): 最大项目数
- `options.enrichWithApi` (boolean): 是否使用 API 丰富数据

**返回:** `Promise<Array>` - 项目列表

**示例:**

```javascript
import DataCollector from './src/collectors/index.js';

const collector = new DataCollector();
const projects = await collector.collectTrending({
  timeRange: 'daily',
  languages: ['javascript', 'python'],
  maxProjects: 25,
  enrichWithApi: true
});
```

##### `collectByLanguage(language, options)`

采集特定语言的趋势项目。

**参数:**
- `language` (string): 编程语言
- `options.timeRange` (string): 时间范围
- `options.enrichWithApi` (boolean): 是否使用 API

**返回:** `Promise<Array>` - 项目列表

---

## 数据处理模块 (Processors)

### MainProcessor

数据处理和分析的主要接口。

#### 方法

##### `process(projects, historyMap)`

处理和分析项目数据。

**参数:**
- `projects` (array): 项目列表
- `historyMap` (object): 历史数据映射

**返回:** `Promise<Object>`

```javascript
{
  projects: [...],  // 分析后的项目
  insights: {       // 洞察数据
    summary: {...},
    byLanguage: {...},
    byCategory: {...},
    rising: [...],
    top: {...}
  }
}
```

**示例:**

```javascript
import MainProcessor from './src/processors/index.js';

const processor = new MainProcessor();
const { projects, insights } = await processor.process(rawProjects);
```

---

## 趋势分析模块 (Analyzers)

### TrendAnalyzer

计算项目的趋势分数。

#### 方法

##### `calculateTrendingScore(project, history)`

计算单个项目的趋势分数。

**参数:**
- `project` (object): 项目对象
- `history` (array): 历史记录

**返回:** `number` - 趋势分数 (0-100)

##### `analyzeProjects(projects, historyMap)`

分析多个项目。

**返回:** `Array` - 带有趋势分数的项目列表

---

## 存储模块 (Storage)

### StorageService

数据持久化服务。

#### 方法

##### `saveProjects(projects, timeRange)`

保存项目到数据库。

**参数:**
- `projects` (array): 项目列表
- `timeRange` (string): 时间范围

**返回:** `Promise<Object>`

```javascript
{
  saved: 25,    // 保存成功的数量
  errors: 0     // 错误数量
}
```

##### `getTodayProjects(timeRange)`

获取今天的项目。

**返回:** `Array` - 项目列表

##### `getProjectsByDate(date, timeRange)`

获取指定日期的项目。

**参数:**
- `date` (string): 日期 (YYYY-MM-DD)
- `timeRange` (string): 时间范围

**返回:** `Array` - 项目列表

##### `getProjectWithHistory(repositoryId, historyDays)`

获取项目及其历史记录。

**参数:**
- `repositoryId` (string): 仓库 ID
- `historyDays` (number): 历史天数

**返回:** `Object` - 项目对象包含历史记录

---

## HTML 生成模块 (Generators)

### HtmlGenerator

生成 HTML 报告。

#### 方法

##### `generate(insights, metadata)`

生成 HTML 报告。

**参数:**
- `insights` (object): 洞察数据
- `metadata` (object): 元数据
  - `timeRange` (string): 时间范围
  - `date` (string): 日期

**返回:** `Promise<Object>`

```javascript
{
  filePath: '/path/to/file.html',
  fileName: 'trending-2024-01-15.html',
  fileSize: 123456,
  projectCount: 25,
  status: 'success'
}
```

##### `listReports()`

列出所有生成的报告。

**返回:** `Array` - 报告文件列表

---

## 调度模块 (Schedulers)

### JobManager

管理定时任务。

#### 方法

##### `start()`

启动所有定时任务。

##### `stop()`

停止所有定时任务。

##### `runNow(timeRange)`

立即执行采集和生成任务。

**参数:**
- `timeRange` (string): 时间范围

**返回:** `Promise<Object>`

```javascript
{
  collection: {...},
  generation: {...}
}
```

##### `getStatus()`

获取系统状态。

**返回:** `Object`

```javascript
{
  scheduledJobs: [...],
  storageStats: {...},
  reports: [...]
}
```

---

## 数据模型

### Project 对象

```javascript
{
  repositoryId: 'owner/name',
  name: 'project-name',
  owner: 'owner-name',
  url: 'https://github.com/owner/name',
  description: 'Project description',
  language: 'JavaScript',
  stars: 1000,
  forks: 100,
  watchers: 50,
  openIssues: 10,
  contributors: 5,
  todayStars: 50,
  weeklyStars: 200,
  monthlyStars: 500,
  topics: ['topic1', 'topic2'],
  license: 'MIT',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-15T00:00:00Z',
  pushedAt: '2024-01-15T00:00:00Z',
  collectedAt: '2024-01-15T08:00:00Z',
  trendingScore: 85.5,
  archived: false,
  disabled: false
}
```

### Insights 对象

```javascript
{
  summary: {
    totalProjects: 25,
    totalStars: 50000,
    totalForks: 5000,
    totalGrowth: 2000,
    avgStars: 2000,
    avgGrowth: 80,
    languageCount: 10,
    topLanguages: [...]
  },
  byLanguage: {
    'JavaScript': [...],
    'Python': [...],
    ...
  },
  byCategory: {
    'AI/ML': [...],
    'Web Development': [...],
    ...
  },
  rising: [...],
  top: {
    byScore: [...],
    byStars: [...],
    byGrowth: [...]
  }
}
```

---

## 配置对象

系统配置通过 `config` 模块访问:

```javascript
import config from './src/utils/config.js';

// 获取单个配置
const timeout = config.get('scraping.timeout');

// 获取默认值
const maxProjects = config.get('scraping.maxProjects', 25);

// 获取所有配置
const allConfig = config.getAll();
```

---

## 错误处理

所有异步方法都应使用 try-catch 处理错误:

```javascript
try {
  const projects = await collector.collectTrending();
} catch (error) {
  logger.error('Collection failed', { error: error.message });
  // 处理错误
}
```

---

## 日志记录

使用 Logger 模块记录日志:

```javascript
import Logger from './src/utils/logger.js';

const logger = new Logger({ level: 'info' });

logger.debug('Debug message', { data: {...} });
logger.info('Info message');
logger.warn('Warning message');
logger.error('Error message', { error: error.message });
```

---

## 实用工具函数

### helpers.js

```javascript
import { 
  formatNumber, 
  formatDate, 
  escapeHtml, 
  truncate,
  sleep,
  retry
} from './src/utils/helpers.js';

// 格式化数字
formatNumber(1000); // "1,000"

// 格式化日期
formatDate(new Date()); // "2024-01-15"

// 转义 HTML
escapeHtml('<script>'); // "&lt;script&gt;"

// 截断文本
truncate('Long text...', 10); // "Long te..."

// 延迟
await sleep(1000); // 等待 1 秒

// 重试
await retry(() => fetchData(), { maxAttempts: 3 });
```
