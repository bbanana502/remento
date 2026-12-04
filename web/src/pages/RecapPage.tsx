import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Bot, ChevronDown, ClipboardPaste, Lightbulb, Play, Sparkles, Hash } from "lucide-react";
import { api, ApiError } from "../api/ws";
import { useApi } from "../api/hooks";
import type { RecapReply } from "../api/types";
import { RelationGraph } from "../components/RelationGraph";
import { ProgressDialog } from "../components/ProgressDialog";
import { ErrorState, PageHeader, PageSkeleton, SectionHeader, Spinner } from "../components/ui";
import { colorFromString, initial } from "../lib/format";

type Tab = "summary" | "graph" | "timeline" | "keywords";
const TABS: { key: Tab; label: string }[] = [
  { key: "summary", label: "요약" },
  { key: "graph", label: "인물 관계도" },
  { key: "timeline", label: "사건 타임라인" },
  { key: "keywords", label: "핵심 키워드" },
];

export default function RecapPage() {
  const { entryId } = useParams();
  const id = Number(entryId);
  const [recap, setRecap] = useState<RecapReply>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError>();
  const [tab, setTab] = useState<Tab>("summary");
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasted, setPasted] = useState("");
  const [pasting, setPasting] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const lib = useApi("library.list", {});
  const entry = lib.data?.entries.find((e) => e.id === id);
  const started = useRef<number | null>(null);

  const load = useCallback(
    async (pastedText?: string) => {
      if (pastedText) setPasting(true);
      else setLoading(true);
      setError(undefined);
      try {
        const d = await api.request("recap.get", pastedText ? { entryId: id, pastedText } : { entryId: id });
        setRecap(d.recap);
      } catch (e) {
        setError(e as ApiError);
      } finally {
        setLoading(false);
        setPasting(false);
      }
    },
    [id],
  );

  useEffect(() => {
    // StrictMode 의 이중 실행으로 포인트가 두 번 쌓이지 않도록 한 번만 호출
    if (started.current === id) return;
    started.current = id;
    load();
  }, [id, load]);

  const title = recap ? `AI 복기 – ${recap.title} (${recap.position}${recap.unitLabel}까지)` : "AI 복기";

  return (
    <div className="page recap">
      <PageHeader title={title} back />

      {loading && !recap ? (
        <>
          <div className="recap-loading muted small">
            <Spinner size={16} /> 마지막 감상 지점까지의 내용을 정리하고 있어요…
          </div>
          <PageSkeleton />
        </>
      ) : error && !recap ? (
        <ErrorState error={error} onRetry={() => load()} />
      ) : recap ? (
        <div className="recap-body">
          <div className="spoiler-banner">
            <Sparkles size={20} />
            <div>
              <strong>
                스포일러 걱정 없이 {recap.position}
                {recap.unitLabel}까지의 내용을 요약했어요!
              </strong>
              <p className="small muted">{recap.spoilerNotice}</p>
            </div>
          </div>

          <div className="tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t.key} role="tab" aria-selected={tab === t.key} className={tab === t.key ? "active" : ""} onClick={() => setTab(t.key)}>
                {t.label}
              </button>
            ))}
          </div>

          {tab === "summary" && (
            <div className="stack">
              <section className="card soft">
                <h3 className="card-title">
                  {recap.position}
                  {recap.unitLabel}까지의 주요 내용 요약
                </h3>
                <p className="summary-text">{recap.summary || "요약할 내용이 아직 없어요."}</p>
              </section>
              {recap.mustKnow.length > 0 && (
                <section className="card">
                  <h3 className="card-title">
                    <Lightbulb size={16} color="#F08C00" /> 다음 {recap.unitLabel} 전에 꼭 알아야 할 것
                  </h3>
                  <ol className="must-list">
                    {recap.mustKnow.map((m, i) => (
                      <li key={i}>
                        <span className="must-num">{i + 1}</span>
                        {m}
                      </li>
                    ))}
                  </ol>
                </section>
              )}
              <section className="card">
                <SectionHeader title="인물 관계도" right={<button className="link-more" onClick={() => setTab("graph")}>전체 보기</button>} />
                <RelationGraph characters={recap.characters} relations={recap.relations} />
              </section>
              <section className="card">
                <SectionHeader title="사건 타임라인" right={<button className="link-more" onClick={() => setTab("timeline")}>전체 보기</button>} />
                <Stepper recap={recap} />
              </section>
            </div>
          )}

          {tab === "graph" && (
            <div className="stack">
              <section className="card">
                <RelationGraph characters={recap.characters} relations={recap.relations} />
              </section>
              {recap.characters.length > 0 && (
                <section className="card list-card">
                  {recap.characters.map((c) => (
                    <div key={c.name} className="list-row">
                      <div className="char-dot" style={{ background: colorFromString(c.name) }}>
                        {initial(c.name)}
                      </div>
                      <div className="grow">
                        <strong>{c.name}</strong> <span className="muted small">{c.role}</span>
                        {c.note && <p className="small muted">{c.note}</p>}
                      </div>
                    </div>
                  ))}
                </section>
              )}
            </div>
          )}

          {tab === "timeline" && (
            <div className="stack">
              <section className="card">
                <Stepper recap={recap} />
              </section>
              <section className="card">
                <ol className="vtimeline">
                  {recap.timeline.map((ev, i) => (
                    <li key={i}>
                      <span className="vt-dot">{i + 1}</span>
                      <div>
                        <span className="tag tag-xs">
                          {ev.position}
                          {recap.unitLabel}
                        </span>
                        <strong className="vt-title">{ev.title}</strong>
                        {ev.detail && <p className="small muted">{ev.detail}</p>}
                      </div>
                    </li>
                  ))}
                  {recap.timeline.length === 0 && <p className="muted small">기록된 사건이 없어요.</p>}
                </ol>
              </section>
            </div>
          )}

          {tab === "keywords" && (
            <section className="card">
              <div className="keyword-cloud">
                {recap.keywords.map((k, i) => (
                  <span key={k} className={`kw kw-${i % 4}`}>
                    <Hash size={14} />
                    {k.replace(/^#+/, "")}
                  </span>
                ))}
                {recap.keywords.length === 0 && <p className="muted small">키워드가 아직 없어요.</p>}
              </div>
            </section>
          )}

          {/* 페이지 내용 붙여 넣기 */}
          <section className="card">
            <button className="collapse-head" onClick={() => setPasteOpen((v) => !v)} aria-expanded={pasteOpen}>
              <ClipboardPaste size={16} /> 페이지 내용 붙여 넣기
              <ChevronDown size={16} className={`chev ${pasteOpen ? "open" : ""}`} />
            </button>
            {pasteOpen && (
              <div className="stack" style={{ marginTop: 12 }}>
                <p className="small muted">마지막으로 읽은 페이지나 회차 줄거리를 붙여 넣으면, 그 내용까지 반영해서 다시 복기해요.</p>
                <textarea rows={6} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="여기에 텍스트를 붙여 넣으세요" />
                {error && recap && <p className="form-error">{error.message}</p>}
                <button className="btn btn-primary" disabled={!pasted.trim() || pasting} onClick={() => load(pasted.trim())}>
                  {pasting ? <Spinner size={16} /> : <Sparkles size={16} />} 이 내용으로 다시 복기하기
                </button>
              </div>
            )}
          </section>

          <p className="provider-note">
            <Bot size={12} /> {recap.provider === "mock" ? "목업 AI" : recap.provider} · 감상록 {recap.sourceCount}개 기반
          </p>

          <div className="bottom-cta">
            <p>
              복기한 내용을 바탕으로 {recap.nextPosition}
              {recap.unitLabel}로 이어서 감상해보세요
            </p>
            <button className="btn btn-primary" disabled={!entry} onClick={() => setShowProgress(true)}>
              {recap.nextPosition}
              {recap.unitLabel}로 이동하기 <Play size={14} />
            </button>
          </div>
        </div>
      ) : null}

      {showProgress && entry && recap && (
        <ProgressDialog
          entry={entry}
          initialPosition={recap.nextPosition}
          onClose={() => setShowProgress(false)}
          onSaved={() => lib.reload()}
        />
      )}
    </div>
  );
}

function Stepper({ recap }: { recap: RecapReply }) {
  if (recap.timeline.length === 0) return <p className="muted small center">기록된 사건이 없어요.</p>;
  return (
    <div className="stepper" role="list">
      {recap.timeline.map((ev, i) => (
        <div key={i} className="step" role="listitem">
          <div className="step-line" />
          <span className="step-dot">{i + 1}</span>
          <span className="step-pos">
            {ev.position}
            {recap.unitLabel}
          </span>
          <span className="step-title">{ev.title}</span>
        </div>
      ))}
    </div>
  );
}
