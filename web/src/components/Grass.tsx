import type { DayCount } from "../api/types";

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

function parseDate(s: string): Date {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
function key(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function level(count: number): number {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 2) return 2;
  if (count <= 4) return 3;
  return 4;
}

interface Props {
  days: DayCount[];
  weeks: number;
  showMonths?: boolean;
  showWeekdays?: boolean;
  compact?: boolean;
}

/** GitHub 스타일 잔디. 행 = 요일(월~일), 열 = 주 */
export function Grass({ days, weeks, showMonths, showWeekdays = true, compact }: Props) {
  const map = new Map<string, DayCount>();
  days.forEach((d) => map.set(d.date.slice(0, 10), d));

  const end = days.length ? parseDate(days[days.length - 1].date) : new Date();
  end.setHours(0, 0, 0, 0);
  const endDow = (end.getDay() + 6) % 7; // 월=0
  const start = new Date(end);
  start.setDate(end.getDate() - endDow - (weeks - 1) * 7);

  const cols: { date: Date; data?: DayCount; future: boolean }[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let r = 0; r < 7; r++) {
      const d = new Date(start);
      d.setDate(start.getDate() + w * 7 + r);
      col.push({ date: d, data: map.get(key(d)), future: d > end });
    }
    cols.push(col);
  }

  const monthLabels = cols.map((col, i) => {
    const first = col[0].date;
    const prev = i > 0 ? cols[i - 1][0].date : null;
    if (!prev || prev.getMonth() !== first.getMonth()) return `${first.getMonth() + 1}월`;
    return "";
  });

  return (
    <div className={`grass ${compact ? "compact" : ""}`}>
      {showMonths && (
        <div className="grass-months" style={{ gridTemplateColumns: `${showWeekdays ? "18px " : ""}repeat(${weeks}, var(--cell))` }}>
          {showWeekdays && <span />}
          {monthLabels.map((m, i) => (
            <span key={i}>{m}</span>
          ))}
        </div>
      )}
      <div className="grass-grid" style={{ gridTemplateColumns: `${showWeekdays ? "18px " : ""}repeat(${weeks}, var(--cell))` }}>
        {showWeekdays && (
          <div className="grass-weekdays">
            {WEEKDAYS.map((w, i) => (
              <span key={w}>{i % 2 === 0 ? w : ""}</span>
            ))}
          </div>
        )}
        {cols.map((col, ci) => (
          <div className="grass-col" key={ci}>
            {col.map((cell, ri) => {
              const c = cell.data?.count ?? 0;
              const title = cell.future
                ? ""
                : `${key(cell.date)} · 활동 ${c}회` +
                  (cell.data ? ` (감상 ${cell.data.watch} · 감상록 ${cell.data.review} · 복기 ${cell.data.recap})` : "");
              return <span key={ri} className={`cell l${cell.future ? "x" : level(c)}`} title={title} />;
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export function GrassLegend() {
  return (
    <div className="grass-legend">
      <span>적음</span>
      {[0, 1, 2, 3, 4].map((l) => (
        <span key={l} className={`cell l${l}`} />
      ))}
      <span>많음</span>
    </div>
  );
}
