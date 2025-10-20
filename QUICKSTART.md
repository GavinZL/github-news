# 快速开始指南

本指南帮助您在 5 分钟内启动 GitHub Trending News 系统。

## 前置要求

确保已安装:
- Node.js 16+ ([下载](https://nodejs.org/))
- npm (通常随 Node.js 一起安装)

检查版本:
```bash
node --version  # 应该 >= v16.0.0
npm --version
```

## 安装步骤

### 方法 1: 使用安装脚本 (Linux/macOS)

```bash
# 1. 进入项目目录
cd github-news

# 2. 运行安装脚本
chmod +x install.sh
./install.sh

# 3. 编辑 .env 文件 (可选但推荐)
nano .env
# 添加: GITHUB_TOKEN=your_github_token

# 4. 启动服务
npm start
```

### 方法 2: 手动安装

```bash
# 1. 安装依赖
npm install

# 2. 创建必要的目录
mkdir -p data output logs

# 3. 配置环境变量
cp .env.example .env
# 编辑 .env 文件

# 4. 启动服务
npm start
```

## 验证安装

### 测试数据采集

```bash
npm run collect
```

成功后会显示:
```
✅ Saved 25 projects to database
```

### 测试报告生成

```bash
npm run generate
```

成功后会显示:
```
✅ HTML report generated successfully
   File: ./output/trending-2024-01-15.html
```

### 查看报告

在浏览器中打开生成的 HTML 文件:
```bash
# macOS
open output/trending-*.html

# Linux
xdg-open output/trending-*.html

# Windows
start output/trending-*.html
```

## 常用命令

```bash
# 启动定时任务服务
npm start

# 手动采集数据
npm run collect [daily|weekly|monthly]

# 手动生成报告
npm run generate

# 查看系统状态
node src/scripts/status.js

# 运行测试
npm test
```

## 配置 GitHub Token (推荐)

1. 访问 https://github.com/settings/tokens
2. 点击 "Generate new token (classic)"
3. 勾选 `public_repo` 权限
4. 生成并复制 token
5. 编辑 `.env` 文件:
   ```
   GITHUB_TOKEN=ghp_xxxxxxxxxxxx
   ```

**好处:**
- API 限流从 60/小时提升到 5000/小时
- 获取更多项目详细信息
- 提高采集成功率

## 定时任务说明

系统默认定时任务:

| 任务 | 时间 | 说明 |
|------|------|------|
| 每日采集 | 08:00 | 采集昨日热门项目 |
| 每日报告 | 09:00 | 生成每日 HTML 报告 |
| 每周采集 | 周一 09:00 | 采集上周热门项目 |
| 每周报告 | 周一 10:00 | 生成每周汇总报告 |
| 数据清理 | 每月 1 号 02:00 | 清理 90 天前的数据 |

修改时间: 编辑 `src/config/default.json`

## 生产环境部署

### 使用 PM2 (推荐)

```bash
# 安装 PM2
npm install -g pm2

# 启动应用
pm2 start ecosystem.config.json

# 查看状态
pm2 status

# 查看日志
pm2 logs github-news

# 设置开机自启
pm2 save
pm2 startup
```

### 使用 Docker

```bash
# 构建并启动
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

## 故障排查

### 问题: npm install 失败

**解决:**
```bash
# 清除缓存
npm cache clean --force

# 删除 node_modules
rm -rf node_modules

# 重新安装
npm install
```

### 问题: 采集失败

**检查:**
1. 网络连接是否正常
2. GitHub 是否可访问
3. 查看日志文件: `tail -f logs/$(date +%Y-%m-%d).log`

### 问题: 数据库错误

**解决:**
```bash
# 删除并重建数据库
rm data/github-news.db
npm start
```

## 下一步

- 📖 阅读 [完整文档](README.md)
- 🚀 查看 [部署指南](DEPLOYMENT.md)
- 💡 浏览 [常见问题](FAQ.md)
- 🤝 了解 [贡献指南](CONTRIBUTING.md)

## 获取帮助

- 查看文档
- 提交 Issue
- 查看日志文件

---

**祝您使用愉快! 🎉**

如果您觉得这个项目有帮助,欢迎给个 ⭐ Star!
