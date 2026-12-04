import { CalendarCheck, Clock, Flame, Trophy, Activity, BookOpen, PenLine, CheckCircle2 } from "lucide-react";
import { useApi } from "../api/hooks";
import type { KeyCount } from "../api/types";
import { Grass, GrassLegend } from "../components/Grass";
import { ErrorState, PageHeader, PageSkeleton, Skeleton } from "../components/ui";
import { formatMinutes, labelFor } from "../lib/format";

const TYPE_COLORS: Record<string, string> = {
  movie: "#5B3FD6",
  drama: "#1C7ED6",
  webtoon: "#2F9E62",
  book: "#E8590C",
};
const FALLBACK = ["#5B3FD6", "#1C7ED6", "#2F9E62", "#E8590C", "#D6409F", "#8B8D98"];

export default function DashboardPage() {
  const act = useApi("activity.get", { days: 182 });
  const stats = useApi("stats.get", {});

  return (
    <div className="page">
      <PageHeader title="감상 대시보드" />

      {act.loading && !act.data ? (
        <PageSkeleton />
      ) : act.error && !act.data ? (
        <ErrorState error={act.error} onRetry={act.reload} />
      ) : act.data ? (
        <>
          <div className="stat-tiles">
            <StatTile icon={<Flame size={18} color="#E8590C" />} label="현재 연속" value={`${act.data.currentStreak}일`} />
            <StatTile icon={<Trophy size={18} color="#F08C00" />} label="최장 연속" value={`${act.data.longestStreak}일`} />
            <StatTile icon={<Activity size={18} color="var(--primary)" />} label="총 활동" value={`${act.data.total}회`} />
            <StatTile icon={<CalendarCheck size={18} color="#2F9E62" />} label="이번 주" value={`${act.data.thisWeek}회`} />
          </div>
          <section className="card">
            <h3 className="card-title">최근 26주 활동</h3>
            <div className="grass-scroll">
              <Grass days={act.data.days} weeks={26} showMonths />
            </div>
            <div className="row between">
              <span className="muted xsmall">감상 기록 · 감상록 · AI 복기 활동이 모두 쌓여요</span>
              <GrassLegend />
            </div>
          </section>
        </>
      ) : null}

      {stats.loading && !stats.data ? (
        <div className="dash-grid">
          <Skeleton h={220} r={16} />
          <Skeleton h={220} r={16} />
        </div>
      ) : stats.error && !stats.data ? (
        <ErrorState error={stats.error} onRetry={stats.reload} />
      ) : stats.data ? (
        <>
          <div className="stat-tiles">
            <StatTile icon={<Clock size={18} color="var(--primary)" />} label="총 감상 시간" value={formatMinutes(stats.data.totalMinutes)} />
            <StatTile icon={<BookOpen size={18} color="#1C7ED6" />} label="서재 작품" value={`${stats.data.libraryCount}개`} />
            <StatTile icon={<CheckCircle2 size={18} color="#2F9E62" />} label="완료" value={`${stats.data.doneCount}개`} />
            <StatTile icon={<PenLine size={18} color="#D6409F" />} label="감상록" value={`${stats.data.reviewCount}개`} />
          </div>
          <div className="dash-grid">
            <section className="card">
              <h3 className="card-title">콘텐츠 유형</h3>
              <Donut data={stats.data.typeCounts} colorOf={(k, i) => TYPE_COLORS[k] ?? FALLBACK[i % FALLBACK.length]} />
            </section>
            <section className="card">
              <h3 className="card-title">선호 장르 TOP 5</h3>
              <HBars data={[...stats.data.genreCounts].sort((a, b) => b.count - a.count).slice(0, 5)} />
            </section>
            <section className="card span-all">
              <h3 className="card-title">시간대별 활동</h3>
              <HourHistogram data={stats.data.hourHistogram} />
            </section>
            <section className="card">
              <h3 className="card-title">감상 포커스</h3>
              <Donut data={stats.data.focusCounts} colorOf={(_, i) => FALLBACK[i % FALLBACK.length]} />
            </section>
            <section className="card">
              <h3 className="card-title">형식 · 세계관</h3>
              <HBars data={[...stats.data.formatCounts, ...stats.data.worldCounts]} />
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}

function StatTile({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="card stat-tile">
      <div className="row gap-sm muted small">
        {icon}
        {label}
      </div>
      <strong className="stat-value">{value}</strong>
    </div>
  );
}

function Donut({ data, colorOf }: { data: KeyCount[]; colorOf: (key: string, i: number) => string }) {
  const total = data.reduce((s, d) => s + d.count, 0);
  if (!total) return <p className="muted small center pad">아직 데이터가 없어요.</p>;
  const R = 40;
  const C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 120 120" width="140" height="140" role="img" aria-label="비율 차트">
        <circle cx="60" cy="60" r={R} fill="none" stroke="var(--surface-2)" strokeWidth="18" />
        {data.map((d, i) => {
          if (!d.count) return null;
          const len = (d.count / total) * C;
          const gap = data.filter((x) => x.count).length > 1 ? 2 : 0;
          const el = (
            <circle
              key={d.key}
              cx="60"
              cy="60"
              r={R}
              fill="none"
              stroke={colorOf(d.key, i)}
              strokeWidth="18"
              strokeDasharray={`${Math.max(0, len - gap)} ${C}`}
              strokeDashoffset={-acc}
              transform="rotate(-90 60 60)"
            >
              <title>{`${labelFor(d.key)} ${d.count}`}</title>
            </circle>
          );
          acc += len;
          return el;
        })}
        <text x="60" y="58" textAnchor="middle" className="donut-total">
          {total}
        </text>
        <text x="60" y="74" textAnchor="middle" className="donut-sub">
          합계
        </text>
      </svg>
      <ul className="legend">
        {data.map((d, i) => (
          <li key={d.key}>
            <span className="swatch" style={{ background: colorOf(d.key, i) }} />
            {labelFor(d.key)}
            <strong>{d.count}</strong>
            <span className="muted xsmall">{Math.round((d.count / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HBars({ data }: { data: KeyCount[] }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  if (data.length === 0) return <p className="muted small center pad">아직 데이터가 없어요.</p>;
  return (
    <ul className="hbars">
      {data.map((d) => (
        <li key={d.key}>
          <span className="hbar-label">{labelFor(d.key)}</span>
          <span className="hbar-track">
            <span className="hbar-fill" style={{ width: `${(d.count / max) * 100}%` }} />
          </span>
          <strong className="hbar-val">{d.count}</strong>
        </li>
      ))}
    </ul>
  );
}

function HourHistogram({ data }: { data: number[] }) {
  const hours = Array.from({ length: 24 }, (_, i) => data[i] ?? 0);
  const max = Math.max(1, ...hours);
  const peak = hours.indexOf(Math.max(...hours));
  const W = 480;
  const H = 140;
  const bw = W / 24;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="hist" role="img" aria-label="시간대별 활동 히스토그램">
        <line x1="0" y1={H} x2={W} y2={H} stroke="var(--line)" />
        {hours.map((v, i) => {
          const h = (v / max) * (H - 8);
          return (
            <g key={i}>
              <rect x={i * bw + 3} y={H - h} width={bw - 6} height={Math.max(h, v ? 2 : 0)} rx="3" fill={i === peak && v ? "var(--primary)" : "var(--primary-soft-strong)"}>
                <title>{`${i}시 · ${v}회`}</title>
              </rect>
              {i % 3 === 0 && (
                <text x={i * bw + bw / 2} y={H + 14} textAnchor="middle" className="axis-text">
                  {i}시
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {hours.some((v) => v) && <p className="muted small">가장 활발한 시간대는 {peak}시예요.</p>}
    </div>
  );
}
