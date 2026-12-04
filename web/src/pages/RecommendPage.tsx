import { useState } from "react";
import { BookmarkPlus, Check, Compass, CornerDownRight } from "lucide-react";
import { api, ApiError } from "../api/ws";
import { useApi } from "../api/hooks";
import type { ContentType } from "../api/types";
import { useApp } from "../lib/app";
import { Chip, Cover, Empty, ErrorState, PageHeader, Skeleton, Spinner } from "../components/ui";
import { TYPE_LABEL } from "../lib/format";

const TYPES: (ContentType | "all")[] = ["all", "movie", "drama", "webtoon", "book"];

function scoreText(score: number): string {
  const v = score <= 1 ? score * 100 : score;
  return `${Math.round(v)}%`;
}

export default function RecommendPage() {
  const { toast } = useApp();
  const [type, setType] = useState<ContentType | "all">("all");
  const { data, loading, error, reload } = useApi("recommend.list", type === "all" ? { limit: 20 } : { type, limit: 20 });
  const [added, setAdded] = useState<Set<number>>(new Set());
  const [adding, setAdding] = useState<number | null>(null);

  const add = async (catalogId: number, title: string) => {
    setAdding(catalogId);
    try {
      await api.request("library.add", { catalogId });
      toast(`'${title}'을(를) 서재에 담았어요`);
      setAdded((s) => new Set(s).add(catalogId));
    } catch (e) {
      const err = e as ApiError;
      if (err.code === "ALREADY_EXISTS") {
        setAdded((s) => new Set(s).add(catalogId));
        toast("이미 서재에 있는 작품이에요");
      } else toast(err.message, "error");
    } finally {
      setAdding(null);
    }
  };

  return (
    <div className="page">
      <PageHeader title="추천 콘텐츠" back />
      {data && (
        <div className="hint-banner soft">
          <Compass size={16} />
          <p className="small">
            <strong>{data.cptiCode || "-"}</strong> 유형
            {data.topGenres.length > 0 && <> · 자주 본 장르 {data.topGenres.join(", ")}</>} 기반으로 골랐어요.
          </p>
        </div>
      )}
      <div className="chips">
        {TYPES.map((t) => (
          <Chip key={t} active={type === t} onClick={() => setType(t)}>
            {t === "all" ? "전체" : TYPE_LABEL[t]}
          </Chip>
        ))}
      </div>
      {loading && !data ? (
        <div className="grid-cards">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} h={150} r={16} />
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data && data.items.length === 0 ? (
        <Empty text="추천할 작품이 아직 없어요. 감상 기록을 더 남겨 보세요." />
      ) : (
        <div className={`grid-cards ${loading ? "dim" : ""}`}>
          {data?.items.map(({ item, score, reason }) => {
            const isAdded = added.has(item.id);
            return (
              <article key={item.id} className="card entry-card">
                <div className="row gap">
                  <Cover title={item.title} color={item.coverColor} size={60} />
                  <div className="grow">
                    <div className="row between">
                      <h3>{item.title}</h3>
                      <span className="score">{scoreText(score)}</span>
                    </div>
                    <p className="muted small">
                      {TYPE_LABEL[item.type]} · {item.creator} · {item.year}
                    </p>
                    <div className="chips-wrap">
                      {item.genres.map((g) => (
                        <span key={g} className="tag tag-xs">
                          {g}
                        </span>
                      ))}
                    </div>
                    <p className="small reason">
                      <CornerDownRight size={12} /> {reason}
                    </p>
                  </div>
                </div>
                <div className="entry-actions">
                  <button className={`btn btn-sm ${isAdded ? "btn-outline" : "btn-primary"}`} disabled={isAdded || adding === item.id} onClick={() => add(item.id, item.title)}>
                    {isAdded ? <Check size={14} /> : adding === item.id ? <Spinner size={14} /> : <BookmarkPlus size={14} />}
                    {isAdded ? "서재에 담음" : "서재에 담기"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
