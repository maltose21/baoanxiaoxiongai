import fs from "fs/promises";
import path from "path";
import RepoCard from "@/components/RepoCard";

interface RepoLightweight {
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

async function getRepos(): Promise<RepoLightweight[]> {
  try {
    // 使用优化后的轻量数据
    const dataPath = path.join(process.cwd(), "data", "repos-lightweight.json");
    const content = await fs.readFile(dataPath, "utf-8");
    const repos: RepoLightweight[] = JSON.parse(content);
    return repos.slice(0, 24); // 只取前24个
  } catch {
    return [];
  }
}

async function getStats() {
  try {
    const dataPath = path.join(process.cwd(), "data", "last_fetch.json");
    const content = await fs.readFile(dataPath, "utf-8");
    return JSON.parse(content);
  } catch {
    return null;
  }
}

async function getAllReposCount(): Promise<number> {
  try {
    const dataPath = path.join(process.cwd(), "data", "repos.json");
    const content = await fs.readFile(dataPath, "utf-8");
    const repos = JSON.parse(content);
    return repos.length;
  } catch {
    return 0;
  }
}

export default async function Home() {
  const repos = await getRepos();
  const stats = await getStats();
  const totalCount = await getAllReposCount();

  return (
    <main>
      {/* 英雄区 */}
      <section className="hero">
        <div className="container">
          <h1 className="hero-title">GitHub AI 项目情报站</h1>
          <p className="hero-subtitle">
            追踪最活跃的 AI/Agent/Claude 相关开源项目<br />
            每日自动抓取，深度分析，洞察趋势
          </p>

          <div className="hero-stats">
            <div className="stat">
              <span className="stat-value">{totalCount || repos.length}</span>
              <span className="stat-label">追踪项目</span>
            </div>
            <div className="stat">
              <span className="stat-value">{stats?.keywords || 0}</span>
              <span className="stat-label">监控关键词</span>
            </div>
            <div className="stat">
              <span className="stat-value">{stats?.new_repos || 0}</span>
              <span className="stat-label">今日新增</span>
            </div>
          </div>
        </div>
      </section>

      {/* 项目榜单 */}
      <section style={{ padding: "4rem 0" }}>
        <div className="container">
          <h2 className="section-title">🔥 热门项目榜 TOP 24</h2>

          {repos.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📊</div>
              <p>暂无数据，请先运行抓取脚本</p>
              <code>npm run fetch</code>
            </div>
          ) : (
            <div className="grid grid-3">
              {repos.map((repo) => (
                <RepoCard key={repo.id} repo={repo} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 页脚 */}
      <footer style={{ padding: "3rem 0", textAlign: "center", color: "var(--text-muted)" }}>
        <div className="container">
          <p>© 2026 宝安小熊AI · GitHub AI 项目情报站</p>
          <p style={{ marginTop: "0.5rem", fontSize: "0.85rem" }}>
            数据来源：GitHub · 分析框架：横纵分析法
          </p>
        </div>
      </footer>
    </main>
  );
}
