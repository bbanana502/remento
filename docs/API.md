# Remento 클라이언트 API (WebSocket JSON)

클라이언트(React 웹 · React Native 앱)는 **Gateway Service** 하나와 WebSocket으로만 통신한다.
Gateway가 요청을 받아 내부 서비스(User · Content · CPTI · Recommendation · AI)로 gRPC 호출을 보낸다.

- 주소: `ws://localhost:8000/ws` (환경변수로 바꿀 수 있게 할 것)
- 헬스 체크: `GET http://localhost:8000/health`

## 메시지 형식

요청 (클라이언트 → 서버)

```json
{ "id": "c1", "action": "auth.login", "payload": { "email": "...", "password": "..." }, "token": "JWT(선택)" }
```

- `id`: 클라이언트가 정하는 요청 ID. 응답에 그대로 돌아온다.
- `token`: 로그인 후 받은 JWT. 매 요청에 넣거나, 한 번 `auth.resume`으로 연결에 묶어 둘 수 있다.

응답 (서버 → 클라이언트)

```json
{ "id": "c1", "ok": true, "data": { ... } }
{ "id": "c1", "ok": false, "error": { "code": "UNAUTHENTICATED", "message": "로그인이 필요해요." } }
```

서버 푸시 이벤트 (요청 없이 오는 메시지, `id` 없음)

```json
{ "event": "points.awarded", "data": { "amount": 20, "reason": "review", "balance": 340 } }
```

에러 코드: `BAD_REQUEST`, `UNAUTHENTICATED`, `NOT_FOUND`, `ALREADY_EXISTS`, `FAILED_PRECONDITION`, `UNAVAILABLE`, `INTERNAL`, `UNKNOWN_ACTION`

필드 이름은 모두 lowerCamelCase. 값이 비어 있어도 필드는 항상 들어온다(빈 문자열, 0, 빈 배열).

## 공통 타입

```ts
type ContentType = "movie" | "drama" | "webtoon" | "book";

interface User {
  id: number; email: string; nickname: string; bio: string;
  avatarFrame: string;  // 장착한 테두리 상점 아이템 id ("" 이면 없음)
  theme: string;        // 장착한 테마 아이템 id
  badge: string;        // 장착한 배지 아이템 id
  createdAt: string;    // ISO
}

interface CatalogItem {
  id: number; title: string; type: ContentType; genres: string[];
  creator: string; year: number;
  totalUnits: number;   // 전체 회차/페이지/분
  unitLabel: string;    // "화" | "페이지" | "분"
  synopsis: string;
  world: "series" | "standalone";
  coverColor: string;   // "#RRGGBB" 표지 대신 쓰는 색
  format: "text" | "video";
}

interface LibraryEntry {
  id: number; userId: number; item: CatalogItem;
  position: number;     // 마지막 감상 위치 (0 = 아직 시작 전)
  status: "watching" | "paused" | "done";
  startedAt: string; lastActivityAt: string;
  daysSinceLast: number;
  reviewCount: number;
}

interface Character { name: string; role: string; note: string; }
interface Relation { from: string; to: string; label: string; kind: "ally" | "rival" | "love" | "family" | "etc"; }
interface StoryEvent { position: number; title: string; detail: string; }

interface Review {
  id: number; entryId: number; userId: number; position: number;
  characters: Character[]; relations: Relation[]; events: StoryEvent[];
  reviewText: string; rating: number; focus: "story" | "visual";
  createdAt: string; itemTitle: string; itemType: ContentType; unitLabel: string;
}

interface DayCount { date: string; count: number; watch: number; review: number; recap: number; }
interface ActivitySummary { days: DayCount[]; currentStreak: number; longestStreak: number; total: number; thisWeek: number; }

interface CptiAxis {
  key: "TV" | "DR" | "CS" | "NE"; left: string; right: string;
  leftLabel: string; rightLabel: string; leftScore: number; rightScore: number; picked: string;
}
interface CptiResult { code: string; axes: CptiAxis[]; title: string; description: string; keywords: string[]; enoughData: boolean; }

interface PointTx { amount: number; reason: string; createdAt: string; }
interface PointBalance { balance: number; earnedTotal: number; history: PointTx[]; awarded: number; }

interface ShopItem {
  id: string; name: string; kind: "frame" | "theme" | "badge"; price: number;
  owned: boolean; equipped: boolean; preview: string; description: string;
}

interface Recommendation { item: CatalogItem; score: number; reason: string; }

interface RecapReply {
  title: string; itemType: ContentType; position: number; unitLabel: string;
  spoilerNotice: string;   // "11화부터의 내용은 포함되지 않았어요."
  summary: string;
  mustKnow: string[];      // 다음 회차 전에 알아야 할 것
  characters: Character[]; relations: Relation[];
  timeline: StoryEvent[];  // position 오름차순
  keywords: string[];
  provider: string;        // "mock" (LLM 키 연결 전)
  sourceCount: number;     // 요약에 쓴 감상록 수
  nextPosition: number;    // 이어서 볼 위치
}
```

