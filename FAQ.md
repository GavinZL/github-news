# 常见问题 (FAQ)

## 一般问题

### 这个项目是做什么的?

GitHub Trending News 是一个自动化系统,用于:
- 定期采集 GitHub 上的热门趋势项目
- 分析项目的热度和趋势
- 生成精美的 HTML 报告
- 支持定时任务自动执行

### 为什么需要 GitHub Token?

虽然不是必需的,但强烈建议配置 GitHub Token:
- **无 Token**: API 限流 60 次/小时
- **有 Token**: API 限流 5000 次/小时

配置 Token 可以:
- 获取更多项目详细信息
- 避免 API 限流
- 提高数据采集成功率

### 如何获取 GitHub Token?

1. 访问 https://github.com/settings/tokens
2. 点击 "Generate new token (classic)"
3. 勾选 `public_repo` 权限即可
4. 复制生成的 token 到 `.env` 文件

## 安装和配置

### 支持哪些操作系统?

支持所有能运行 Node.js 的系统:
- Linux (推荐)
- macOS
- Windows

### 需要什么版本的 Node.js?

- **最低要求**: Node.js 16.x
- **推荐版本**: Node.js 18.x LTS 或更高

检查版本:
```bash
node --version
```

### 如何修改采集时间?

编辑配置文件 `src/config/default.json`:

```json
{
  "schedule": {
    "dailyCollection": "0 8 * * *"  // 每天 8:00
  }
}
```

Cron 表达式格式:
```
*    *    *    *    *
┬    ┬    ┬    ┬    ┬
│    │    │    │    └─ 星期几 (0-7)
│    │    │    └────── 月份 (1-12)
│    │    └─────────── 日期 (1-31)
│    └──────────────── 小时 (0-23)
└───────────────────── 分钟 (0-59)
```

### 如何修改采集的编程语言?

在配置文件中修改:

```json
{
  "scraping": {
    "languages": ["javascript", "python", "go", "rust"]
  }
}
```

支持的语言可以在 GitHub Trending 页面查看。

## 使用问题

### 如何查看生成的报告?

生成的 HTML 文件位于 `output/` 目录:
```bash
ls -lh output/
```

直接在浏览器中打开即可:
```bash
open output/trending-2024-01-15.html
```

### 如何手动执行采集?

```bash
npm run collect [daily|weekly|monthly]
```

例如:
```bash
npm run collect daily      # 采集每日趋势
npm run collect weekly     # 采集每周趋势
```

### 如何查看系统状态?

```bash
node src/scripts/status.js
```

显示:
- 数据库统计信息
- 最近生成的报告
- 最新采集的项目

### 数据存储在哪里?

- **数据库**: `data/github-news.db` (SQLite)
- **HTML 报告**: `output/` 目录
- **日志文件**: `logs/` 目录

## 故障排查

### 采集失败怎么办?

1. **检查网络连接**
   ```bash
   curl -I https://github.com
   ```

2. **检查日志文件**
   ```bash
   tail -f logs/$(date +%Y-%m-%d).log
   ```

3. **检查 GitHub API 状态**
   - 访问 https://www.githubstatus.com/

4. **增加重试次数**
   
   在配置中:
   ```json
   {
     "scraping": {
       "retryTimes": 5
     }
   }
   ```

### 报告生成失败?

1. 检查是否有数据:
   ```bash
   node src/scripts/status.js
   ```

2. 确保先执行了采集:
   ```bash
   npm run collect
   ```

3. 检查磁盘空间:
   ```bash
   df -h
   ```

### 数据库错误?

如果数据库损坏,可以重建:

```bash
# 备份旧数据库
mv data/github-news.db data/github-news.db.backup

# 重新初始化
npm start
```

### PM2 启动失败?

```bash
# 查看详细日志
pm2 logs github-news

# 重启应用
pm2 restart github-news

# 检查状态
pm2 status
```

## 性能问题

### 采集速度太慢?

1. **增加并发数**
   ```json
   {
     "scraping": {
       "concurrency": 10
     }
   }
   ```

2. **减少请求延迟**
   ```json
   {
     "scraping": {
       "requestDelay": 500
     }
   }
   ```

3. **配置 GitHub Token** 避免限流

### 内存占用过高?

1. **减少采集数量**
   ```json
   {
     "scraping": {
       "maxProjects": 15
     }
   }
   ```

2. **降低并发数**
   ```json
   {
     "scraping": {
       "concurrency": 3
     }
   }
   ```

### 磁盘空间不足?

1. **清理旧数据**
   ```bash
   node src/scripts/cleanup.js 30  # 保留 30 天
   ```

2. **删除归档文件**
   ```bash
   rm -rf output/archive/*
   ```

3. **清理日志**
   ```bash
   rm -f logs/*.log
   ```

## 数据和隐私

### 采集的数据如何存储?

- 本地 SQLite 数据库
- 不会上传到任何外部服务
- 完全离线运行

### 是否会泄露我的 GitHub Token?

不会。Token 存储在 `.env` 文件中:
- `.env` 已添加到 `.gitignore`
- 不会被提交到版本控制
- 只在本地使用

### 可以采集私有仓库吗?

不能。系统只采集公开的 GitHub Trending 项目。

## 定制和扩展

### 如何修改 HTML 样式?

编辑模板文件:
- `src/templates/base-template.js` - 基础模板和样式
- `src/templates/components.js` - 组件模板

### 如何添加新的数据源?

1. 在 `src/collectors/` 创建新的采集器
2. 实现采集接口
3. 在配置中启用

### 如何导出数据为 JSON?

当前版本暂不支持,但可以手动查询数据库:

```javascript
import StorageService from './src/storage/index.js';
const storage = new StorageService();
const projects = storage.getTodayProjects();
console.log(JSON.stringify(projects, null, 2));
```

## 其他问题

### 如何升级到最新版本?

```bash
git pull origin main
npm install
pm2 restart github-news
```

### 如何备份数据?

```bash
# 备份数据库
cp data/github-news.db backups/github-news-$(date +%Y%m%d).db

# 备份报告
tar -czf backups/output-$(date +%Y%m%d).tar.gz output/
```

### 如何卸载?

```bash
# 停止 PM2 进程
pm2 delete github-news

# 删除项目目录
rm -rf /path/to/github-news
```

### 在哪里报告 Bug 或提建议?

- GitHub Issues: https://github.com/your-repo/github-news/issues
- 发送邮件给维护者

### 可以商用吗?

可以。本项目使用 MIT 许可证,允许商业使用。

---

如果您的问题没有在这里找到答案,请创建 Issue 或查看完整文档。
