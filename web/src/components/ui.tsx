import { useEffect, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ChevronLeft, ChevronRight, Inbox, Loader2, RotateCw, X } from "lucide-react";
import type { ApiError } from "../api/ws";
import type { User } from "../api/types";
import { frameColor, useApp } from "../lib/app";
import { initial, shade } from "../lib/format";

export function Spinner({ size = 20 }: { size?: number }) {
  return <Loader2 size={size} className="spin" aria-label="불러오는 중" />;
}

export function Skeleton({ h = 16, w = "100%", r = 8 }: { h?: number; w?: number | string; r?: number }) {
  return <div className="skeleton" style={{ height: h, width: w, borderRadius: r }} />;
}

export function PageSkeleton() {
  return (
    <div className="stack" aria-busy="true">
      <Skeleton h={28} w="60%" />
      <Skeleton h={140} r={16} />
      <Skeleton h={96} r={16} />
      <Skeleton h={96} r={16} />
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error?: ApiError; onRetry?: () => void }) {
  return (
    <div className="state-box error">
      <AlertCircle size={28} />
      <p className="state-title">불러오지 못했어요</p>
      <p className="muted small">{error?.message ?? "잠시 후 다시 시도해 주세요."}</p>
      {onRetry && (
        <button className="btn btn-outline btn-sm" onClick={onRetry}>
          <RotateCw size={14} /> 다시 시도
        </button>
      )}
    </div>
  );
}

export function Empty({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <div className="state-box">
      <Inbox size={28} />
      <p className="muted">{text}</p>
      {children}
    </div>
  );
}

export function SectionHeader({ title, to, linkText = "전체 보기", right }: { title: string; to?: string; linkText?: string; right?: ReactNode }) {
  return (
    <div className="section-header">
      <h2>{title}</h2>
      {to ? (
        <Link to={to} className="link-more">
          {linkText} <ChevronRight size={14} />
        </Link>
      ) : (
        right
      )}
    </div>
  );
}

export function Cover({ title, color, size = 64 }: { title: string; color: string; size?: number }) {
  const c = color || "#5B3FD6";
  return (
    <div
      className="cover"
      style={{
        width: size,
        height: Math.round(size * 1.4),
        background: `linear-gradient(150deg, ${shade(c, 0.15)} 0%, ${c} 45%, ${shade(c, -0.45)} 100%)`,
        fontSize: Math.round(size * 0.42),
      }}
      aria-hidden="true"
    >
      {initial(title)}
    </div>
  );
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="progress" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="progress-fill" style={{ width: `${value}%` }} />
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="닫기">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Avatar({ user, size = 40 }: { user: User; size?: number }) {
  const { previews } = useApp();
  const ring = frameColor(user.avatarFrame, previews);
  return (
    <div
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.42),
        boxShadow: ring ? `0 0 0 3px var(--bg), 0 0 0 ${size > 60 ? 6 : 5}px ${ring}` : undefined,
      }}
    >
      {initial(user.nickname)}
    </div>
  );
}

export function Chip({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: ReactNode }) {
  return (
    <button type="button" className={`chip ${active ? "active" : ""}`} onClick={onClick}>
      {children}
    </button>
  );
}

export function PageHeader({ title, back, right }: { title: string; back?: boolean; right?: ReactNode }) {
  const nav = useNavigate();
  return (
    <header className="page-header">
      {back ? (
        <button className="icon-btn" onClick={() => (window.history.length > 1 ? nav(-1) : nav("/"))} aria-label="뒤로">
          <ChevronLeft size={22} />
        </button>
      ) : (
        <span className="page-header-spacer" />
      )}
      <h1>{title}</h1>
      {right ?? <span className="page-header-spacer" />}
    </header>
  );
}
