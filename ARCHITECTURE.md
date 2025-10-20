# 系统架构文档

## 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                     GitHub Trending News                     │
│                                                              │
│  ┌────────────┐      ┌─────────────┐      ┌──────────────┐ │
│  │ Scheduler  │─────▶│  Collector  │─────▶│  Processor   │ │
│  │            │      │             │      │              │ │
│  │ node-cron  │      │  Scraper +  │      │  Analyzer +  │ │
│  │            │      │  GitHub API │      │  Filter      │ │
│  └────────────┘      └─────────────┘      └──────┬───────┘ │
│        │                                          │         │
│        │                                          ▼         │
│        │                                   ┌──────────────┐ │
│        │                                   │   Storage    │ │
│        │                                   │              │ │
│        │                                   │   SQLite     │ │
│        │                                   └──────┬───────┘ │
│        │                                          │         │
│        ▼                                          ▼         │
│  ┌────────────┐                           ┌──────────────┐ │
│  │ Generator  │◀──────────────────────────│   Query      │ │
│  │            │                           │   Projects   │ │
│  │ HTML       │                           └──────────────┘ │
│  │ Templates  │                                            │
│  └────┬───────┘                                            │
│       │                                                    │
│       ▼                                                    │
│  ┌────────────┐                                            │
│  │  Output    │                                            │
│  │            │                                            │
│  │  HTML File │                                            │
│  └────────────┘                                            │
└─────────────────────────────────────────────────────────────┘
```

## 模块架构

### 1. 数据采集层 (Collectors)

```
TrendingScraper          GitHubApiClient
      │                        │
      │  HTTP Request          │  REST API
      ▼                        ▼
  GitHub Trending        GitHub API
      │                        │
      │  HTML                  │  JSON
      ▼                        ▼
  Cheerio Parser         Data Parser
      │                        │
      └──────────┬─────────────┘
                 │
                 ▼
          DataCollector
                 │
                 ▼
        [Project Objects]
```

**职责:**
- 爬取 GitHub Trending 页面
- 调用 GitHub REST API
- 数据解析和清洗
- 并发控制和重试

**关键类:**
- `TrendingScraper` - 网页爬虫
- `GitHubApiClient` - API 客户端
- `DataCollector` - 采集协调器

### 2. 数据处理层 (Processors)

```
    Raw Projects
         │
         ▼
   DataProcessor
    ┌────┴────┐
    │         │
    ▼         ▼
  Filter   Dedupe
    │         │
    └────┬────┘
         │
         ▼
   TrendAnalyzer
    ┌────┴────┐
    │         │
    ▼         ▼
  Score    Rank
    │         │
    └────┬────┘
         │
         ▼
  MainProcessor
         │
         ▼
    Insights
```

**职责:**
- 数据过滤和去重
- 趋势评分计算
- 分类和分组
- 生成洞察数据

**关键类:**
- `DataProcessor` - 数据处理器
- `TrendAnalyzer` - 趋势分析器
- `MainProcessor` - 主处理器

### 3. 数据存储层 (Storage)

```
StorageService
      │
      ▼
DatabaseManager
      │
      ├─── projects (table)
      │    ├─ repository_id
      │    ├─ name, owner
      │    ├─ stars, forks
      │    └─ ...
      │
      ├─── trending_history (table)
      │    ├─ repository_id
      │    ├─ record_date
      │    ├─ trending_score
      │    └─ ...
      │
      └─── generation_logs (table)
           ├─ file_path
           ├─ status
           └─ ...
```

**职责:**
- 数据持久化
- 查询和统计
- 数据清理
- 备份管理

**关键类:**
- `DatabaseManager` - 数据库管理
- `StorageService` - 存储服务

### 4. HTML 生成层 (Generators)

```
   Insights
      │
      ▼
HtmlGenerator
      │
      ├─── baseTemplate
      │    └─ HTML structure
      │
      ├─── components
      │    ├─ projectCard
      │    ├─ summaryStats
      │    └─ sections
      │
      └─── generate()
           │
           ▼
      HTML File
```

**职责:**
- 模板渲染
- HTML 生成
- 文件管理
- 归档处理

**关键类:**
- `HtmlGenerator` - HTML 生成器
- `baseTemplate` - 基础模板
- `components` - 组件模板

### 5. 调度层 (Schedulers)

```
JobManager
    │
    ├─── TaskScheduler
    │    ├─ daily-collection
    │    ├─ daily-generate
    │    ├─ weekly-collection
    │    ├─ weekly-generate
    │    └─ data-cleanup
    │
    └─── Job Executors
         ├─ runCollectionJob()
         ├─ runGenerationJob()
         └─ runCleanupJob()
