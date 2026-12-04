# Remento 모바일 앱 (React Native · Expo SDK 52)

영화 · 드라마 · 웹툰 · 도서 감상 기록과 AI 복기를 제공하는 Remento의 모바일 클라이언트입니다.
서버(Gateway)와는 WebSocket JSON 프로토콜(`../docs/API.md`)로만 통신합니다.

## 실행 방법

```bash
cd mobile
npm install
npx expo start
```

- 터미널에 뜨는 QR 코드를 휴대폰으로 찍으면 Expo Go에서 열립니다.
  - Expo Go 앱은 최신 SDK만 지원하므로, 스토어 버전이 SDK 52를 지원하지 않으면
    [expo.dev/go](https://expo.dev/go)에서 SDK 52용 Expo Go를 받거나 `npx expo run:android` / `npx expo run:ios`로 개발 빌드를 사용하세요.
- `a` 키: Android 에뮬레이터, `i` 키: iOS 시뮬레이터(macOS)
- 타입 검사: `npx tsc --noEmit`

먼저 백엔드(Gateway, 기본 `ws://localhost:8000/ws`)가 실행 중이어야 합니다.
로그인 화면의 **데모 계정으로 시작** 버튼은 `demo@remento.app` / `remento1234` 로 로그인합니다.

## 서버 주소(Gateway URL) 바꾸기

`app.json` 의 `expo.extra.gatewayWs` 값을 수정한 뒤 `npx expo start` 를 다시 실행하세요.

```json
"extra": { "gatewayWs": "ws://192.168.0.12:8000/ws" }
```

| 실행 환경 | 주소 예시 |
|---|---|
| iOS 시뮬레이터 (같은 PC) | `ws://localhost:8000/ws` (기본값) |
| Android 에뮬레이터 | `ws://10.0.2.2:8000/ws` (에뮬레이터에서 PC를 가리키는 주소) |
| 실제 휴대폰 (Expo Go) | `ws://<PC의 LAN IP>:8000/ws` — 휴대폰에서 `localhost`는 휴대폰 자신이라 연결되지 않아요 |

- PC의 LAN IP 확인: macOS `ipconfig getifaddr en0`, Windows `ipconfig` (IPv4 주소)
- 휴대폰과 PC가 **같은 Wi-Fi**에 있어야 하고, PC 방화벽에서 8000번 포트를 허용해야 합니다.
- 현재 연결 중인 주소는 로그인 화면 아래와 마이 탭 맨 아래에 표시됩니다.

## 구조

```
mobile/
├─ App.tsx                     # Provider + 내비게이션
├─ app.json                    # Expo 설정, extra.gatewayWs
└─ src/
   ├─ api/
   │  ├─ types.ts              # API.md 타입 + 액션별 요청/응답 매핑
   │  ├─ ws.ts                 # WebSocket 클라이언트
   │  ├─ useApi.ts             # 화면용 로딩/에러/재시도 훅
   │  └─ useRefreshOnFocus.ts
   ├─ context/                 # AuthContext(로그인 상태), ToastContext(포인트 적립 알림)
   ├─ navigation/              # 인증 스택 / 하단 탭 / 상세 스택
   ├─ components/              # 카드·버튼, 잔디, 관계도(SVG), 차트(SVG), 진행 기록 모달
   ├─ screens/                 # 화면들
   └─ theme/                   # 색상(#5B3FD6), 여백, 그림자
```

### WebSocket 클라이언트 (`src/api/ws.ts`)
- 요청 `{ id, action, payload, token }` → 응답 `{ id, ok, data | error }` 를 `id`로 맞춰 Promise로 돌려줍니다 (15초 타임아웃).
- 연결이 끊기면 0.5s → 1s → 2s → 4s → 8s → 15s 간격으로 다시 연결합니다.
- 연결 중에 보낸 요청은 대기열에 쌓였다가 연결되면 전송됩니다.
- 다시 연결되면 저장된 토큰(AsyncStorage)으로 `auth.resume` 을 먼저 보냅니다.
- 서버 푸시 `points.awarded` 를 받으면 화면 위에 포인트 적립 배너를 띄웁니다.

## 화면

| 화면 | 사용하는 액션 |
|---|---|
| 로그인 / 회원가입 | `auth.login`, `auth.signup`, `auth.me` |
| 홈 | `home.get` (잔디 12주, 이어볼 콘텐츠, 퀵 메뉴, CPTI, 최근 기록), `library.progress` |
| AI 복기 | `recap.get` (요약 / 인물 관계도 / 사건 타임라인 / 핵심 키워드), `library.list`, `library.progress` |
| 기록 | `library.list`, `catalog.search`, `library.add`, `library.progress` |
| 감상록 작성 | `library.list`, `review.create`, `review.list` |
| 대시보드 | `activity.get`(182일), `stats.get` |
| CPTI 분석 | `cpti.get` |
| 추천 콘텐츠 | `recommend.list`, `library.add` |
| 마이 / 상점 | `points.get`, `profile.update`, `shop.list`, `shop.purchase`, `shop.equip` |
