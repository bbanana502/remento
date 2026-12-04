import type { ContentType, LibraryEntry, RelationKind } from "../api/types";

export const TYPE_LABEL: Record<ContentType, string> = {
  movie: "영화",
  drama: "드라마",
  webtoon: "웹툰",
  book: "도서",
};

export const STATUS_LABEL: Record<LibraryEntry["status"], string> = {
  watching: "감상 중",
  paused: "잠시 멈춤",
  done: "완료",
};

export const KIND_LABEL: Record<RelationKind, string> = {
  ally: "협력",
  rival: "대립",
  love: "애정",
  family: "가족",
  etc: "기타",
};

/** 관계 종류: 채도를 낮춘 톤 + 선 패턴으로만 구분 */
export const KIND_STYLE: Record<RelationKind, { color: string; dash?: string }> = {
  ally: { color: "#6b74a3" },
  rival: { color: "#a86b6b", dash: "6 4" },
  love: { color: "#9a7491" },
  family: { color: "#6c8c7a", dash: "10 3" },
  etc: { color: "#9b9ba5", dash: "2 4" },
};

export const REASON_LABEL: Record<string, string> = {
  review: "감상록 작성",
  progress: "감상 기록",
  watch: "감상 기록",
  recap: "AI 복기",
  purchase: "상점 구매",
  shop: "상점 구매",
  signup: "가입 축하",
  bonus: "보너스",
};

export function reasonLabel(reason: string): string {
  return REASON_LABEL[reason] ?? reason;
}

export function labelFor(key: string): string {
  const map: Record<string, string> = {
    ...TYPE_LABEL,
    text: "텍스트",
    video: "영상",
    series: "시리즈",
    standalone: "단편",
    story: "스토리 중심",
    visual: "연출·작화 중심",
  };
  return map[key] ?? key;
}

export function formatDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h === 0) return `${m}분`;
  return m ? `${h}시간 ${m}분` : `${h}시간`;
}

export function percent(pos: number, total: number): number {
  if (!total) return 0;
  return Math.max(0, Math.min(100, Math.round((pos / total) * 100)));
}

/** 이름으로 안정적인 색을 고른다 (인물 노드용) */
export function colorFromString(s: string): string {
  const palette = ["#5B3FD6", "#2F9E62", "#E8590C", "#1C7ED6", "#D6409F", "#0CA678", "#7048E8", "#F08C00"];
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}

export function initial(s: string): string {
  const t = s.trim();
  return t ? Array.from(t)[0] : "?";
}

/** #RRGGBB 를 amount(-1~1) 만큼 어둡게/밝게 */
export function shade(hex: string, amount: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = amount < 0 ? c * (1 + amount) : c + (255 - c) * amount;
    return Math.round(Math.max(0, Math.min(255, v)));
  });
  return "#" + ch.map((c) => c.toString(16).padStart(2, "0")).join("");
}

/** 서버 키워드에 # 이 붙어 오든 아니든 "#키워드" 로 통일 */
export function hashTag(k: string): string {
  return "#" + k.replace(/^#+/, "").trim();
}

/** 색의 채도를 amount(0~1) 만큼 회색 쪽으로 낮춘다 */
export function mute(hex: string, amount = 0.35): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const gray = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11;
  return "#" + rgb.map((c) => Math.round(c + (gray - c) * amount).toString(16).padStart(2, "0")).join("");
}

export function isHex(s: string): boolean {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s.trim());
}
