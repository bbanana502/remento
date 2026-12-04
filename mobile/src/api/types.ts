// API.md 기준 타입 정의 (필드는 모두 lowerCamelCase)

export type ContentType = 'movie' | 'drama' | 'webtoon' | 'book';

export type ErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'ALREADY_EXISTS'
  | 'FAILED_PRECONDITION'
  | 'UNAVAILABLE'
  | 'INTERNAL'
  | 'UNKNOWN_ACTION'
  | 'TIMEOUT'
  | 'NETWORK';

export interface User {
  id: number;
  email: string;
  nickname: string;
  bio: string;
  avatarFrame: string;
  theme: string;
  badge: string;
  createdAt: string;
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
  world: 'series' | 'standalone';
  coverColor: string;
  format: 'text' | 'video';
}

export type EntryStatus = 'watching' | 'paused' | 'done';

export interface LibraryEntry {
  id: number;
  userId: number;
  item: CatalogItem;
  position: number;
  status: EntryStatus;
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

export type RelationKind = 'ally' | 'rival' | 'love' | 'family' | 'etc';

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

export type Focus = 'story' | 'visual';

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
  focus: Focus;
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
  key: 'TV' | 'DR' | 'CS' | 'NE';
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
  kind: 'frame' | 'theme' | 'badge';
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

export interface PointsAwardedEvent {
  amount: number;
  reason: string;
  balance: number;
}

// ---- 액션별 요청/응답 매핑 ----

export interface ReviewInput {
  entryId: number;
  position: number;
  characters: Character[];
  relations: Relation[];
  events: StoryEvent[];
  reviewText: string;
  rating: number;
  focus: Focus;
}

export interface ActionMap {
  'auth.signup': { req: { email: string; password: string; nickname: string }; res: { token: string; user: User } };
  'auth.login': { req: { email: string; password: string }; res: { token: string; user: User } };
  'auth.resume': { req: { token: string }; res: { user: User } };
  'auth.me': { req: Record<string, never>; res: { user: User } };
  'profile.update': { req: { nickname: string; bio: string }; res: { user: User } };
  'home.get': { req: Record<string, never>; res: Home };
  'catalog.search': { req: { query: string; type?: ContentType }; res: { items: CatalogItem[] } };
  'library.list': { req: Record<string, never>; res: { entries: LibraryEntry[] } };
  'library.add': { req: { catalogId: number }; res: { entry: LibraryEntry } };
  'library.progress': {
    req: { entryId: number; position: number; minutes: number };
    res: { entry: LibraryEntry; points: PointBalance };
  };
  'review.create': { req: ReviewInput; res: { review: Review; points: PointBalance } };
  'review.list': { req: { entryId?: number; limit?: number }; res: { reviews: Review[] } };
  'recap.get': {
    req: { entryId: number; position?: number; pastedText?: string };
    res: { recap: RecapReply; points: PointBalance };
  };
  'ai.summarize': {
    req: { text: string; title?: string };
    res: { summary: string; characters: Character[]; keywords: string[]; events: StoryEvent[]; provider: string };
  };
  'activity.get': { req: { days?: number }; res: ActivitySummary };
  'stats.get': { req: Record<string, never>; res: Stats };
  'cpti.get': { req: Record<string, never>; res: CptiResult };
  'recommend.list': {
    req: { type?: ContentType; limit?: number };
    res: { items: Recommendation[]; cptiCode: string; topGenres: string[] };
  };
  'points.get': { req: Record<string, never>; res: PointBalance };
  'shop.list': { req: Record<string, never>; res: { items: ShopItem[]; balance: number } };
  'shop.purchase': { req: { itemId: string }; res: { ok: boolean; message: string; balance: number; item: ShopItem } };
  'shop.equip': { req: { itemId: string }; res: { items: ShopItem[]; balance: number; user: User } };
}

export type Action = keyof ActionMap;
export type Req<A extends Action> = ActionMap[A]['req'];
export type Res<A extends Action> = ActionMap[A]['res'];

export interface PushEventMap {
  'points.awarded': PointsAwardedEvent;
}

// 와이어 형식
export interface WireRequest {
  id: string;
  action: string;
  payload: unknown;
  token?: string;
}

export type WireResponse =
  | { id: string; ok: true; data: unknown }
  | { id: string; ok: false; error: { code: string; message: string } };

export interface WirePush {
  event: string;
  data: unknown;
}

export const TYPE_LABEL: Record<ContentType, string> = {
  movie: '영화',
  drama: '드라마',
  webtoon: '웹툰',
  book: '도서',
};

export const RELATION_LABEL: Record<RelationKind, string> = {
  ally: '협력',
  rival: '대립',
  love: '애정',
  family: '가족',
  etc: '기타',
};
