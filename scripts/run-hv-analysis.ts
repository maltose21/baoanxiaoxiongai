#!/usr/bin/env node

/**
 * GitHub AI Projects Monitor - 自动深度分析
 *
 * 基于 GitHub 数据的增强分析，自动识别趋势和洞察
 * 不需要联网搜索，适合完全自动化执行
 */

import { repoDB } from "../lib/db";
import fs from "fs/promises";
import path from "path";

const PROJECT_ROOT = path.join(process.cwd(), "..");
const REPORTS_DIR = path.join(PROJECT_ROOT, "data/hv_reports");

async function ensureDir(dir: string) {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch {
    // exists
  }
}

// 基于 GitHub 数据生成深度分析
function generateDeepAnalysis(repo: any): string {
  const stars = repo.stargazers_count;
  const forks = repo.forks_count;
  const issues = repo.open_issues_count || 0;
  const lang = repo.language || "未知";
  const topics = repo.topics || [];
  const desc = repo.description || "无描述";
  const created = new Date(repo.created_at);
  const pushed = new Date(repo.pushed_at);
  const daysSinceCreation = Math.floor((Date.now() - created.getTime()) / (1000 * 60 * 60 * 24));
  const daysSinceUpdate = Math.floor((Date.now() - pushed.getTime()) / (1000 * 60 * 60 * 24));

  // 计算关键指标
  const forkStarRatio = forks / stars;
  const starPerDay = daysSinceCreation > 0 ? (stars / daysSinceCreation) : stars;
  const isActive = daysSinceUpdate < 7;
  const isGrowing = repo.history && repo.history.length >= 2 &&
    repo.history[repo.history.length - 1].stars > repo.history[repo.history.length - 2].stars;

  // 项目分类
  const category = stars > 100000 ? "顶级标杆"
    : stars > 10000 ? "热门项目"
    : stars > 1000 ? "成长期"
    : "新兴项目";

  // AI 相关性判断
  const aiKeywords = ["ai", "llm", "gpt", "nlp", "machine-learning", "agent", "autonomous", "claude", "openai", "anthropic"];
  const isAIRelated = topics.some((t: string) => aiKeywords.includes(t.toLowerCase()));

  // 竞争分析（基于标签）
  const competitors: string[] = [];
  if (topics.includes("claude") || topics.includes("claude-code")) competitors.push("Claude Code");
  if (topics.includes("cursor") || topics.includes("cursor-ide")) competitors.push("Cursor");
  if (topics.includes("copilot")) competitors.push("GitHub Copilot");
  if (topics.includes("devin")) competitors.push("Devin AI");
  if (topics.includes("crewai")) competitors.push("CrewAI");
  if (topics.includes("langgraph") || topics.includes("langchain")) competitors.push("LangChain/LangGraph");

  // 发展趋势判断
  let trend = "稳定";
  if (repo.history && repo.history.length >= 7) {
    const recentGrowth = repo.history.slice(-7).reduce((acc: number, h: any, i: number, arr: any[]) => {
      if (i === 0) return 0;
      return acc + (h.stars - arr[i - 1].stars);
    }, 0);
    if (recentGrowth > 100) trend = "快速增长";
    else if (recentGrowth > 0) trend = "缓慢增长";
    else if (recentGrowth < -10) trend = "略有下降";
  }

  return `
# ${repo.full_name} - 深度分析报告

> 自动生成时间: ${new Date().toLocaleString("zh-CN")}

## 📌 项目概述

**一句话定位**: ${desc}

**基本信息**:
| 指标 | 数值 |
|------|------|
| ⭐ Stars | ${stars.toLocaleString()} |
| 🍴 Forks | ${forks.toLocaleString()} |
| 📝 Open Issues | ${issues} |
| 💻 语言 | ${lang} |
| 创建时间 | ${created.toLocaleDateString("zh-CN")} (${daysSinceCreation}天前) |
| 最后更新 | ${pushed.toLocaleDateString("zh-CN")} (${daysSinceUpdate}天前) |

## 🏷️ 标签体系
${topics.length > 0 ? topics.map((t: string) => `- ${t}`).join("\n") : "- 无标签"}

## 📊 关键指标分析

### 社区活跃度
- **Fork/Star 比率**: ${(forkStarRatio * 100).toFixed(1)}% ${forkStarRatio > 0.2 ? "（高参与度）" : forkStarRatio > 0.1 ? "（中等参与度）" : "（偏低，可能偏内容型）"}
- **日均 Star**: ${starPerDay.toFixed(1)} ⭐/天
- **更新频率**: ${isActive ? "✅ 近期活跃（7天内有更新）" : `⏱️ ${daysSinceUpdate}天未更新`}

### 增长趋势
- **趋势判断**: ${isGrowing ? "📈 增长中" : "➡️ 稳定"}
- **当前状态**: ${trend}
- **项目阶段**: ${category}

## 🤖 AI 相关性分析

${isAIRelated ? "✅ 明确属于 AI/开发者工具领域" : "⚪ 属于泛编程领域"}

## 🔍 竞品对比

${competitors.length > 0 ? `已识别竞品: ${competitors.join(", ")}` : "暂无明确竞品标签"}

## 💡 核心洞察

1. **项目定位**: ${desc}
2. **技术特点**: 使用 ${lang} 开发，${topics.slice(0, 3).join(", ") || "无明确技术标签"}
3. **发展态势**: ${trend}中的${category}，${isActive ? "维护状态良好" : `最近${daysSinceUpdate}天无更新`}
4. **社区影响**: ${forkStarRatio > 0.2 ? "社区参与度高，有较强的 Fork 引用" : "主要通过 Star 传播，Fork 引用相对较少"}

## 🎯 适用场景

${(() => {
  if (topics.includes("agent") || topics.includes("autonomous")) {
    return "- AI Agent 开发\n- 自动化任务执行\n- 工具调用系统";
  }
  if (topics.includes("llm") || topics.includes("gpt") || topics.includes("openai")) {
    return "- LLM 应用开发\n- Prompt 工程\n- AI 原型快速搭建";
  }
  if (topics.includes("framework") || topics.includes("library")) {
    return "- 基础设具构建\n- 二次开发\n- 集成到现有项目";
  }
  return "- 编程学习\n- 技术调研\n- 项目参考";
})()}

## ⚠️ 潜在风险

${!isActive ? "- ⚠️ 项目长期未更新，可能已停止维护\n" : ""}
${issues > 100 ? `- ⚠️ Open Issues 较多 (${issues})，需关注解决速度\n` : ""}
${forkStarRatio < 0.05 ? "- ⚠️ Fork 率极低，可能存在许可证限制\n" : ""}

---
*本报告由宝安小熊AI自动生成（基于 GitHub 数据分析）*
`;
}

