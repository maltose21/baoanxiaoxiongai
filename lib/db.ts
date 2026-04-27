import fs from "fs/promises";
import path from "path";
import { REPOS_FILE, ANALYSES_FILE, KEYWORDS_FILE, CONFIG_FILE, DEFAULT_CONFIG } from "./github";
import type { GitHubRepo, SearchConfig } from "./github";

const DATA_DIR = path.join(process.cwd(), "data");

// 确保数据目录存在
export async function ensureDataDir(): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch {
    // 目录已存在
  }
}

// 读取 JSON 文件
async function readJson<T>(filePath: string, defaultValue: T): Promise<T> {
  try {
    const content = await fs.readFile(filePath, "utf-8");
    return JSON.parse(content);
  } catch {
    return defaultValue;
  }
}

// 写入 JSON 文件
async function writeJson<T>(filePath: string, data: T): Promise<void> {
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}

// 仓库数据管理
export interface RepoWithHistory extends GitHubRepo {
  history: Array<{
    date: string;
    stars: number;
    forks: number;
  }>;
  related_keywords: string[];
}

export class RepoDB {
  private filePath: string;

  constructor(filePath: string = REPOS_FILE) {
    this.filePath = path.join(DATA_DIR, filePath.replace("data/", ""));
  }

  async getAll(): Promise<RepoWithHistory[]> {
    return readJson(this.filePath, []);
  }

  async save(repos: RepoWithHistory[]): Promise<void> {
    await ensureDataDir();
    await writeJson(this.filePath, repos);
  }

  async addOrUpdate(repo: GitHubRepo, keywords: string[] = []): Promise<void> {
    const repos = await this.getAll();
    const existingIndex = repos.findIndex((r) => r.id === repo.id);

    const now = new Date().toISOString();
    const entry: RepoWithHistory = {
      ...repo,
      history: existingIndex >= 0 ? repos[existingIndex].history : [],
      related_keywords: keywords,
    };

    // 添加历史记录
    entry.history.push({
      date: now,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
    });

    // 限制历史记录数量
    if (entry.history.length > 90) {
      entry.history = entry.history.slice(-90);
    }

    if (existingIndex >= 0) {
      repos[existingIndex] = entry;
    } else {
      repos.push(entry);
    }

    await this.save(repos);
  }

  async getTop(limit: number = 50, sortBy: "stars" | "recent" = "stars"): Promise<RepoWithHistory[]> {
    const repos = await this.getAll();

    if (sortBy === "stars") {
      return repos.sort((a, b) => b.stargazers_count - a.stargazers_count).slice(0, limit);
    } else {
      return repos
        .filter((r) => r.pushed_at)
        .sort((a, b) => new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime())
        .slice(0, limit);
    }
  }

  async getTrending(limit: number = 20): Promise<RepoWithHistory[]> {
    const repos = await this.getAll();

    // 计算7天增长
    const reposWithGrowth = repos
      .map((repo) => {
        let growth7d = 0;
        let growth30d = 0;

        if (repo.history.length >= 2) {
          const recent = repo.history[repo.history.length - 1];
          const nowTime = Date.now();
          const old7d = repo.history.find(
            (h) => nowTime - new Date(h.date).getTime() <= 7 * 24 * 60 * 60 * 1000
          );
          const old30d = repo.history.find(
            (h) => nowTime - new Date(h.date).getTime() <= 30 * 24 * 60 * 60 * 1000
          );

          if (old7d) growth7d = recent.stars - old7d.stars;
          if (old30d) growth30d = recent.stars - old30d.stars;
        }

        return { ...repo, growth7d, growth30d };
      })
      .filter((r) => r.growth7d > 0 || r.growth30d > 0);

    return reposWithGrowth.sort((a, b) => b.growth7d - a.growth7d).slice(0, limit);
  }
}

// 分析记录管理
export interface AnalysisRecord {
  id: string;
  repo_id: number;
  repo_name: string;
  created_at: string;
  analysis_type: "hv" | "summary" | "trend" | "quick";
  content: string;
  keywords_found: string[];
}

export class AnalysisDB {
  private filePath: string;

  constructor(filePath: string = ANALYSES_FILE) {
    this.filePath = path.join(DATA_DIR, filePath.replace("data/", ""));
  }

  async getAll(): Promise<AnalysisRecord[]> {
    return readJson(this.filePath, []);
  }

  async save(records: AnalysisRecord[]): Promise<void> {
    await ensureDataDir();
    await writeJson(this.filePath, records);
  }

  async add(record: Omit<AnalysisRecord, "id" | "created_at">): Promise<AnalysisRecord> {
    const records = await this.getAll();
    const newRecord: AnalysisRecord = {
      ...record,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      created_at: new Date().toISOString(),
    };

    records.push(newRecord);
    await this.save(records);

    return newRecord;
  }

  async getByRepo(repoId: number): Promise<AnalysisRecord[]> {
    const records = await this.getAll();
    return records.filter((r) => r.repo_id === repoId);
  }

  async getRecent(limit: number = 20): Promise<AnalysisRecord[]> {
    const records = await this.getAll();
    return records.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, limit);
  }
}

// 关键词管理
export class KeywordDB {
  private filePath: string;

  constructor(filePath: string = KEYWORDS_FILE) {
    this.filePath = path.join(DATA_DIR, filePath.replace("data/", ""));
  }

  async getAll(): Promise<string[]> {
    return readJson(this.filePath, DEFAULT_CONFIG.keywords);
  }

  async save(keywords: string[]): Promise<void> {
    await ensureDataDir();
    await writeJson(this.filePath, keywords);
  }

  async add(keyword: string): Promise<void> {
    const keywords = await this.getAll();
    if (!keywords.includes(keyword)) {
      keywords.push(keyword);
      await this.save(keywords);
    }
  }

  async remove(keyword: string): Promise<void> {
    const keywords = await this.getAll();
    const filtered = keywords.filter((k) => k !== keyword);
    await this.save(filtered);
  }
}

// 配置管理
export class ConfigDB {
  private filePath: string;

  constructor(filePath: string = CONFIG_FILE) {
    this.filePath = path.join(DATA_DIR, filePath.replace("data/", ""));
  }

  async get(): Promise<SearchConfig> {
    return readJson(this.filePath, DEFAULT_CONFIG);
  }

  async save(config: SearchConfig): Promise<void> {
    await ensureDataDir();
    await writeJson(this.filePath, config);
  }

  async update(partial: Partial<SearchConfig>): Promise<SearchConfig> {
    const current = await this.get();
    const updated = { ...current, ...partial };
    await this.save(updated);
    return updated;
  }
}

// 初始化数据库实例
export const repoDB = new RepoDB();
export const analysisDB = new AnalysisDB();
export const keywordDB = new KeywordDB();
export const configDB = new ConfigDB();
