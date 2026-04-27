#!/usr/bin/env node

/**
 * GitHub AI Projects Monitor - 生成 hv-analysis 研究任务
 *
 * 为 hermes cron 调用 Claude Code 执行深度分析
 */

import { analysisDB, repoDB } from "../lib/db";

async function main() {
  const args = process.argv.slice(2);
  const limit = parseInt(args[0]) || 5;
  const force = args.includes("--force");

  console.log("🧠 生成 hv-analysis 研究任务...\n");

  try {
    // 获取待分析项目
    const repos = await repoDB.getTop(limit * 2);
    const toAnalyze: Array<{ repo: any; reason: string }> = [];

    for (const repo of repos) {
      // 检查是否需要分析
      if (!force && repo.last_analyzed_at) {
        const lastAnalyzed = new Date(repo.last_analyzed_at);
        const daysSince = (Date.now() - lastAnalyzed.getTime()) / (1000 * 60 * 60 * 24);
        if (daysSince < 1) continue;
      }

      // 优先选择高增长项目
      const growth = repo.star_change_7d || 0;
      const stars = repo.stargazers_count;

      toAnalyze.push({
        repo,
        reason: growth > 50
          ? `🔥 快速增长 (+${growth} stars/7d)`
          : stars > 5000
            ? `⭐ 高热度 (${stars} stars)`
            : `📈 持续活跃`,
      });
    }

    if (toAnalyze.length === 0) {
      console.log("✅ 所有项目已完成分析");
      return;
    }

    // 取前 limit 个
    const selected = toAnalyze.slice(0, limit);

    console.log(`📋 选择 ${selected.length} 个项目进行深度分析:\n`);

    for (const { repo, reason } of selected) {
      console.log(`  ${repo.full_name}`);
      console.log(`    ${reason}`);
      console.log(`    ${repo.html_url}\n`);
    }

    // 生成 hv-analysis 任务
    const tasks = selected.map(({ repo }) => ({
      task_id: `hv-${repo.id}-${Date.now()}`,
      repo_id: repo.id,
      repo_name: repo.full_name,
      url: repo.html_url,
      description: repo.description,
      stars: repo.stargazers_count,
      language: repo.language,
      topics: repo.topics || [],
      created_at: repo.created_at,
      pushed_at: repo.pushed_at,
      // hv-analysis 提示
      hv_prompt: `请使用横纵分析法（hv-analysis）深度研究 ${repo.full_name}。

## 项目基本信息
- **名称**: ${repo.full_name}
- **描述**: ${repo.description || "无"}
- **GitHub**: ${repo.html_url}
- **语言**: ${repo.language || "未知"}
- **Star数**: ${repo.stargazers_count}
- **Fork数**: ${repo.forks_count}
- **主题**: ${(repo.topics || []).join(", ") || "无"}

## 研究要求
1. **纵向分析**：项目起源、发展历程、关键版本、团队背景
2. **横向分析**：竞品对比、差异化优势、市场定位
3. **洞察**：发展趋势、适用场景、可借鉴之处

请输出一份完整的横纵分析报告。`,
    }));

    // 保存任务到文件，供 hermes 调用
    const fs = await import("fs/promises");
    const tasksFile = "data/hv_tasks.json";
    await fs.writeFile(tasksFile, JSON.stringify(tasks, null, 2));

    // 更新仓库的分析状态
    const allRepos = await repoDB.getAll();
    for (const { repo } of selected) {
      const idx = allRepos.findIndex((r) => r.id === repo.id);
      if (idx >= 0) {
        allRepos[idx].last_analyzed_at = new Date().toISOString();
        allRepos[idx].analysis_summary = `待分析 (任务ID: hv-${repo.id}-${Date.now()})`;
      }
    }
    await repoDB.save(allRepos);

    console.log(`\n✅ 已生成 ${tasks.length} 个研究任务`);
    console.log(`📁 任务文件: ${tasksFile}`);
    console.log("\n💡 下一步: 让 hermes/cron 调用 Claude Code 执行:");
    console.log(`   hv-analysis skill 对这些任务进行研究`);

  } catch (error) {
    console.error("❌ 生成任务失败:", error);
    process.exit(1);
  }
}

main();
