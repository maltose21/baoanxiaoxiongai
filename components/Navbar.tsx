import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="navbar">
      <div className="container navbar-content">
        <Link href="/" className="logo">
          🐻 宝安小熊AI
        </Link>
        <ul className="nav-links">
          <li><Link href="/">榜单</Link></li>
          <li><Link href="/trending">趋势</Link></li>
          <li><Link href="/analysis">分析</Link></li>
          <li><Link href="/about">关于</Link></li>
        </ul>
      </div>
    </nav>
  );
}
