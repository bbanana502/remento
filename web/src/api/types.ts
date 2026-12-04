// docs/API.md 의 타입을 그대로 옮긴 것. 필드 이름은 lowerCamelCase.

export type ContentType = "movie" | "drama" | "webtoon" | "book";

export interface User {
  id: number;
  email: string;
  nickname: string;
  bio: string;
  avatarFrame: string; // 장착한 테두리 상점 아이템 id ("" 이면 없음)
  theme: string; // 장착한 테마 아이템 id
  badge: string; // 장착한 배지 아이템 id
  createdAt: string; // ISO
}

export interface CatalogItem {
  id: number;
  title: string;
  type: ContentType;
  genres: string[];
  creator: string;
  year: number;
  totalUnits: number;
  unitLabel: string;
  synopsis: string;
  world: "series" | "standalone";
  coverColor: string;
  format: "text" | "video";
}

export interface LibraryEntry {
  id: number;
  userId: number;
  item: CatalogItem;
  position: number;
  status: "watching" | "paused" | "done";
  startedAt: string;
  lastActivityAt: string;
  daysSinceLast: number;
  reviewCount: number;
}

export interface Character {
  name: string;
  role: string;
  note: string;
}
export type RelationKind = "ally" | "rival" | "love" | "family" | "etc";
export interface Relation {
  from: string;
  to: string;
  label: string;
  kind: RelationKind;
}
export interface StoryEvent {
  position: number;
  title: string;
  detail: string;
}

export interface Review {
  id: number;
  entryId: number;
  userId: number;
  position: number;
  characters: Character[];
  relations: Relation[];
  events: StoryEvent[];
  reviewText: string;
  rating: number;
  focus: "story" | "visual";
  createdAt: string;
  itemTitle: string;
  itemType: ContentType;
  unitLabel: string;
}

export interface DayCount {
  date: string;
  count: number;
  watch: number;
  review: number;
  recap: number;
}
export interface ActivitySummary {
  days: DayCount[];
  currentStreak: number;
  longestStreak: number;
  total: number;
  thisWeek: number;
}

export interface CptiAxis {
  key: "TV" | "DR" | "CS" | "NE";
  left: string;
  right: string;
  leftLabel: string;
  rightLabel: string;
  leftScore: number;
  rightScore: number;
  picked: string;
}
export interface CptiResult {
  code: string;
  axes: CptiAxis[];
  title: string;
  description: string;
  keywords: string[];
  enoughData: boolean;
}

export interface PointTx {
  amount: number;
  reason: string;
  createdAt: string;
}
export interface PointBalance {
  balance: number;
  earnedTotal: number;
  history: PointTx[];
  awarded: number;
}

export interface ShopItem {
  id: string;
  name: string;
  kind: "frame" | "theme" | "badge";
  price: number;
  owned: boolean;
  equipped: boolean;
  preview: string;
  description: string;
}

export interface Recommendation {
  item: CatalogItem;
  score: number;
  reason: string;
}

export interface RecapReply {
  title: string;
  itemType: ContentType;
  position: number;
  unitLabel: string;
  spoilerNotice: string;
  summary: string;
  mustKnow: string[];
  characters: Character[];
  relations: Relation[];
  timeline: StoryEvent[];
  keywords: string[];
  provider: string;
  sourceCount: number;
  nextPosition: number;
}

export interface Home {
  user: User;
  activity: ActivitySummary;
  continueWatching: LibraryEntry[];
  recentReviews: Review[];
  cpti: CptiResult;
  points: PointBalance;
}

export interface KeyCount {
  key: string;
  count: number;
}
export interface Stats {
  typeCounts: KeyCount[];
  genreCounts: KeyCount[];
  formatCounts: KeyCount[];
  worldCounts: KeyCount[];
  focusCounts: KeyCount[];
  hourHistogram: number[];
  totalMinutes: number;
  reviewCount: number;
  libraryCount: number;
  doneCount: number;
  seenCatalogIds: number[];
}

export type ErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHENTICATED"
  | "NOT_FOUND"
  | "ALREADY_EXISTS"
  | "FAILED_PRECONDITION"
  | "UNAVAILABLE"
  | "INTERNAL"
  | "UNKNOWN_ACTION"
  // 클라이언트 측에서만 쓰는 코드
  | "TIMEOUT"
  | "DISCONNECTED";

export interface ApiErrorBody {
  code: ErrorCode | string;
  message: string;
}

export interface RequestMessage {
  id: string;
  action: string;
  payload: unknown;
  token?: string;
}
export type ResponseMessage =
  | { id: string; ok: true; data: unknown }
  | { id: string; ok: false; error: ApiErrorBody };
export interface PushMessage {
  event: string;
  data: unknown;
}

export interface PointsAwardedEvent {
  amount: number;
  reason: string;
  balance: number;
}

export interface ReviewInput {
  entryId: number;
  position: number;
  characters: Character[];
  relations: Relation[];
  events: StoryEvent[];
  reviewText: string;
  rating: number;
  focus: "story" | "visual";
}

/** action → payload / data 매핑 */
export interface ActionMap {
  "auth.signup": { req: { email: string; password: string; nickname: string }; res: { token: string; user: User } };
  "auth.login": { req: { email: string; password: string }; res: { token: string; user: User } };
  "auth.config": { req: Record<string, never>; res: { googleClientId: string } };
  "auth.google": { req: { idToken: string }; res: { token: string; user: User; isNew: boolean } };
  "auth.resume": { req: { token: string }; res: { user: User } };
  "auth.me": { req: Record<string, never>; res: { user: User } };
  "profile.update": { req: { nickname: string; bio: string }; res: { user: User } };
  "home.get": { req: Record<string, never>; res: Home };
  "catalog.search": { req: { query: string; type?: ContentType }; res: { items: CatalogItem[] } };
  "library.list": { req: Record<string, never>; res: { entries: LibraryEntry[] } };
  "library.add": { req: { catalogId: number }; res: { entry: LibraryEntry } };
  "library.progress": {
    req: { entryId: number; position: number; minutes: number };
    res: { entry: LibraryEntry; points: PointBalance };
  };
  "review.create": { req: ReviewInput; res: { review: Review; points: PointBalance } };
  "review.list": { req: { entryId?: number; limit?: number }; res: { reviews: Review[] } };
  "recap.get": {
    req: { entryId: number; position?: number; pastedText?: string };
    res: { recap: RecapReply; points: PointBalance };
  };
  "ai.summarize": {
    req: { text: string; title?: string };
    res: { summary: string; characters: Character[]; keywords: string[]; events: StoryEvent[]; provider: string };
  };
  "activity.get": { req: { days?: number }; res: ActivitySummary };
  "stats.get": { req: Record<string, never>; res: Stats };
  "cpti.get": { req: Record<string, never>; res: CptiResult };
  "recommend.list": {
    req: { type?: ContentType; limit?: number };
    res: { items: Recommendation[]; cptiCode: string; topGenres: string[] };
  };
  "points.get": { req: Record<string, never>; res: PointBalance };
  "shop.list": { req: Record<string, never>; res: { items: ShopItem[]; balance: number } };
  "shop.purchase": { req: { itemId: string }; res: { ok: boolean; message: string; balance: number; item: ShopItem } };
  "shop.equip": { req: { itemId: string }; res: { items: ShopItem[]; balance: number; user: User } };
}

export type Action = keyof ActionMap;
export type Req<A extends Action> = ActionMap[A]["req"];
export type Res<A extends Action> = ActionMap[A]["res"];
