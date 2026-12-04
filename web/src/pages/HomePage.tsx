import { Link, useNavigate } from "react-router-dom";
import { BarChart3, ChevronRight, Coins, Compass, Flame, NotebookPen, Sparkles, Sprout, Star, Wand2, PenLine } from "lucide-react";
import { useApi } from "../api/hooks";
import { useApp } from "../lib/app";
import { Grass } from "../components/Grass";
import { CptiHex } from "../components/CptiHex";
import { Avatar, Cover, Empty, ErrorState, PageSkeleton, ProgressBar, SectionHeader } from "../components/ui";
import { ConnectionDot, Logo } from "../components/Layout";
import { formatDate, hashTag, percent, TYPE_LABEL } from "../lib/format";
import { useEffect } from "react";

const QUICK = [
  { to: "/review/new", label: "감상록 작성", sub: "기록하고 정리하기", icon: NotebookPen, color: "#7048E8" },
  { to: "/dashboard", label: "대시보드", sub: "활동 기록 확인", icon: BarChart3, color: "#2F9E62" },
  { to: "/cpti", label: "CPTI 분석", sub: "나의 취향 분석", icon: Wand2, color: "#1C7ED6" },
  { to: "/recommend", label: "추천 콘텐츠", sub: "맞춤 콘텐츠 추천", icon: Compass, color: "#E8590C" },
];

