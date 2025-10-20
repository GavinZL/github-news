# 部署指南

## 系统要求

- Node.js 16+ 
- 512MB+ RAM
- 1GB+ 磁盘空间
- 稳定的网络连接

## 本地部署

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制环境变量模板:

```bash
cp .env.example .env
```

编辑 `.env` 文件:

```bash
# GitHub API Token (推荐配置,避免限流)
GITHUB_TOKEN=your_github_personal_access_token

# 环境
NODE_ENV=production
```

**获取 GitHub Token:**
1. 访问 https://github.com/settings/tokens
2. 点击 "Generate new token (classic)"
3. 只需勾选 `public_repo` 权限
4. 生成后复制 token 到 `.env` 文件

### 3. 初始化数据库

```bash
node src/index.js
```

数据库会自动在 `data/` 目录下创建。

### 4. 运行应用

**启动定时任务服务:**

```bash
npm start
```

**手动执行采集:**

```bash
npm run collect
```

**手动生成报告:**

```bash
npm run generate
```

## 使用 PM2 部署

PM2 是推荐的生产环境进程管理工具。

### 1. 安装 PM2

```bash
npm install -g pm2
```

### 2. 启动应用

```bash
pm2 start ecosystem.config.json
```

### 3. 常用 PM2 命令

```bash
# 查看状态
pm2 status

# 查看日志
pm2 logs github-news

# 停止应用
pm2 stop github-news

# 重启应用
pm2 restart github-news

# 删除应用
pm2 delete github-news
```

### 4. 设置开机自启

```bash
pm2 save
pm2 startup
```

## 使用 Docker 部署

### 1. 构建镜像

```bash
docker build -t github-news .
```

### 2. 运行容器

```bash
docker run -d \
  --name github-news \
  -v $(pwd)/data:/app/data \
  -v $(pwd)/output:/app/output \
  -v $(pwd)/logs:/app/logs \
  -e GITHUB_TOKEN=your_token \
  github-news
```

### 3. 使用 Docker Compose

编辑 `.env` 文件配置环境变量,然后运行:

```bash
docker-compose up -d
```

**查看日志:**

```bash
docker-compose logs -f
```

**停止服务:**

```bash
docker-compose down
```

## 配置定时任务

默认定时任务配置在 `src/config/default.json`:

```json
{
  "schedule": {
    "dailyCollection": "0 8 * * *",    // 每天 8:00 采集
    "dailyGenerate": "0 9 * * *",      // 每天 9:00 生成报告
    "weeklyCollection": "0 9 * * 1",   // 每周一 9:00
    "weeklyGenerate": "0 10 * * 1",    // 每周一 10:00
    "dataCleanup": "0 2 1 * *"         // 每月 1 号 2:00 清理
  }
}
```

可以在 `src/config/production.json` 中覆盖这些设置。

## 服务器部署建议

### 1. 使用系统服务 (systemd)

创建服务文件 `/etc/systemd/system/github-news.service`:

```ini
[Unit]
Description=GitHub Trending News
After=network.target

[Service]
Type=simple
User=your-user
WorkingDirectory=/path/to/github-news
ExecStart=/usr/bin/node src/index.js
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

启动服务:

```bash
sudo systemctl enable github-news
sudo systemctl start github-news
sudo systemctl status github-news
```

### 2. 反向代理 (可选)

如果将来需要 Web 界面,可以配置 Nginx:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location /reports/ {
        alias /path/to/github-news/output/;
        autoindex on;
    }
}
```

## 监控与维护

### 查看状态

```bash
node src/scripts/status.js
```

### 手动清理

```bash
node src/scripts/cleanup.js [保留天数]
```

### 日志位置

- 应用日志: `logs/YYYY-MM-DD.log`
- PM2 日志: `logs/pm2-*.log`

### 备份

定期备份以下目录:
- `data/` - 数据库文件
- `output/` - 生成的 HTML 报告
- `.env` - 环境变量配置

## 故障排查

### 采集失败

1. 检查网络连接
2. 检查 GitHub API 限流状态
3. 查看日志文件了解详细错误

### 数据库错误

1. 检查磁盘空间
2. 确保 `data/` 目录有写权限
3. 如果数据库损坏,可以删除重建

### 内存不足

1. 减少并发数 (`scraping.concurrency`)
2. 减少采集项目数 (`scraping.maxProjects`)
3. 增加服务器内存

## 性能优化

### 1. 配置 GitHub Token

配置 GitHub Token 可以将 API 限流从 60/小时提升到 5000/小时。

### 2. 调整并发数

在 `config/production.json` 中:

```json
{
  "scraping": {
    "concurrency": 10,
    "requestDelay": 500
  }
}
```

### 3. 使用缓存

GitHub API 数据会缓存 1 小时,避免重复请求。

## 安全建议

1. **保护 .env 文件**: 确保 `.env` 文件不会被提交到版本控制
2. **定期更新依赖**: 运行 `npm audit` 检查安全漏洞
3. **限制文件权限**: 确保只有必要的用户能访问应用文件
4. **使用 HTTPS**: 如果提供 Web 访问,务必使用 HTTPS

## 升级指南

### 拉取最新代码

```bash
git pull origin main
npm install
```

### 使用 PM2 重启

```bash
pm2 restart github-news
```

### 使用 Docker 重新构建

```bash
docker-compose down
docker-compose build
docker-compose up -d
```
