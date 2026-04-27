#!/usr/bin/env node

/**
 * 数据优化脚本 - 生成轻量级缓存
 * 只保留显示需要的字段，减小文件体积
 */

import fs from "fs/promises";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");

interface RepoInput {
  id: number;
  name: string;
  full_name: string;
  description: string;
  html_url: string;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  language: string;
  topics: string[];
  created_at: string;
  updated_at: string;
  pushed_at: string;
  owner: { login: string; avatar_url: string; html_url: string };
  history?: Array<{ date: string; stars: number; forks: number }>;
  related_keywords?: string[];
  last_analyzed_at?: string;
  analysis_summary?: string;
  hv_insights?: string;
  star_change_7d?: number;
  star_change_30d?: number;
}

interface RepoOutput {
  id: number;
  name: string;
  full_name: string;
  description: string;
  html_url: string;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  language: string;
  topics: string[];
  created_at: string;
  updated_at: string;
  pushed_at: string;
  owner_login: string;
  owner_avatar: string;
  owner_url: string;
  history_count: number;
  last_analyzed_at?: string;
  analysis_summary?: string;
  hv_insights?: string;
  star_change_7d?: number;
}

async function main() {
  console.log("📦 开始优化数据...");

  // 读取原始数据
  const reposPath = path.join(DATA_DIR, "repos.json");
  const content = await fs.readFile(reposPath, "utf-8");
  const repos: RepoInput[] = JSON.parse(content);

  console.log(`📊 原始项目数: ${repos.length}`);

  // 转换为轻量版本
  const lightweight = repos.map((repo): RepoOutput => ({
    id: repo.id,
    name: repo.name,
    full_name: repo.full_name,
    description: repo.description,
    html_url: repo.html_url,
    stargazers_count: repo.stargazers_count,
    forks_count: repo.forks_count,
    open_issues_count: repo.open_issues_count || 0,
    language: repo.language,
    topics: repo.topics || [],
    created_at: repo.created_at,
    updated_at: repo.updated_at,
    pushed_at: repo.pushed_at,
    owner_login: repo.owner?.login || "",
    owner_avatar: repo.owner?.avatar_url || "",
    owner_url: repo.owner?.html_url || "",
    history_count: repo.history?.length || 0,
    last_analyzed_at: repo.last_analyzed_at,
    analysis_summary: repo.analysis_summary,
    hv_insights: repo.hv_insights,
    star_change_7d: repo.star_change_7d,
  }));

  // 排序并只保留 Top 200（足够展示用）
  lightweight.sort((a, b) => b.stargazers_count - a.stargazers_count);
  const top200 = lightweight.slice(0, 200);

  // 保存优化后的数据
  const optimizedPath = path.join(DATA_DIR, "repos-lightweight.json");
  await fs.writeFile(optimizedPath, JSON.stringify(top200, null, 2), "utf-8");

  // 获取文件大小对比
  const originalSize = (await fs.stat(reposPath)).size;
  const optimizedSize = (await fs.stat(optimizedPath)).size;

  console.log(`\n✅ 优化完成！`);
  console.log(`📁 原始文件: ${(originalSize / 1024).toFixed(1)} KB`);
  console.log(`📁 优化文件: ${(optimizedSize / 1024).toFixed(1)} KB`);
  console.log(`📉 体积减少: ${((1 - optimizedSize / originalSize) * 100).toFixed(1)}%`);
  console.log(`📊 保留项目: ${top200.length} 个`);
}

main().catch(console.error);
