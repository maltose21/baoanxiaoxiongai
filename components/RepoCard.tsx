import Link from "next/link";

interface RepoCardProps {
  repo: {
    id: number;
    name: string;
    full_name: string;
    description: string;
    html_url: string;
    stargazers_count: number;
    forks_count: number;
    open_issues_count?: number;
    language: string;
    topics?: string[];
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
  };
}

const LANGUAGE_COLORS: Record<string, string> = {
  Python: "#3572A5",
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Go: "#00ADD8",
  Rust: "#dea584",
  Java: "#b07219",
  "C++": "#f34b7d",
  "C#": "#178600",
  Ruby: "#701516",
  Swift: "#F05138",
};

export default function RepoCard({ repo }: RepoCardProps) {
  const langColor = LANGUAGE_COLORS[repo.language || ""] || "#8b949e";
  const growth = repo.star_change_7d || 0;

  return (
    <article className="card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      {/* 标题行 */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
        <Link
          href={repo.html_url}
          target="_blank"
          rel="noopener noreferrer"
          style={{ fontWeight: 600, fontSize: "1rem", color: "var(--gold-primary)", flex: 1 }}
        >
          {repo.name}
        </Link>
        {growth > 0 && (
          <span className="badge badge-hot" style={{ fontSize: "0.7rem" }}>
            +{growth} ⭐
          </span>
        )}
      </div>

      {/* 描述 */}
      <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", flex: 1 }}>
        {repo.description || "暂无描述"}
      </p>

      {/* 元信息 */}
      <div style={{ display: "flex", gap: "1rem", fontSize: "0.8rem", color: "var(--text-muted)" }}>
        {repo.language && (
          <span style={{ display: "flex", alignItems: "center" }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                backgroundColor: langColor,
                marginRight: 6,
              }}
            />
            {repo.language}
          </span>
        )}
        <span>⭐ {repo.stargazers_count.toLocaleString()}</span>
        <span>🍴 {repo.forks_count.toLocaleString()}</span>
      </div>

      {/* 标签 */}
      {repo.topics && repo.topics.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "auto" }}>
          {repo.topics.slice(0, 3).map((topic) => (
            <span
              key={topic}
              style={{
                fontSize: "0.7rem",
                padding: "0.15rem 0.5rem",
                background: "rgba(212, 168, 83, 0.1)",
                borderRadius: 12,
                color: "var(--gold-dark)",
              }}
            >
              {topic}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