```

**职责:**
- Cron 任务调度
- 任务执行协调
- 状态监控
- 错误处理

**关键类:**
- `TaskScheduler` - 任务调度器
- `JobManager` - 任务管理器

## 数据流转

### 采集流程

```
1. Scheduler triggers
       ↓
2. DataCollector.collectTrending()
       ↓
3. TrendingScraper.fetchTrending()
       ↓
4. GitHubApiClient.enrichProjects()
       ↓
5. MainProcessor.process()
       ↓
6. TrendAnalyzer.analyzeProjects()
       ↓
7. StorageService.saveProjects()
       ↓
8. Database persisted
```

### 生成流程

```
1. Scheduler triggers
       ↓
2. StorageService.getTodayProjects()
       ↓
3. MainProcessor.process()
       ↓
4. HtmlGenerator.generate()
       ↓
5. baseTemplate + components
       ↓
6. HTML file written
       ↓
7. StorageService.logGeneration()
```

## 配置系统

```
ConfigManager
    │
    ├─── default.json
    ├─── development.json
    ├─── production.json
    │
    └─── Environment Variables
         ├─ GITHUB_TOKEN
         ├─ NODE_ENV
         └─ ...
```

**配置优先级:**
1. 环境变量
2. 环境特定配置 (production.json)
3. 默认配置 (default.json)

## 日志系统

```
Logger
  │
  ├─── Console Output
  │    └─ [timestamp] [level] message
  │
  └─── File Output
       └─ logs/YYYY-MM-DD.log
```

**日志级别:**
- DEBUG - 调试信息
- INFO - 一般信息
- WARN - 警告信息
- ERROR - 错误信息

## 工具模块 (Utils)

### ConfigManager
- 多环境配置管理
- 配置合并和覆盖
- 环境变量集成

### Logger
- 结构化日志
- 文件和控制台输出
- 日志轮转

### Helpers
- 通用工具函数
- 格式化函数
- 重试机制
- 延迟函数

## 错误处理

```
Try-Catch Blocks
      │
      ├─── Local Handling
      │    └─ Retry logic
      │
      ├─── Logger.error()
      │    └─ Error logs
      │
      └─── Graceful Degradation
           └─ Partial success
```

**策略:**
- 本地错误捕获
- 详细日志记录
- 智能重试
- 优雅降级

## 性能优化

### 并发控制

```
Request Queue
    │
    ├─── Batch 1 (5 concurrent)
    ├─── Batch 2 (5 concurrent)
    └─── Batch N (5 concurrent)
```

### 缓存策略

```
API Response
    │
    ├─── In-Memory Cache (1 hour)
    └─── Database Cache (persistent)
```

### 数据库优化

```
Indexes
    │
    ├─── repository_id (unique)
    ├─── record_date (indexed)
    └─── (repository_id, record_date) (composite)
```

## 部署架构

### PM2 部署

```
PM2 Process Manager
    │
    └─── github-news
         ├─ Auto-restart
         ├─ Log management
         └─ Cluster mode (optional)
```

### Docker 部署

```
Docker Container
    │
    ├─── Node.js App
    │
    └─── Volumes
         ├─ /app/data (database)
         ├─ /app/output (HTML)
         └─ /app/logs (logs)
```

## 安全考虑

### 数据保护
- 环境变量存储敏感信息
- .gitignore 保护配置文件
- 参数化数据库查询

### XSS 防护
- HTML 转义所有用户输入
- 模板安全渲染

### API 保护
- Token 加密存储
- 请求速率限制
- 错误信息脱敏

## 扩展性设计

### 水平扩展点

1. **数据源扩展**
   - 新增 GitLab Scraper
   - 新增 Gitee Scraper

2. **存储扩展**
   - PostgreSQL 适配器
   - MongoDB 适配器

3. **通知扩展**
   - Email 通知
   - Telegram 通知
   - Slack 通知

4. **输出扩展**
   - PDF 生成
   - JSON API
   - RSS Feed

### 垂直扩展点

- 增加并发数
- 优化数据库查询
- 添加缓存层
- 使用消息队列

## 监控指标

### 系统指标
- CPU 使用率
- 内存占用
- 磁盘空间

### 业务指标
- 采集成功率
- 项目数量
- API 调用次数
- 报告生成状态

### 性能指标
- 采集耗时
- 处理耗时
- 生成耗时
- 响应时间

---

**架构版本**: 1.0.0  
**最后更新**: 2024-01-15
