import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookmarkPlus, Check, Clock, PenLine, Search, Sparkles } from "lucide-react";
import { api, ApiError } from "../api/ws";
import { useApi } from "../api/hooks";
import type { CatalogItem, ContentType, LibraryEntry } from "../api/types";
import { useApp } from "../lib/app";
import { ProgressDialog } from "../components/ProgressDialog";
import { Chip, Cover, Empty, ErrorState, PageHeader, ProgressBar, Skeleton, Spinner } from "../components/ui";
import { percent, STATUS_LABEL, TYPE_LABEL } from "../lib/format";

type Filter = "all" | LibraryEntry["status"];

export default function LibraryPage() {
  const [tab, setTab] = useState<"mine" | "search">("mine");
  const lib = useApi("library.list", {});
  const entries = lib.data?.entries ?? [];

  return (
    <div className="page">
      <PageHeader title="나의 기록" />
      <div className="seg">
        <button className={tab === "mine" ? "active" : ""} onClick={() => setTab("mine")}>
          내 서재 {lib.data ? `(${entries.length})` : ""}
        </button>
        <button className={tab === "search" ? "active" : ""} onClick={() => setTab("search")}>
          작품 찾기
        </button>
      </div>
      {tab === "mine" ? (
        <MyLibrary
          loading={lib.loading && !lib.data}
          error={lib.error && !lib.data ? lib.error : undefined}
          entries={entries}
          reload={lib.reload}
          onUpdate={(e) => lib.setData({ entries: entries.map((x) => (x.id === e.id ? e : x)) })}
          goSearch={() => setTab("search")}
        />
      ) : (
        <CatalogSearch
          ownedIds={new Set(entries.map((e) => e.item.id))}
          onAdded={(e) => lib.setData({ entries: [e, ...entries] })}
        />
      )}
    </div>
  );
}

