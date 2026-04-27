import fs from "fs/promises";
import path from "path";
import RepoCard from "@/components/RepoCard";
import type { RepoWithHistory } from "@/lib/db";

async function getRepos(): Promise<RepoWithHistory[]> {
  try {
    const dataPath = path.join(process.cwd(), "data", "repos.json");
    const content = await fs.readFile(dataPath, "utf-8");
    const repos: RepoWithHistory[] = JSON.parse(content);
    return repos.sort((a, b) => b.stargazers_count - a.stargazers_count).slice(0, 24);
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

export default async function Home() {
  const repos = await getRepos();
  const stats = await getStats();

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

          {stats && (
            <div className="hero-stats">
              <div className="stat">
                <span className="stat-value">{stats.total_repos || repos.length}</span>
                <span className="stat-label">追踪项目</span>
              </div>
              <div className="stat">
                <span className="stat-value">{stats.keywords || 0}</span>
                <span className="stat-label">监控关键词</span>
              </div>
              <div className="stat">
                <span className="stat-value">{stats.new_repos || 0}</span>
                <span className="stat-label">今日新增</span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 项目榜单 */}
      <section style={{ padding: "4rem 0" }}>
        <div className="container">
          <h2 className="section-title">🔥 热门项目榜</h2>

          {repos.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📊</div>
              <p>暂无数据，请先运行抓取脚本</p>
              <code>node scripts/fetch.ts</code>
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
