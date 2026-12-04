import { Link } from "react-router-dom";
import { Info, PenLine, Compass } from "lucide-react";
import { useApi } from "../api/hooks";
import { CptiHex } from "../components/CptiHex";
import { ErrorState, PageHeader, PageSkeleton } from "../components/ui";
import { hashTag } from "../lib/format";


export default function CptiPage() {
  const { data, loading, error, reload } = useApi("cpti.get", {});

  return (
    <div className="page">
      <PageHeader title="CPTI 유형 분석" back />
      {loading && !data ? (
        <PageSkeleton />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data ? (
        <div className="stack">
          {!data.enoughData && (
            <div className="hint-banner">
              <Info size={18} />
              <div>
                <strong>아직 기록이 조금 부족해요</strong>
                <p className="small">감상록과 감상 기록을 더 남길수록 유형이 정확해져요. 지금 결과는 참고용이에요.</p>
                <Link to="/review/new" className="btn btn-soft btn-sm">
                  <PenLine size={14} /> 감상록 쓰러 가기
                </Link>
              </div>
            </div>
          )}
          <section className="card cpti-hero">
            <CptiHex code={data.code} size={150} />
            <div>
              <p className="muted small">나의 콘텐츠 성향 유형</p>
              <h2 className="cpti-code">{data.code || "-"}</h2>
              <h3>{data.title}</h3>
              <p className="small">{data.description}</p>
              <div className="chips-wrap">
                {data.keywords.map((k) => (
                  <span key={k} className="tag">
                    {hashTag(k)}
                  </span>
                ))}
              </div>
            </div>
          </section>

          <section className="card stack">
            <h3 className="card-title">4가지 축 분석</h3>
            {data.axes.map((a) => {
              const sum = a.leftScore + a.rightScore;
              const lp = sum > 0 ? Math.round((a.leftScore / sum) * 100) : 50;
              const leftPicked = a.picked === a.left;
              return (
                <div key={a.key} className="axis">
                  <div className="axis-name muted xsmall">{a.left} / {a.right} 축</div>
                  <div className="axis-labels">
                    <span className={leftPicked ? "picked" : ""}>
                      <b>{a.left}</b> {a.leftLabel} <em>{a.leftScore}</em>
                    </span>
                    <span className={!leftPicked ? "picked" : ""}>
                      <em>{a.rightScore}</em> {a.rightLabel} <b>{a.right}</b>
                    </span>
                  </div>
                  <div className="axis-bar">
                    <span className={`axis-left ${leftPicked ? "on" : ""}`} style={{ width: `${lp}%` }} />
                    <span className={`axis-right ${!leftPicked ? "on" : ""}`} style={{ width: `${100 - lp}%` }} />
                  </div>
                </div>
              );
            })}
          </section>

          <Link to="/recommend" className="btn btn-primary btn-block">
            <Compass size={16} /> {data.code} 유형 맞춤 추천 보기
          </Link>
        </div>
      ) : null}
    </div>
  );
}