function MyLibrary(props: {
  loading: boolean;
  error?: ApiError;
  entries: LibraryEntry[];
  reload: () => void;
  onUpdate: (e: LibraryEntry) => void;
  goSearch: () => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<LibraryEntry | null>(null);

  if (props.loading)
    return (
      <div className="stack">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} h={120} r={16} />
        ))}
      </div>
    );
  if (props.error) return <ErrorState error={props.error} onRetry={props.reload} />;

  const list = props.entries.filter((e) => filter === "all" || e.status === filter);

  return (
    <div className="stack">
      <div className="chips">
        {(["all", "watching", "paused", "done"] as Filter[]).map((f) => (
          <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>
            {f === "all" ? "전체" : STATUS_LABEL[f]}
          </Chip>
        ))}
      </div>
      {list.length === 0 ? (
        <Empty text="서재가 비어 있어요.">
          <button className="btn btn-soft btn-sm" onClick={props.goSearch}>
            <Search size={14} /> 작품 찾기
          </button>
        </Empty>
      ) : (
        <div className="grid-cards">
          {list.map((e) => {
            const pct = percent(e.position, e.item.totalUnits);
            return (
              <article key={e.id} className="card entry-card">
                <div className="row gap">
                  <Cover title={e.item.title} color={e.item.coverColor} size={56} />
                  <div className="grow">
                    <div className="row between">
                      <h3>{e.item.title}</h3>
                      <span className={`status status-${e.status}`}>{STATUS_LABEL[e.status]}</span>
                    </div>
                    <p className="muted small">
                      {TYPE_LABEL[e.item.type]} · {e.item.creator} · {e.item.year}
                    </p>
                    <div className="row gap-sm">
                      <ProgressBar value={pct} />
                      <span className="small muted nowrap">
                        {e.position}/{e.item.totalUnits}
                        {e.item.unitLabel}
                      </span>
                    </div>
                    <p className="muted xsmall">
                      <Clock size={11} /> {e.daysSinceLast === 0 ? "오늘" : `${e.daysSinceLast}일 전`} 감상 · 감상록 {e.reviewCount}개
                    </p>
                  </div>
                </div>
                <div className="entry-actions">
                  <button className="btn btn-outline btn-sm" onClick={() => setEditing(e)}>
                    진행 기록
                  </button>
                  <Link to={`/review/new?entryId=${e.id}`} className="btn btn-outline btn-sm">
                    <PenLine size={14} /> 감상록
                  </Link>
                  <Link to={`/recap/${e.id}`} className="btn btn-soft btn-sm">
                    <Sparkles size={14} /> AI 복기
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {editing && <ProgressDialog entry={editing} onClose={() => setEditing(null)} onSaved={props.onUpdate} />}
    </div>
  );
}

const TYPES: (ContentType | "all")[] = ["all", "movie", "drama", "webtoon", "book"];

function CatalogSearch({ ownedIds, onAdded }: { ownedIds: Set<number>; onAdded: (e: LibraryEntry) => void }) {
  const { toast } = useApp();
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [type, setType] = useState<ContentType | "all">("all");
  const [items, setItems] = useState<CatalogItem[]>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError>();
  const [adding, setAdding] = useState<number | null>(null);

  const run = () => {
    setLoading(true);
    setError(undefined);
    api
      .request("catalog.search", type === "all" ? { query: submitted } : { query: submitted, type })
      .then((d) => setItems(d.items))
      .catch((e: ApiError) => setError(e))
      .finally(() => setLoading(false));
  };

  // 검색어/유형이 바뀔 때마다 다시 검색
  useEffect(run, [submitted, type]);

  const add = async (it: CatalogItem) => {
    setAdding(it.id);
    try {
      const d = await api.request("library.add", { catalogId: it.id });
      onAdded(d.entry);
      toast(`'${it.title}'을(를) 서재에 담았어요`);
    } catch (e) {
      const err = e as ApiError;
      toast(err.code === "ALREADY_EXISTS" ? "이미 서재에 있는 작품이에요" : err.message, "error");
    } finally {
      setAdding(null);
    }
  };

  return (
    <div className="stack">
      <form
        className="search-box"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(query.trim());
        }}
      >
        <Search size={18} className="muted" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="제목, 작가, 장르로 검색" aria-label="작품 검색" />
        <button className="btn btn-primary btn-sm">검색</button>
      </form>
      <div className="chips">
        {TYPES.map((t) => (
          <Chip key={t} active={type === t} onClick={() => setType(t)}>
            {t === "all" ? "전체" : TYPE_LABEL[t]}
          </Chip>
        ))}
      </div>
      {loading ? (
        <div className="center pad">
          <Spinner />
        </div>
      ) : error ? (
        <ErrorState error={error} onRetry={run} />
      ) : items && items.length === 0 ? (
        <Empty text="검색 결과가 없어요." />
      ) : (
        <div className="grid-cards">
          {items?.map((it) => {
            const owned = ownedIds.has(it.id);
            return (
              <article key={it.id} className="card entry-card">
                <div className="row gap">
                  <Cover title={it.title} color={it.coverColor} size={56} />
                  <div className="grow">
                    <h3>{it.title}</h3>
                    <p className="muted small">
                      {TYPE_LABEL[it.type]} · {it.creator} · {it.year} · 전체 {it.totalUnits}
                      {it.unitLabel}
                    </p>
                    <div className="chips-wrap">
                      {it.genres.map((g) => (
                        <span key={g} className="tag tag-xs">
                          {g}
                        </span>
                      ))}
                    </div>
                    {it.synopsis && <p className="small muted clamp-2">{it.synopsis}</p>}
                  </div>
                </div>
                <div className="entry-actions">
                  <button className={`btn btn-sm ${owned ? "btn-outline" : "btn-primary"}`} disabled={owned || adding === it.id} onClick={() => add(it)}>
                    {owned ? <Check size={14} /> : adding === it.id ? <Spinner size={14} /> : <BookmarkPlus size={14} />}
                    {owned ? "서재에 있음" : "서재에 담기"}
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
