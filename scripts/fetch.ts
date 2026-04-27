#!/usr/bin/env node

/**
 * GitHub AI Projects Monitor - 每日抓取脚本
 *
 * 用法: node scripts/fetch.js
 *
 * 从 hermes cron 调用时会自动执行
 */

// 解决 Node.js SSL 证书问题
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

import { searchRepos, getStarTrends, discoverRelatedKeywords, KEYWORDS_FILE, REPOS_FILE } from "../lib/github";
import { repoDB, keywordDB, configDB, ensureDataDir } from "../lib/db";

async function main() {
  console.log("🚀 开始 GitHub AI 项目抓取...");
  const startTime = Date.now();

  try {
    // 确保数据目录存在
    await ensureDataDir();

    // 获取配置
    const config = await configDB.get();
    const keywords = await keywordDB.getAll();

    console.log(`📡 搜索 ${keywords.length} 个关键词...`);

    let totalFetched = 0;
    let newRepos = 0;

    for (const keyword of keywords) {
      try {
        console.log(`  🔍 搜索: ${keyword}`);
        const result = await searchRepos(keyword, {
          min_stars: config.min_stars,
          max_per_keyword: config.max_per_keyword,
        });

        if (result.items.length === 0) {
          console.log(`    ⏭️  无结果`);
          continue;
        }

        // 处理每个仓库
        for (const repo of result.items) {
          // 检查是否是新仓库
          const existing = await repoDB.getAll();
          const isNew = !existing.find((r) => r.id === repo.id);

          if (isNew) {
            newRepos++;
          }

          // 获取增长趋势
          const trends = await getStarTrends(repo.owner.login, repo.name);
          repo.star_change_7d = trends.change_7d;
          repo.star_change_30d = trends.change_30d;

          // 保存仓库
          await repoDB.addOrUpdate(repo, [keyword]);
          totalFetched++;
        }

        // 发现相关关键词
        const related = discoverRelatedKeywords(result.items);
        for (const rel of related) {
          if (!keywords.includes(rel)) {
            await keywordDB.add(rel);
            console.log(`    ✨ 发现新关键词: ${rel}`);
          }
        }

        console.log(`    ✅ 获取 ${result.items.length} 个仓库`);

        // 避免 GitHub API 限流
        await new Promise((r) => setTimeout(r, 1000));
      } catch (error) {
        console.error(`    ❌ 搜索失败: ${error}`);
      }
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n✅ 抓取完成!`);
    console.log(`   总计获取: ${totalFetched} 个仓库`);
    console.log(`   新增仓库: ${newRepos} 个`);
    console.log(`   耗时: ${duration}s`);

    // 输出状态文件供 hermes 检查
    const status = {
      timestamp: new Date().toISOString(),
      total_repos: totalFetched,
      new_repos: newRepos,
      keywords: keywords.length,
      duration_seconds: parseFloat(duration),
    };

    const fs = await import("fs/promises");
    await fs.writeFile("data/last_fetch.json", JSON.stringify(status, null, 2));

  } catch (error) {
    console.error("❌ 抓取失败:", error);
    process.exit(1);
  }
}

main();