## 액션 목록

| action | payload | data |
|---|---|---|
| `auth.signup` | `{ email, password, nickname }` | `{ token, user: User }` |
| `auth.login` | `{ email, password }` | `{ token, user: User }` |
| `auth.config` | `{}` | `{ googleClientId }` ("" 이면 Google 로그인 꺼짐) |
| `auth.google` | `{ idToken }` (Google Identity Services credential) | `{ token, user: User, isNew }` |
| `auth.resume` | `{ token }` | `{ user: User }` (이후 이 연결은 로그인 상태) |
| `auth.me` | `{}` | `{ user: User }` |
| `profile.update` | `{ nickname, bio }` | `{ user: User }` |
| `home.get` | `{}` | `Home` (아래) |
| `catalog.search` | `{ query, type? }` | `{ items: CatalogItem[] }` |
| `library.list` | `{}` | `{ entries: LibraryEntry[] }` (최근 활동 순) |
| `library.add` | `{ catalogId }` | `{ entry: LibraryEntry }` |
| `library.progress` | `{ entryId, position, minutes }` | `{ entry: LibraryEntry, points: PointBalance }` |
| `review.create` | `{ entryId, position, characters, relations, events, reviewText, rating, focus }` | `{ review: Review, points: PointBalance }` |
| `review.list` | `{ entryId?, limit? }` | `{ reviews: Review[] }` (최신 순) |
| `recap.get` | `{ entryId, position?, pastedText? }` | `{ recap: RecapReply, points: PointBalance }` |
| `ai.summarize` | `{ text, title? }` | `{ summary, characters, keywords, events, provider }` |
| `activity.get` | `{ days? }` (기본 182) | `ActivitySummary` |
| `stats.get` | `{}` | `Stats` (아래) |
| `cpti.get` | `{}` | `CptiResult` |
| `recommend.list` | `{ type?, limit? }` | `{ items: Recommendation[], cptiCode, topGenres: string[] }` |
| `points.get` | `{}` | `PointBalance` |
| `shop.list` | `{}` | `{ items: ShopItem[], balance }` |
| `shop.purchase` | `{ itemId }` | `{ ok, message, balance, item: ShopItem }` |
| `shop.equip` | `{ itemId }` | `{ items: ShopItem[], balance, user: User }` |

`auth.*` 를 뺀 모든 액션은 로그인이 필요하다.

```ts
interface Home {
  user: User;
  activity: ActivitySummary;      // 최근 84일 (12주) — 잔디
  continueWatching: LibraryEntry[]; // status=watching, 최근 활동 순 (최대 5)
  recentReviews: Review[];        // 최대 5
  cpti: CptiResult;
  points: PointBalance;
}

interface Stats {
  typeCounts: { key: string; count: number }[];    // movie/drama/webtoon/book
  genreCounts: { key: string; count: number }[];
  formatCounts: { key: string; count: number }[];  // text/video
  worldCounts: { key: string; count: number }[];
  focusCounts: { key: string; count: number }[];   // story/visual
  hourHistogram: number[];   // 길이 24
  totalMinutes: number; reviewCount: number; libraryCount: number; doneCount: number;
  seenCatalogIds: number[];
}
```

## 포인트 규칙 (서버가 자동 적립, `points.awarded` 이벤트로도 알려줌)

- 감상 진행 기록(`library.progress`): +5 (하루 최대 5회)
- 감상록 작성(`review.create`): +20 (하루 최대 5회)
- AI 복기(`recap.get`): +10 (하루 최대 3회)

## 데모 계정

서버 첫 실행 시 자동 생성: `demo@remento.app` / `remento1234` (닉네임 "민지")
- 서재에 작품 몇 개, 원작 예시 드라마 "달빛 여관"(가상 작품, 16화 중 10화까지 감상)과 감상록 여러 개, 최근 12주 활동 기록이 들어 있다.
- "달빛 여관"으로 AI 복기를 열면 인물 관계도와 사건 타임라인이 채워져 보인다.
