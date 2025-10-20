# 贡献指南

感谢您对 GitHub Trending News 项目的关注!本文档将帮助您了解如何为项目做出贡献。

## 目录

- [行为准则](#行为准则)
- [如何贡献](#如何贡献)
- [开发流程](#开发流程)
- [代码规范](#代码规范)
- [提交规范](#提交规范)
- [测试指南](#测试指南)

## 行为准则

### 我们的承诺

为了营造一个开放和友好的环境,我们承诺:
- 尊重不同的观点和经验
- 接受建设性的批评
- 关注对社区最有利的事情
- 对其他社区成员保持同理心

### 不可接受的行为

- 使用性别化的语言或意象
- 人身攻击或侮辱性评论
- 公开或私下骚扰
- 未经许可发布他人的私人信息

## 如何贡献

### 报告 Bug

在提交 Bug 报告前,请:
1. 检查是否已有类似的 issue
2. 确保使用最新版本
3. 收集相关信息(错误日志、系统环境等)

**Bug 报告应包含:**
- 简洁明确的标题
- 详细的问题描述
- 重现步骤
- 预期行为和实际行为
- 系统环境信息
- 相关日志或截图

### 提出功能建议

功能建议应包含:
- 功能的使用场景
- 为什么需要这个功能
- 可能的实现方案
- 是否愿意自己实现

### 提交 Pull Request

1. Fork 项目到你的账号
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交你的改动 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建 Pull Request

## 开发流程

### 环境设置

```bash
# 1. Fork 并 clone 项目
git clone https://github.com/your-username/github-news.git
cd github-news

# 2. 安装依赖
npm install

# 3. 创建 .env 文件
cp .env.example .env

# 4. 运行测试
npm test

# 5. 启动开发模式
npm run dev
```

### 项目结构

```
src/
├── collectors/     # 数据采集模块
├── processors/     # 数据处理模块
├── analyzers/      # 趋势分析模块
├── generators/     # HTML 生成模块
├── storage/        # 数据存储层
├── schedulers/     # 定时任务调度
├── templates/      # HTML 模板
├── utils/          # 工具函数
├── config/         # 配置文件
└── scripts/        # 脚本文件
```

### 分支策略

- `main` - 主分支,保持稳定
- `develop` - 开发分支
- `feature/*` - 功能分支
- `bugfix/*` - Bug 修复分支
- `hotfix/*` - 紧急修复分支

## 代码规范

### JavaScript 风格

遵循 ES6+ 标准:

```javascript
// ✅ 好的示例
import Logger from './utils/logger.js';

class MyClass {
  constructor(options = {}) {
    this.options = options;
  }

  async doSomething() {
    try {
      const result = await this.fetchData();
      return result;
    } catch (error) {
      logger.error('Error occurred', { error: error.message });
      throw error;
    }
  }
}

// ❌ 避免
var myVar = 'value';  // 使用 const/let
function callback(err, data) { }  // 使用 async/await
```

### 命名规范

- **文件名**: kebab-case (`data-collector.js`)
- **类名**: PascalCase (`DataCollector`)
- **函数名**: camelCase (`collectData`)
- **常量**: UPPER_SNAKE_CASE (`MAX_RETRIES`)
- **私有方法**: 下划线前缀 (`_privateMethod`)

### 注释规范

```javascript
/**
 * 函数功能描述
 * 
 * @param {string} name - 参数描述
 * @param {Object} options - 选项对象
 * @param {number} options.timeout - 超时时间
 * @returns {Promise<Object>} 返回值描述
 */
async function myFunction(name, options = {}) {
  // 实现代码
}
```

### 错误处理

```javascript
// ✅ 好的示例
try {
  const data = await fetchData();
  return processData(data);
} catch (error) {
  logger.error('Failed to process data', { 
    error: error.message,
    context: 'myFunction'
  });
  throw error;
}

// ❌ 避免静默失败
try {
  await doSomething();
} catch (error) {
  // 什么都不做
}
```

### 日志记录

```javascript
// 使用合适的日志级别
logger.debug('Detailed debug info', { data });
logger.info('Important information');
logger.warn('Warning message', { context });
logger.error('Error occurred', { error: error.message });
```

## 提交规范

使用 Conventional Commits 规范:

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Type 类型

- `feat`: 新功能
- `fix`: Bug 修复
- `docs`: 文档更新
- `style`: 代码格式化
- `refactor`: 重构
- `test`: 测试相关
- `chore`: 构建/工具相关

### 示例

```
feat(collector): add support for GitLab trending

- Implement GitLab API client
- Add GitLab scraper
- Update configuration schema

Closes #123
```

```
fix(storage): resolve database connection leak

The database connection was not properly closed
after each operation, causing connection pool exhaustion.

Fixes #456
```

## 测试指南

### 运行测试

```bash
# 运行所有测试
npm test

# 运行特定测试文件
npm test -- tests/utils.test.js

# 监听模式
npm run test:watch

# 生成覆盖率报告
npm test -- --coverage
```

### 编写测试

```javascript
import { formatNumber } from '../src/utils/helpers.js';

describe('formatNumber', () => {
  test('should format numbers with commas', () => {
    expect(formatNumber(1000)).toBe('1,000');
    expect(formatNumber(1000000)).toBe('1,000,000');
  });

  test('should handle edge cases', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(-1000)).toBe('-1,000');
  });
});
```

### 测试覆盖率要求

- 核心模块: > 80%
- 工具函数: > 90%
- 整体覆盖率: > 70%

## 文档更新

如果你的改动影响了:
- API 接口 → 更新 `API.md`
- 部署流程 → 更新 `DEPLOYMENT.md`
- 用户使用 → 更新 `README.md`
- 配置选项 → 更新配置文档

## Pull Request 检查清单

提交 PR 前请确认:

- [ ] 代码遵循项目规范
- [ ] 添加了必要的测试
- [ ] 所有测试通过
- [ ] 更新了相关文档
- [ ] 提交信息符合规范
- [ ] 无冲突且可以合并
- [ ] 功能完整可用

## 代码审查

### 审查者

PR 需要至少一名维护者审查通过。

### 审查要点

- 代码质量和可读性
- 是否遵循项目规范
- 测试覆盖率
- 性能影响
- 安全性考虑
- 文档完整性

## 发布流程

1. 更新版本号 (`package.json`)
2. 更新 CHANGELOG
3. 创建 release tag
4. 发布 npm 包(如果适用)
5. 更新部署文档

## 获取帮助

如有问题,可以:
- 查看现有 Issues 和 Discussions
- 创建新的 Issue
- 发送邮件给维护者

## 许可证

通过贡献代码,你同意你的贡献将在 MIT 许可证下发布。

---

再次感谢您的贡献! 🎉
