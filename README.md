# 🚀 GitHub Trending News

<div align="center">

**自动化收集 GitHub 热门趋势项目并生成精美 HTML 报告**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen)](https://nodejs.org/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

[功能特性](#功能特性) • [快速开始](#快速开始) • [文档](#文档) • [部署](#部署) • [贡献](#贡献)

</div>

---

## ✨ 功能特性

🔍 **智能采集** - 自动爬取 GitHub Trending 页面,支持 API 数据增强  
📊 **趋势分析** - 多维度评分算法,智能识别热门项目  
📝 **精美报告** - 响应式 HTML 设计,移动端完美适配  
⏰ **定时任务** - Cron 定时自动执行,无需人工干预  
💾 **数据持久** - SQLite 数据库,轻量级高性能  
🎨 **高度可配** - 灵活的配置系统,满足不同需求  
🐳 **容器化** - Docker 支持,一键部署  
📚 **文档完善** - 详尽的文档和示例

## 系统架构

```
github-news/
├── src/
│   ├── index.js              # 应用入口
│   ├── config/               # 配置文件
│   ├── collectors/           # 数据采集模块
│   ├── processors/           # 数据处理模块
│   ├── analyzers/            # 趋势分析模块
│   ├── generators/           # HTML 生成模块
│   ├── storage/              # 数据存储层
│   ├── schedulers/           # 定时任务调度
│   ├── templates/            # HTML 模板
│   └── utils/                # 工具函数
├── data/                     # 数据库文件
├── output/                   # 生成的 HTML 文件
├── logs/                     # 日志文件
└── tests/                    # 测试文件
```

## 🚀 快速开始

### 安装依赖

```bash
# 使用 npm
npm install

# 或使用安装脚本 (Linux/macOS)
chmod +x install.sh
./install.sh
```

### 配置环境

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑 .env 文件添加 GitHub Token (可选但推荐)
nano .env
```

**获取 GitHub Token:**
1. 访问 https://github.com/settings/tokens
2. 点击 "Generate new token (classic)"
3. 勾选 `public_repo` 权限
4. 复制 token 到 `.env` 文件

### 运行应用

```bash
# 启动定时任务服务
npm start

# 或手动执行采集
npm run collect

# 生成 HTML 报告
npm run generate
```

📖 **详细教程**: 查看 [QUICKSTART.md](QUICKSTART.md)

## 📚 文档

| 文档 | 说明 |
|------|------|
| [QUICKSTART.md](QUICKSTART.md) | 5 分钟快速上手指南 |
| [DEPLOYMENT.md](DEPLOYMENT.md) | 详细部署指南 (PM2/Docker/systemd) |
| [API.md](API.md) | 完整 API 文档和使用示例 |
| [FAQ.md](FAQ.md) | 常见问题解答 |
| [CONTRIBUTING.md](CONTRIBUTING.md) | 贡献者指南 |
| [CHANGELOG.md](CHANGELOG.md) | 版本变更记录 |

## 🛠️ 配置说明

配置文件位于 `src/config/` 目录:

```javascript
// src/config/default.json
{
  "scraping": {
    "timeRange": "daily",        // 时间范围: daily/weekly/monthly
    "maxProjects": 25,           // 最大采集数量
    "languages": ["all"],        // 编程语言筛选
    "concurrency": 5             // 并发请求数
  },
  "schedule": {
    "dailyCollection": "0 8 * * *",  // 每天 8:00 采集
    "dailyGenerate": "0 9 * * *"     // 每天 9:00 生成报告
  },
  "output": {
    "path": "./output",              // 输出目录
    "fileNamePattern": "trending-{date}.html"
  }
}
```

## 📦 部署

### 使用 PM2 (推荐)

```bash
npm install -g pm2
pm2 start ecosystem.config.json
pm2 save
pm2 startup
```

### 使用 Docker

```bash
# 使用 Docker Compose
docker-compose up -d

# 查看日志
docker-compose logs -f
```

📖 **详细教程**: 查看 [DEPLOYMENT.md](DEPLOYMENT.md)

## 🧑‍💻 开发

```bash
# 运行测试
npm test

# 开发模式 (自动重启)
npm run dev

# 查看系统状态
node src/scripts/status.js

# 清理旧数据
node src/scripts/cleanup.js
```

## 🤝 贡献

欢迎贡献! 请阅读 [CONTRIBUTING.md](CONTRIBUTING.md) 了解详情。

## 📝 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

## ⭐ Star History

如果这个项目对您有帮助,请给个 Star ⭐ 支持一下!

---

<div align="center">

**由 ❤️ 打造** | **[GitHub](https://github.com)** | **[Issues](https://github.com/your-repo/github-news/issues)**

</div>
