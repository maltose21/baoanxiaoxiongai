#!/usr/bin/env node

/**
 * GitHub AI Projects Monitor - 分析脚本
 *
 * 双层分析系统：
 * 1. 自动层：基于 GitHub 数据的结构化摘要
 * 2. 深度层：生成 hv-analysis 任务供 Claude Code 执行
 *
 * 用法: node scripts/analyze.ts [--limit=5] [--repo=12345]
 */

import { analysisDB, repoDB } from "../lib/db";
import type { RepoWithHistory } from "../lib/db";

interface AnalysisOptions {
  repoId?: number;
  limit?: number;
  force?: boolean;
}

// 生成快速分析（基于 GitHub 数据）
function generateQuickAnalysis(repo: RepoWithHistory): string {
  const stars = repo.stargazers_count;
  const forks = repo.forks_count;
  const issues = repo.open_issues_count || 0;
  const lang = repo.language || "未知";
  const topics = repo.topics || [];
  const desc = repo.description || "无描述";

  // 计算 Fork/Star 比率（开源活跃度指标）
  const forkStarRatio = forks / stars;

  // 生成洞察
  const insights: string[] = [];

  // 1. 项目规模判断
  if (stars > 50000) insights.push("🏆 顶级热门项目，行业标杆");
  else if (stars > 10000) insights.push("⭐ 热门项目，有较高影响力");
  else if (stars > 1000) insights.push("📈 成长期项目，增长潜力大");
  else insights.push("🌱 新兴项目，需要观察");

  // 2. 社区活跃度
  if (forkStarRatio > 0.3) insights.push("💪 高 Fork 率，社区参与度强");
  else if (forkStarRatio > 0.1) insights.push("👍 中等社区活跃度");
  else insights.push("📌 Fork 率较低，可能偏应用层");

  // 3. 维护状态
  if (issues < 10) insights.push("✅ Issue 少，维护状态良好");
  else if (issues < 100) insights.push("⚠️ 有一定 Issue，需关注");
  else insights.push("🔥 Issue 多，可能处于活跃开发期");

  // 4. 标签分析
  const isAI = topics.some(t => ["ai", "llm", "gpt", "nlp", "machine-learning", "deep-learning"].includes(t.toLowerCase()));
  const isAgent = topics.some(t => ["agent", "autonomous", "tool-use"].includes(t.toLowerCase()));
  const isFramework = topics.some(t => ["framework", "library", "sdk"].includes(t.toLowerCase()));

  if (isAI) insights.push("🤖 明确属于 AI 领域");
  if (isAgent) insights.push("🧠 涉及 Agent/自主系统");
  if (isFramework) insights.push("🔧 属于基础设施/框架类");

  // 5. 趋势判断
  if (repo.history && repo.history.length >= 2) {
    const recent = repo.history[repo.history.length - 1];
    const older = repo.history[repo.history.length - 2];
    const growth = recent.stars - older.stars;
    if (growth > 100) insights.push(`📈 快速增长 (+${growth} stars)`);
    else if (growth > 0) insights.push(`↗️ 稳定增长 (+${growth} stars)`);
  }

  return `
## ${repo.full_name}

**一句话概述**: ${desc}

**核心标签**: ${topics.slice(0, 5).join(" / ") || "无"}

### 基础数据
| 指标 | 数值 |
|------|------|
| ⭐ Stars | ${stars.toLocaleString()} |
| 🍴 Forks | ${forks.toLocaleString()} |
| 📝 Issues | ${issues} |
| 💻 语言 | ${lang} |
| Fork/Star 比 | ${(forkStarRatio * 100).toFixed(1)}% |

### 快速洞察
${insights.map(i => `- ${i}`).join("\n")}

### 技术判断
${isAgent ? `
**Agent 能力**: 该项目涉及 AI Agent 方向，可能支持自主决策、工具调用、任务规划等能力。
` : ""}
${isAI && !isAgent ? `
**AI 方向**: 该项目属于 AI/ML 领域，具体方向需进一步研究。
` : ""}
${isFramework ? `
**框架定位**: 属于基础设施类项目，可作为其他项目的依赖或构建块。
` : ""}

**GitHub**: ${repo.html_url}
**创建于**: ${new Date(repo.created_at).toLocaleDateString("zh-CN")}
**最后更新**: ${new Date(repo.pushed_at).toLocaleDateString("zh-CN")}
`;
}

// 生成 hv-analysis 深度研究提示
function generateHVPrompt(repo: RepoWithHistory): string {
  return `请使用横纵分析法（hv-analysis）深度研究 **${repo.full_name}**。

## 项目基本信息
- **GitHub**: ${repo.html_url}
- **描述**: ${repo.description || "无"}
- **语言**: ${repo.language || "未知"}
- **Star数**: ${repo.stargazers_count.toLocaleString()}
- **Fork数**: ${repo.forks_count.toLocaleString()}
- **主题**: ${(repo.topics || []).join(", ") || "无"}

## 研究要求
请输出完整的横纵分析报告，包括：
1. **纵向分析**：起源、创始人、发展历程、关键里程碑
2. **横向分析**：竞品对比、差异化优势、市场定位
3. **交叉洞察**：发展趋势、适用场景、可借鉴之处

完成后将报告保存到 data/hv_reports/${repo.name}.md`;
}