async function main() {
  const args = process.argv.slice(2);
  const limit = parseInt(args.find(a => a.startsWith("--limit="))?.replace("--limit=", "") || "3");
  const force = args.includes("--force");

  console.log("🧠 GitHub AI 项目 - 增强分析");
  console.log("=".repeat(50));

  await ensureDir(REPORTS_DIR);

  // 从数据库获取已分析过的项目（用于生成报告）
  const repos = await repoDB.getAll();
  const analyzed = repos.filter(r => r.last_analyzed_at);

  if (analyzed.length === 0) {
    console.log("⚠️  没有已分析的项目");
    console.log("💡 先运行: npm run analyze");
    return;
  }

  // 按热度排序
  analyzed.sort((a, b) => b.stargazers_count - a.stargazers_count);
  const selected = analyzed.slice(0, limit);

  console.log(`📊 为 ${selected.length} 个热门项目生成深度分析报告\n`);

  let success = 0;
  for (const repo of selected) {
    const reportFile = path.join(REPORTS_DIR, `${repo.name.replace(/\//, "-")}-analysis.md`);

    // 检查是否已存在（除非 force）
    if (!force) {
      try {
        const existing = await fs.readFile(reportFile, "utf-8");
        if (existing.length > 500) {
          console.log(`⏭️  已存在: ${repo.full_name}`);
          continue;
        }
      } catch {
        // 文件不存在，需要生成
      }
    }

    console.log(`📝 生成报告: ${repo.full_name}`);

    const report = generateDeepAnalysis(repo);
    await fs.writeFile(reportFile, report, "utf-8");
    console.log(`  ✅ 已保存: ${path.basename(reportFile)}`);
    success++;

    // 更新仓库状态
    const allRepos = await repoDB.getAll();
    const idx = allRepos.findIndex(r => r.id === repo.id);
    if (idx >= 0) {
      allRepos[idx].hv_insights = `增强分析报告: ${path.basename(reportFile)}`;
      await repoDB.save(allRepos);
    }
  }

  console.log("\n" + "=".repeat(50));
  console.log(`✅ 完成: ${success} 份报告已生成`);
  console.log(`📁 目录: ${REPORTS_DIR}`);
}

main().catch(console.error);
