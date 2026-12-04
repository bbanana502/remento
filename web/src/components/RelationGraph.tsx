import type { Character, Relation, RelationKind } from "../api/types";
import { initial, KIND_LABEL, KIND_STYLE } from "../lib/format";

const W = 400;
const H = 360;
const R = 30;

interface Node {
  name: string;
  role: string;
  x: number;
  y: number;
}

/** 인물 관계도: 가장 연결이 많은 인물을 가운데, 나머지를 원형으로 배치 */
export function RelationGraph({ characters, relations }: { characters: Character[]; relations: Relation[] }) {
  const names: string[] = [];
  const roles = new Map<string, string>();
  characters.forEach((c) => {
    if (c.name && !names.includes(c.name)) names.push(c.name);
    roles.set(c.name, c.role);
  });
  relations.forEach((r) => {
    [r.from, r.to].forEach((n) => {
      if (n && !names.includes(n)) names.push(n);
    });
  });

  if (names.length === 0) {
    return <p className="muted small center">아직 기록된 인물이 없어요.</p>;
  }

  const degree = new Map<string, number>();
  relations.forEach((r) => {
    degree.set(r.from, (degree.get(r.from) ?? 0) + 1);
    degree.set(r.to, (degree.get(r.to) ?? 0) + 1);
  });
  const sorted = [...names].sort((a, b) => (degree.get(b) ?? 0) - (degree.get(a) ?? 0));
  const center = sorted[0];
  const others = names.filter((n) => n !== center);

  const cx = W / 2;
  const cy = H / 2 - 6;
  const rad = others.length <= 3 ? 115 : 130;
  const nodes = new Map<string, Node>();
  if (others.length === 0) {
    nodes.set(center, { name: center, role: roles.get(center) ?? "", x: cx, y: cy });
  } else {
    nodes.set(center, { name: center, role: roles.get(center) ?? "", x: cx, y: cy });
    others.forEach((n, i) => {
      const a = -Math.PI / 2 + (i / others.length) * Math.PI * 2 + (others.length % 2 === 0 ? Math.PI / others.length : 0);
      nodes.set(n, {
        name: n,
        role: roles.get(n) ?? "",
        x: cx + Math.cos(a) * rad * 1.15,
        y: cy + Math.sin(a) * rad * 0.92,
      });
    });
  }

  // 같은 쌍의 여러 관계는 곡선으로 벌린다
  const pairCount = new Map<string, number>();
  const edges = relations
    .filter((r) => nodes.has(r.from) && nodes.has(r.to) && r.from !== r.to)
    .map((r) => {
      const k = [r.from, r.to].sort().join("|");
      const idx = pairCount.get(k) ?? 0;
      pairCount.set(k, idx + 1);
      return { r, idx };
    });

  const usedKinds = Array.from(new Set(edges.map((e) => e.r.kind))) as RelationKind[];

  return (
    <div className="graph-wrap">
      <svg viewBox={`0 -34 ${W} ${H + 34}`} className="graph" role="img" aria-label="인물 관계도">
        {edges.map(({ r, idx }, i) => {
          const a = nodes.get(r.from)!;
          const b = nodes.get(r.to)!;
          const st = KIND_STYLE[r.kind] ?? KIND_STYLE.etc;
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const off = idx === 0 ? 0 : (idx % 2 ? 1 : -1) * Math.ceil(idx / 2) * 46;
          const qx = mx + (-dy / len) * off;
          const qy = my + (dx / len) * off;
          // 라벨 위치: 가운데 인물과 이어진 선은 바깥쪽으로 조금 밀어 이름과 겹치지 않게
          const t = r.from === center ? 0.6 : r.to === center ? 0.4 : 0.5;
          const lx = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * qx + t * t * b.x;
          const ly = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * qy + t * t * b.y;
          const label = r.label || KIND_LABEL[r.kind] || "";
          const tw = Math.max(28, label.length * 11 + 10);
          return (
            <g key={i}>
              <path
                d={`M${a.x},${a.y} Q${qx},${qy} ${b.x},${b.y}`}
                fill="none"
                stroke={st.color}
                strokeWidth={1.4}
                strokeDasharray={st.dash}
              />
              {label && (
                <g transform={`translate(${lx},${ly})`}>
                  <rect x={-tw / 2} y={-10} width={tw} height={20} rx={6} className="graph-label-bg" />
                  <text textAnchor="middle" dy="4" className="graph-label">
                    {label}
                  </text>
                </g>
              )}
            </g>
          );
        })}
        {Array.from(nodes.values()).map((n) => {
          const isCenter = n.name === center && others.length > 0;
          const r = isCenter ? R + 6 : R;
          // 위쪽 인물은 이름을 원 위에 적어 아래로 뻗는 선과 겹치지 않게
          const above = !isCenter && n.y < cy - 20;
          const nameY = above ? -(r + 24) : r + 16;
          const roleY = above ? -(r + 9) : r + 30;
          return (
            <g key={n.name} transform={`translate(${n.x},${n.y})`}>
              <circle r={r} className={isCenter ? "graph-node center" : "graph-node"} />
              {isCenter && Array.from(n.name).length <= 4 ? (
                // 가운데 인물은 이름을 원 안에 적어 주변 관계 라벨과 겹치지 않게
                <text textAnchor="middle" dy="5" className="graph-name graph-center-name">
                  {n.name}
                </text>
              ) : (
                <>
                  <text textAnchor="middle" dy="6" className="graph-initial" fontSize={isCenter ? 20 : 17}>
                    {initial(n.name)}
                  </text>
                  <text textAnchor="middle" y={nameY} className="graph-name">
                    {n.name}
                  </text>
                </>
              )}
              {n.role && !isCenter && (
                <text textAnchor="middle" y={roleY} className="graph-role">
                  {n.role.length > 10 ? n.role.slice(0, 10) + "…" : n.role}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {usedKinds.length > 0 && (
        <div className="graph-legend">
          {usedKinds.map((k) => {
            const st = KIND_STYLE[k] ?? KIND_STYLE.etc;
            return (
              <span key={k}>
                <svg width="24" height="8" aria-hidden="true">
                  <line x1="0" y1="4" x2="24" y2="4" stroke={st.color} strokeWidth="1.6" strokeDasharray={st.dash} />
                </svg>
                {KIND_LABEL[k] ?? k}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