async function main() {
  const args = process.argv.slice(2);
  const options: AnalysisOptions = {
    limit: 5,
    force: false,
  };

  for (const arg of args) {
    if (arg.startsWith("--repo=")) {
      options.repoId = parseInt(arg.replace("--repo=", ""));
    } else if (arg.startsWith("--limit=")) {
      options.limit = parseInt(arg.replace("--limit=", ""));
    } else if (arg === "--force") {
      options.force = true;
    }
  }

  console.log("🧐 开始项目分析...\n");

  try {
    let repos: RepoWithHistory[];

    if (options.repoId) {
      const all = await repoDB.getAll();
      const repo = all.find((r) => r.id === options.repoId);
      repos = repo ? [repo] : [];
    } else {
      repos = await repoDB.getTop(options.limit || 20);
    }

    if (repos.length === 0) {
      console.log("⚠️  没有找到需要分析的项目");
      return;
    }

    // 按增长和热度排序，优先分析高价值项目
    repos.sort((a, b) => {
      const scoreA = a.stargazers_count + (a.star_change_7d || 0) * 10;
      const scoreB = b.stargazers_count + (b.star_change_7d || 0) * 10;
      return scoreB - scoreA;
    });

    const selected = repos.slice(0, options.limit || 5);

    console.log(`📊 将分析 ${selected.length} 个项目（按热度+增长排序）\n`);

    const quickAnalysisResults: string[] = [];
    const hvTasks: Array<{ repo: RepoWithHistory; prompt: string }> = [];

    for (const repo of selected) {
      // 检查是否需要分析
      if (!options.force && repo.last_analyzed_at) {
        const lastAnalyzed = new Date(repo.last_analyzed_at);
        const hoursSince = (Date.now() - lastAnalyzed.getTime()) / (1000 * 60 * 60);
        if (hoursSince < 6) {
          console.log(`⏭️  跳过 ${repo.full_name} (6小时内已分析)`);
          continue;
        }
      }

      console.log(`📝 分析: ${repo.full_name}`);
      console.log(`   ⭐ ${repo.stargazers_count.toLocaleString()} | ${repo.language || "未知"}`);

      // 生成快速分析
      const quickAnalysis = generateQuickAnalysis(repo);
      quickAnalysisResults.push(quickAnalysis);

      // 生成 hv-analysis 任务
      const hvPrompt = generateHVPrompt(repo);
      hvTasks.push({ repo, prompt: hvPrompt });

      // 保存到数据库
      const record = await analysisDB.add({
        repo_id: repo.id,
        repo_name: repo.full_name,
        analysis_type: "quick",
        content: quickAnalysis,
        keywords_found: repo.topics || [],
      });

      console.log(`   ✅ 快速分析完成 (ID: ${record.id})`);
    }

    // 更新仓库的分析状态
    const allRepos = await repoDB.getAll();
    for (const { repo } of hvTasks) {
      const idx = allRepos.findIndex((r) => r.id === repo.id);
      if (idx >= 0) {
        allRepos[idx].last_analyzed_at = new Date().toISOString();
        allRepos[idx].analysis_summary = `快速分析完成，HV任务待处理`;
        allRepos[idx].hv_insights = `待深度研究`;
      }
    }
    await repoDB.save(allRepos);

    // 保存 HV 任务到队列
    if (hvTasks.length > 0) {
      const fs = await import("fs/promises");
      const tasksFile = "data/hv_tasks.json";
      const tasks = hvTasks.map(({ repo, prompt }) => ({
        id: `hv-${repo.id}-${Date.now()}`,
        repo_id: repo.id,
        repo_name: repo.full_name,
        url: repo.html_url,
        prompt,
        created_at: new Date().toISOString(),
      }));
      await fs.writeFile(tasksFile, JSON.stringify(tasks, null, 2));
      console.log(`\n📋 HV任务队列已更新: ${hvTasks.length} 个待深度研究`);
    }

    // 输出分析汇总
    console.log("\n" + "=".repeat(60));
    console.log("📊 快速分析汇总\n");
    for (const result of quickAnalysisResults) {
      console.log(result);
    }

    console.log("=".repeat(60));
    console.log("\n✅ 分析完成!");
    console.log("\n💡 下一步:");
    console.log("   1. 查看上方分析汇总");
    console.log("   2. 对重点项目执行深度研究:");
    console.log("      claude -p \"$(cat data/hv_tasks.json | jq '.[0].prompt')\"");
    console.log("   3. 或在 Claude Code 中: /hv-analysis");

  } catch (error) {
    console.error("❌ 分析失败:", error);
    process.exit(1);
  }
}

main();
