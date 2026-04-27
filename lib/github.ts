import { Octokit } from "@octokit/rest";

export interface GitHubRepo {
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
  owner: {
    login: string;
    avatar_url: string;
    html_url: string;
  };
  // 增长数据
  star_change_7d?: number;
  star_change_30d?: number;
  fork_change_7d?: number;
  // 分析状态
  last_analyzed_at?: string;
  analysis_summary?: string;
  hv_insights?: string;
}

export interface SearchResult {
  total_count: number;
  items: GitHubRepo[];
}

// GitHub API 客户端
let octokit: Octokit | null = null;

export function getOctokit(token?: string): Octokit {
  if (!octokit) {
    octokit = new Octokit({
      auth: token || process.env.GITHUB_TOKEN,
    });
  }
  return octokit;
}

// 搜索关键词配置
const DEFAULT_KEYWORDS = [
  "ai",
  "claudecode",
  "skill",
  "hermes",
  "harness",
  "openclaw",
  "agent",
  "anthropic",
  "mcp",
  "devin",
  "cursor",
  "crewai",
  "openai",
  "langgraph",
  "autogen",
  "crewai",
  "taskweaver",
  "gpt",
  "llm",
  "rag",
  "vector database",
];

export const KEYWORDS_FILE = "data/keywords.json";
export const REPOS_FILE = "data/repos.json";
export const ANALYSES_FILE = "data/analyses.json";
export const CONFIG_FILE = "data/config.json";

// 搜索配置
export interface SearchConfig {
  keywords: string[];
  min_stars: number;
  date_range: "daily" | "weekly" | "monthly";
  max_per_keyword: number;
  auto_expand: boolean;
}

export const DEFAULT_CONFIG: SearchConfig = {
  keywords: DEFAULT_KEYWORDS,
  min_stars: 10,
  date_range: "weekly",
  max_per_keyword: 50,
  auto_expand: true,
};

// 搜索 GitHub 仓库
export async function searchRepos(
  keyword: string,
  config: Partial<SearchConfig> = {}
): Promise<SearchResult> {
  const client = getOctokit();
  const { min_stars = 10, max_per_keyword = 50 } = config;

  try {
    const query = `${keyword} in:name,description,readme stars:>${min_stars} pushed:>2024-01-01`;

    const response = await client.search.repos({
      q: query,
      sort: "stars",
      order: "desc",
      per_page: Math.min(max_per_keyword, 100),
    });

    return {
      total_count: response.data.total_count,
      items: response.data.items as GitHubRepo[],
    };
  } catch (error) {
    console.error(`Search failed for keyword "${keyword}":`, error);
    return { total_count: 0, items: [] };
  }
}

// 获取仓库详情
export async function getRepo(owner: string, repo: string): Promise<GitHubRepo | null> {
  const client = getOctokit();

  try {
    const response = await client.repos.get({ owner, repo });
    return response.data as GitHubRepo;
  } catch (error) {
    console.error(`Failed to get repo ${owner}/${repo}:`, error);
    return null;
  }
}

// 获取增长趋势（通过历史记录计算）
export async function getStarTrends(
  owner: string,
  repo: string
): Promise<{ change_7d: number; change_30d: number }> {
  // 这里可以通过定期记录数据来计算
  // 暂时返回估算值
  return { change_7d: 0, change_30d: 0 };
}

// 发现相关关键词（基于搜索结果）
export function discoverRelatedKeywords(repos: GitHubRepo[]): string[] {
  const topicCounts: Record<string, number> = {};

  for (const repo of repos) {
    if (repo.topics) {
      for (const topic of repo.topics) {
        topicCounts[topic] = (topicCounts[topic] || 0) + 1;
      }
    }
  }

  // 返回频率最高的关键词
  return Object.entries(topicCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([topic]) => topic);
}