export default function HomePage() {
  const { data, loading, error, reload } = useApi("home.get", {});
  const { user, setUser } = useApp();
  const nav = useNavigate();

  useEffect(() => {
    if (data?.user) setUser(data.user);
  }, [data?.user, setUser]);

  const me = data?.user ?? user;

  return (
    <div className="page home">
      <header className="home-top">
        <div>
          <Logo />
          <p className="tagline">기억을 다시, 콘텐츠를 이어가요</p>
        </div>
        <div className="row gap-sm">
          <span className="mobile-only">
            <ConnectionDot />
          </span>
          {data && (
            <Link to="/my" className="point-pill" title="보유 포인트">
              <Coins size={14} /> {data.points.balance.toLocaleString()}P
            </Link>
          )}
          {me && (
            <Link to="/my" aria-label="마이페이지">
              <Avatar user={me} size={36} />
            </Link>
          )}
        </div>
      </header>

      <div className="greeting">
        <h1>안녕하세요, {me?.nickname ?? ""}님!</h1>
        <p className="muted">오늘도 콘텐츠와 함께 좋은 하루 보내세요.</p>
      </div>

      {loading && !data ? (
        <PageSkeleton />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data ? (
        <div className="home-grid">
          {/* 연속 활동 + 잔디 */}
          <section className="card streak-card area-streak">
            <div className="streak-left">
              <div className="streak-icon">
                <Sprout size={26} />
              </div>
              <div>
                <div className="streak-num">{data.activity.currentStreak}</div>
                <div className="streak-label">일 연속 활동 중</div>
                <div className="muted small">
                  이번 주 {data.activity.thisWeek}회 · 최장 {data.activity.longestStreak}일
                </div>
              </div>
            </div>
            <Grass days={data.activity.days} weeks={12} compact />
          </section>

          {/* 오늘 이어볼 콘텐츠 */}
          <section className="area-continue">
            <SectionHeader title="오늘 이어볼 콘텐츠" to="/library" />
            {data.continueWatching.length === 0 ? (
              <Empty text="감상 중인 콘텐츠가 없어요.">
                <Link to="/library" className="btn btn-soft btn-sm">
                  서재에 담으러 가기
                </Link>
              </Empty>
            ) : (
              <div className="stack">
                {data.continueWatching.map((e) => {
                  const pct = percent(e.position, e.item.totalUnits);
                  return (
                    <article key={e.id} className="card continue-card">
                      <Cover title={e.item.title} color={e.item.coverColor} size={68} />
                      <div className="continue-body">
                        <h3>{e.item.title}</h3>
                        <p className="muted small">
                          {TYPE_LABEL[e.item.type]} · {e.item.creator}
                        </p>
                        <span className="tag">
                          {e.position}
                          {e.item.unitLabel}까지 감상
                        </span>
                        <div className="row gap-sm">
                          <ProgressBar value={pct} />
                          <span className="small muted">{pct}%</span>
                        </div>
                        <p className="muted small">
                          {e.position < e.item.totalUnits
                            ? `다음 감상: ${e.position + 1}${e.item.unitLabel}`
                            : "끝까지 감상했어요"}
                          {e.daysSinceLast > 0 && ` · ${e.daysSinceLast}일 전`}
                        </p>
                      </div>
                      <button className="recap-cta" onClick={() => nav(`/recap/${e.id}`)}>
                        <span className="recap-cta-title">
                          <Sparkles size={14} /> AI 복기하기
                        </span>
                        <span className="small">
                          {e.position}
                          {e.item.unitLabel}까지 내용을 스포일러 없이 요약해 빠르게 복기해보세요!
                        </span>
                        <ChevronRight size={16} className="recap-cta-arrow" />
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* 퀵 메뉴 */}
          <section className="quick-grid area-quick">
            {QUICK.map((q) => (
              <Link key={q.to} to={q.to} className="card quick-item">
                <q.icon size={26} color={q.color} />
                <strong>{q.label}</strong>
                <span className="muted xsmall">{q.sub}</span>
              </Link>
            ))}
          </section>

          {/* 이번 주 활동 + CPTI */}
          <section className="two-col area-mini">
            <div className="card mini-card">
              <h3 className="mini-title">이번 주 활동</h3>
              <Grass days={data.activity.days} weeks={4} />
              <div className="mini-stats">
                <div>
                  <Flame size={16} color="#E8590C" />
                  <strong>{data.activity.currentStreak}일</strong>
                  <span className="muted xsmall">연속 활동</span>
                </div>
                <div>
                  <Star size={16} color="#F08C00" />
                  <strong>{data.activity.total}개</strong>
                  <span className="muted xsmall">총 활동</span>
                </div>
              </div>
            </div>
            <Link to="/cpti" className="card mini-card cpti-mini">
              <div className="row between">
                <h3 className="mini-title">나의 CPTI 유형</h3>
                <span className="tag">자세히 보기</span>
              </div>
              <div className="center">
                <CptiHex code={data.cpti.code} size={112} />
              </div>
              <p className="small center">{data.cpti.title || "아직 분석할 기록이 적어요"}</p>
              <div className="chips-wrap center-x">
                {data.cpti.keywords.slice(0, 4).map((k) => (
                  <span key={k} className="tag tag-xs">
                    {hashTag(k)}
                  </span>
                ))}
              </div>
            </Link>
          </section>

          {/* 최근 기록 */}
          <section className="area-recent">
            <SectionHeader title="최근 기록" to="/review/new" />
            {data.recentReviews.length === 0 ? (
              <Empty text="아직 작성한 감상록이 없어요.">
                <Link to="/review/new" className="btn btn-soft btn-sm">
                  <PenLine size={14} /> 첫 감상록 쓰기
                </Link>
              </Empty>
            ) : (
              <div className="card list-card">
                {data.recentReviews.map((r) => (
                  <Link key={r.id} to={`/recap/${r.entryId}`} className="list-row">
                    <div className="row-icon">
                      <PenLine size={18} />
                    </div>
                    <div className="grow">
                      <strong>{r.itemTitle}</strong>
                      <p className="muted small">
                        {TYPE_LABEL[r.itemType]} · {r.position}
                        {r.unitLabel}까지 감상 · 감상록 작성 완료
                      </p>
                    </div>
                    <span className="muted xsmall">{formatDate(r.createdAt)}</span>
                    <ChevronRight size={16} className="muted" />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
