#!/usr/bin/env node

/**
 * GitHub AI Projects Monitor - 列表脚本
 * 显示项目榜单
 */

import { repoDB } from "../lib/db";

async function main() {
  const repos = await repoDB.getTop(30, "stars");

  console.log("\n🐻 宝安小熊AI - GitHub AI 项目榜单");
  console.log("═".repeat(70));

  if (repos.length === 0) {
    console.log("暂无数据，请先运行抓取脚本");
    return;
  }

  repos.forEach((repo, i) => {
    const idx = (i + 1).toString().padStart(2, " ");
    const stars = repo.stargazers_count.toString().padStart(6, " ");
    const forks = repo.forks_count.toString().padStart(5, " ");
    const lang = (repo.language || "-").padEnd(12, " ");
    const name = repo.name.padEnd(30, " ");

    console.log(`${idx}. ⭐${stars} 🍴${forks} ${lang} ${name} ${repo.html_url}`);
  });

  console.log("═".repeat(70));
  console.log(`总计: ${repos.length} 个项目`);
  console.log(`数据来源: GitHub`);
  console.log(`分析框架: 横纵分析法 (hv-analysis)\n`);
}

main();
