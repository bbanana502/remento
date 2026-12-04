import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Plus, Save, Star, Trash2, Users, GitBranch, ListOrdered, MessageSquareText } from "lucide-react";
import { api, ApiError } from "../api/ws";
import { useApi } from "../api/hooks";
import type { Character, Relation, RelationKind, Review, StoryEvent } from "../api/types";
import { useApp } from "../lib/app";
import { Empty, ErrorState, PageHeader, Skeleton, Spinner } from "../components/ui";
import { formatDate, KIND_LABEL, TYPE_LABEL, labelFor } from "../lib/format";

const KINDS: RelationKind[] = ["ally", "rival", "love", "family", "etc"];

interface EventDraft {
  title: string;
  detail: string;
  position: string; // 빈 문자열이면 감상록 위치를 사용
}

export default function ReviewPage() {
  const { toast } = useApp();
  const [params] = useSearchParams();
  const lib = useApi("library.list", {});
  const reviews = useApi("review.list", { limit: 20 });

  const [entryId, setEntryId] = useState<number | "">("");
  const [position, setPosition] = useState("");
  const [characters, setCharacters] = useState<Character[]>([{ name: "", role: "", note: "" }]);
  const [relations, setRelations] = useState<Relation[]>([]);
  const [events, setEvents] = useState<EventDraft[]>([{ title: "", detail: "", position: "" }]);
  const [reviewText, setReviewText] = useState("");
  const [rating, setRating] = useState(4);
  const [focus, setFocus] = useState<"story" | "visual">("story");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const entries = lib.data?.entries ?? [];
  const entry = entries.find((e) => e.id === entryId);

  // 진입 시 쿼리스트링 또는 첫 작품 선택
  useEffect(() => {
    if (!lib.data || entryId !== "") return;
    const q = Number(params.get("entryId"));
    const pick = lib.data.entries.find((e) => e.id === q) ?? lib.data.entries[0];
    if (pick) {
      setEntryId(pick.id);
      setPosition(String(pick.position || 1));
    }
  }, [lib.data, params, entryId]);

  const names = characters.map((c) => c.name.trim()).filter(Boolean);

  const updateChar = (i: number, patch: Partial<Character>) => setCharacters((cs) => cs.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const updateRel = (i: number, patch: Partial<Relation>) => setRelations((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const updateEv = (i: number, patch: Partial<EventDraft>) => setEvents((es) => es.map((e, j) => (j === i ? { ...e, ...patch } : e)));

  const reset = () => {
    setCharacters([{ name: "", role: "", note: "" }]);
    setRelations([]);
    setEvents([{ title: "", detail: "", position: "" }]);
    setReviewText("");
    setRating(4);
    setFocus("story");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entry) {
      setError("작품을 먼저 골라 주세요.");
      return;
    }
    const pos = Number(position);
    if (!Number.isFinite(pos) || pos < 1 || (entry.item.totalUnits > 0 && pos > entry.item.totalUnits)) {
      setError(`감상 위치는 1 ~ ${entry.item.totalUnits} 사이로 입력해 주세요.`);
      return;
    }
    const chars = characters.filter((c) => c.name.trim()).map((c) => ({ name: c.name.trim(), role: c.role.trim(), note: c.note.trim() }));
    const rels = relations.filter((r) => r.from && r.to && r.from !== r.to);
    const evs: StoryEvent[] = events
      .filter((ev) => ev.title.trim())
      .map((ev) => ({ title: ev.title.trim(), detail: ev.detail.trim(), position: ev.position ? Number(ev.position) : pos }));
    setSaving(true);
    setError("");
    try {
      await api.request("review.create", {
        entryId: entry.id,
        position: pos,
        characters: chars,
        relations: rels,
        events: evs,
        reviewText: reviewText.trim(),
        rating,
        focus,
      });
      toast("감상록을 저장했어요");
      reset();
      reviews.reload();
      lib.reload();
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <PageHeader title="감상록 작성" back />
      <div className="review-layout">
        <form className="stack" onSubmit={submit}>
          {lib.loading && !lib.data ? (
            <Skeleton h={120} r={16} />
          ) : lib.error && !lib.data ? (
            <ErrorState error={lib.error} onRetry={lib.reload} />
          ) : entries.length === 0 ? (
            <Empty text="먼저 서재에 작품을 담아 주세요.">
              <Link to="/library" className="btn btn-soft btn-sm">
                작품 찾으러 가기
              </Link>
            </Empty>
          ) : (
            <section className="card stack">
              <label className="field">
                <span>어떤 작품인가요?</span>
                <select
                  value={entryId}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    setEntryId(id);
                    const en = entries.find((x) => x.id === id);
                    if (en) setPosition(String(en.position || 1));
                  }}
                >
                  {entries.map((e) => (
                    <option key={e.id} value={e.id}>
                      [{TYPE_LABEL[e.item.type]}] {e.item.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>어디까지 봤나요? {entry ? `(${entry.item.unitLabel}, 전체 ${entry.item.totalUnits})` : ""}</span>
                <input type="number" min={1} max={entry?.item.totalUnits || undefined} value={position} onChange={(e) => setPosition(e.target.value)} required />
              </label>
            </section>
          )}

          {/* 등장인물 */}
          <section className="card stack">
            <h3 className="card-title">
              <Users size={16} /> 등장인물
            </h3>
            {characters.map((c, i) => (
              <div key={i} className="dyn-row">
                <input placeholder="이름" value={c.name} onChange={(e) => updateChar(i, { name: e.target.value })} aria-label="인물 이름" />
                <input placeholder="역할 (예: 주인공)" value={c.role} onChange={(e) => updateChar(i, { role: e.target.value })} aria-label="역할" />
                <input className="span-2" placeholder="메모" value={c.note} onChange={(e) => updateChar(i, { note: e.target.value })} aria-label="메모" />
                <button type="button" className="icon-btn danger" onClick={() => setCharacters((cs) => cs.filter((_, j) => j !== i))} aria-label="인물 삭제">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCharacters((cs) => [...cs, { name: "", role: "", note: "" }])}>
              <Plus size={14} /> 인물 추가
            </button>
          </section>

          {/* 관계 */}
          <section className="card stack">
            <h3 className="card-title">
              <GitBranch size={16} /> 인물 관계
            </h3>
            {names.length < 2 && <p className="muted small">등장인물을 두 명 이상 입력하면 관계를 추가할 수 있어요.</p>}
            {relations.map((r, i) => (
              <div key={i} className="dyn-row">
                <select value={r.from} onChange={(e) => updateRel(i, { from: e.target.value })} aria-label="인물 1">
                  <option value="">인물 선택</option>
                  {names.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <select value={r.to} onChange={(e) => updateRel(i, { to: e.target.value })} aria-label="인물 2">
                  <option value="">인물 선택</option>
                  {names.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <input placeholder="관계 (예: 신뢰)" value={r.label} onChange={(e) => updateRel(i, { label: e.target.value })} aria-label="관계 이름" />
                <select value={r.kind} onChange={(e) => updateRel(i, { kind: e.target.value as RelationKind })} aria-label="관계 종류">
                  {KINDS.map((k) => (
                    <option key={k} value={k}>
                      {KIND_LABEL[k]}
                    </option>
                  ))}
                </select>
                <button type="button" className="icon-btn danger" onClick={() => setRelations((rs) => rs.filter((_, j) => j !== i))} aria-label="관계 삭제">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={names.length < 2}
              onClick={() => setRelations((rs) => [...rs, { from: names[0] ?? "", to: names[1] ?? "", label: "", kind: "ally" }])}
            >
              <Plus size={14} /> 관계 추가
            </button>
          </section>

          {/* 주요 사건 */}
          <section className="card stack">
            <h3 className="card-title">
              <ListOrdered size={16} /> 주요 사건
            </h3>
            {events.map((ev, i) => (
              <div key={i} className="dyn-row">
                <input placeholder="사건 제목" value={ev.title} onChange={(e) => updateEv(i, { title: e.target.value })} aria-label="사건 제목" />
                <input
                  type="number"
                  min={1}
                  placeholder={`${position || "-"}${entry?.item.unitLabel ?? ""}`}
                  value={ev.position}
                  onChange={(e) => updateEv(i, { position: e.target.value })}
                  aria-label="사건 위치"
                />
                <input className="span-2" placeholder="자세한 내용" value={ev.detail} onChange={(e) => updateEv(i, { detail: e.target.value })} aria-label="사건 내용" />
                <button type="button" className="icon-btn danger" onClick={() => setEvents((es) => es.filter((_, j) => j !== i))} aria-label="사건 삭제">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEvents((es) => [...es, { title: "", detail: "", position: "" }])}>
              <Plus size={14} /> 사건 추가
            </button>
          </section>

          {/* 감상평 */}
          <section className="card stack">
            <h3 className="card-title">
              <MessageSquareText size={16} /> 감상평
            </h3>
            <textarea rows={5} value={reviewText} onChange={(e) => setReviewText(e.target.value)} placeholder="어떤 장면이 기억에 남았나요?" />
            <div className="row between wrap gap">
              <div className="stars" role="radiogroup" aria-label="별점">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n}점`} onClick={() => setRating(n)}>
                    <Star size={24} fill={n <= rating ? "var(--star)" : "none"} color={n <= rating ? "var(--star)" : "var(--line-strong)"} />
                  </button>
                ))}
              </div>
              <div className="radio-group">
                <label className={focus === "story" ? "active" : ""}>
                  <input type="radio" name="focus" checked={focus === "story"} onChange={() => setFocus("story")} />
                  스토리 중심
                </label>
                <label className={focus === "visual" ? "active" : ""}>
                  <input type="radio" name="focus" checked={focus === "visual"} onChange={() => setFocus("visual")} />
                  연출·작화 중심
                </label>
              </div>
            </div>
          </section>

          {error && <p className="form-error">{error}</p>}
          <button className="btn btn-primary btn-block btn-lg" disabled={saving || !entry}>
            {saving ? <Spinner size={16} /> : <Save size={16} />} 감상록 저장 (+20P)
          </button>
        </form>

        <aside className="stack">
          <h2 className="section-title">내 감상록</h2>
          {reviews.loading && !reviews.data ? (
            <Skeleton h={100} r={16} />
          ) : reviews.error && !reviews.data ? (
            <ErrorState error={reviews.error} onRetry={reviews.reload} />
          ) : (reviews.data?.reviews.length ?? 0) === 0 ? (
            <Empty text="아직 작성한 감상록이 없어요." />
          ) : (
            reviews.data!.reviews.map((r) => <ReviewCard key={r.id} r={r} />)
          )}
        </aside>
      </div>
    </div>
  );
}

function ReviewCard({ r }: { r: Review }) {
  return (
    <article className="card review-card">
      <div className="row between">
        <strong>{r.itemTitle}</strong>
        <span className="muted xsmall">{formatDate(r.createdAt)}</span>
      </div>
      <div className="row gap-sm wrap">
        <span className="tag tag-xs">{TYPE_LABEL[r.itemType]}</span>
        <span className="tag tag-xs">
          {r.position}
          {r.unitLabel}까지
        </span>
        <span className="tag tag-xs">{labelFor(r.focus)}</span>
        <span className="stars-sm" aria-label={`별점 ${r.rating}점`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} size={12} fill={n <= r.rating ? "var(--star)" : "none"} color={n <= r.rating ? "var(--star)" : "var(--line-strong)"} />
          ))}
        </span>
      </div>
      {r.reviewText && <p className="small clamp-3">{r.reviewText}</p>}
      <p className="muted xsmall">
        인물 {r.characters.length} · 관계 {r.relations.length} · 사건 {r.events.length}
      </p>
    </article>
  );
}
