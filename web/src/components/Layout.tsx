import { NavLink, Outlet, Link } from "react-router-dom";
import { BarChart3, BookOpen, Coins, Home, Plus, Sparkles, User as UserIcon, Wand2, Compass, WifiOff } from "lucide-react";
import { useConnState } from "../api/hooks";
import { api } from "../api/ws";
import { useApp } from "../lib/app";
import { Avatar } from "./ui";

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
  end?: boolean;
  plus?: boolean;
}

const TABS: NavItem[] = [
  { to: "/", label: "홈", icon: Home, end: true },
  { to: "/library", label: "기록", icon: BookOpen },
  { to: "/review/new", label: "감상록", icon: Plus, plus: true },
  { to: "/dashboard", label: "대시보드", icon: BarChart3 },
  { to: "/my", label: "마이", icon: UserIcon },
];

const SIDE_EXTRA: NavItem[] = [
  { to: "/cpti", label: "CPTI 분석", icon: Wand2 },
  { to: "/recommend", label: "추천 콘텐츠", icon: Compass },
];

export function Logo() {
  return (
    <Link to="/" className="logo">
      Remento
      <Sparkles size={16} className="logo-spark" />
    </Link>
  );
}

export function ConnectionDot() {
  const s = useConnState();
  const label = s === "open" ? "서버 연결됨" : s === "connecting" ? "연결 중" : "연결 끊김";
  return <span className={`conn-dot ${s}`} title={label} aria-label={label} />;
}

function ConnectionBanner() {
  const s = useConnState();
  if (s === "open") return null;
  return (
    <div className="conn-banner" role="status">
      <WifiOff size={14} />
      {s === "connecting" ? "서버에 연결하는 중이에요…" : "서버와 연결이 끊어졌어요. 다시 연결하는 중이에요."}
      <button className="link-btn" onClick={() => api.reconnectNow()}>
        지금 연결
      </button>
    </div>
  );
}

function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`}>
          {t.kind === "points" && <Coins size={16} />}
          {t.text}
        </div>
      ))}
    </div>
  );
}

export function Layout() {
  const { user } = useApp();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Logo />
        <p className="tagline">기억을 다시, 콘텐츠를 이어가요</p>
        <nav className="side-nav">
          {[...TABS, ...SIDE_EXTRA].map((t) => (
            <NavLink key={t.to} to={t.to} end={t.end} className="side-link">
              <t.icon size={18} />
              {t.plus ? "감상록 작성" : t.label}
            </NavLink>
          ))}
        </nav>
        {user && (
          <Link to="/my" className="side-user">
            <Avatar user={user} size={36} />
            <div>
              <strong>{user.nickname}</strong>
              <span className="muted small">{user.email}</span>
            </div>
          </Link>
        )}
        <div className="side-conn">
          <ConnectionDot /> <span className="muted small">게이트웨이</span>
        </div>
      </aside>

      <div className="main-col">
        <ConnectionBanner />
        <main className="content">
          <Outlet />
        </main>
      </div>

      <nav className="tabbar" aria-label="주요 메뉴">
        {TABS.map((t) =>
          t.plus ? (
            <NavLink key={t.to} to={t.to} className="tab-plus" aria-label="감상록 작성">
              <Plus size={26} />
            </NavLink>
          ) : (
            <NavLink key={t.to} to={t.to} end={t.end} className="tab">
              <t.icon size={22} />
              <span>{t.label}</span>
            </NavLink>
          ),
        )}
      </nav>
      <Toasts />
    </div>
  );
}

export function StandaloneToasts() {
  return <Toasts />;
}
