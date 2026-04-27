# 宝安小熊AI - GitHub AI 项目情报站

🧚 黑神话悟空风格的 GitHub AI 项目监控系统

## 功能特性

- 🔍 **每日自动抓取** - 追踪 GitHub 上 AI/Agent/Claude 相关的热门项目
- 📈 **增长趋势追踪** - 记录 star 变化，发现增长最快的项目
- 🧠 **深度分析** - 使用横纵分析法 (hv-analysis) 对项目进行深度研究
- 🔄 **自进化机制** - 自动发现新的相关概念和关键词
- ⏰ **定时任务** - 通过 hermes 每日自动执行

## 快速开始

```bash
npm install
npm run fetch    # 抓取数据
npm run dev      # 启动开发服务器
```

## 技术栈

- **前端**: Next.js 15 (App Router)
- **样式**: CSS Variables (黑神话风格)
- **数据**: JSON 文件存储
- **自动化**: Hermes Agent

## 定时任务

已在 hermes 中配置每日早上 9 点自动执行。

## 部署

```bash
npm run build
```

部署到 Vercel：`vercel --prod`
