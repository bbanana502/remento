# Remento 웹 클라이언트

AI 기반 콘텐츠 복기 플랫폼 **Remento**의 React 웹 클라이언트입니다.
게이트웨이 서비스와 WebSocket(JSON) 하나로만 통신합니다. 프로토콜은 `../docs/API.md`를 따릅니다.

## 기술 스택

- Vite 5.4.11 · React 18.3.1 · TypeScript 5.6.3
- react-router-dom 6.28.0 · lucide-react 0.460.0 (아이콘)
- 순수 CSS (CSS 변수), Pretendard 폰트

## 실행 방법

```bash
cd web
npm install
npm run dev        # http://localhost:5173
```

프로덕션 빌드:

```bash
npm run build      # tsc 타입 검사 + vite build → dist/
npm run preview    # 빌드 결과 미리 보기
```

## 환경 변수

| 이름 | 기본값 | 설명 |
|---|---|---|
| `VITE_GATEWAY_WS` | `ws://localhost:8000/ws` | 게이트웨이 WebSocket 주소 |

`.env.local` 파일을 만들어 바꿀 수 있습니다 (`.env.example` 참고).

```bash
echo "VITE_GATEWAY_WS=ws://192.168.0.10:8000/ws" > .env.local
```

## 데모 계정

로그인 화면의 **데모 계정으로 시작** 버튼을 누르면 `demo@remento.app` / `remento1234`로 로그인합니다.
"달빛 여관"으로 AI 복기를 열면 인물 관계도와 사건 타임라인을 볼 수 있습니다.

## 폴더 구조

```
src/
  api/
    types.ts       API.md 타입 + action → payload/data 매핑(ActionMap)
    ws.ts          WebSocket 클라이언트 (id 매칭, 15초 타임아웃, 자동 재연결, 요청 큐, auth.resume)
    hooks.ts       useApi(action, payload) / useConnState()
  lib/
    app.tsx        로그인 상태, 토스트, 테마(상점 아이템) 컨텍스트
    format.ts      라벨·날짜·색 유틸
  components/      레이아웃(하단 탭/사이드바), 잔디, 인물 관계도, 진행 기록 다이얼로그 등
  pages/           로그인, 홈, AI 복기, 기록(서재), 감상록, 대시보드, CPTI, 추천, 마이/상점
```

## 화면

| 경로 | 화면 | 사용하는 action |
|---|---|---|
| `/login` | 로그인 · 회원가입 | `auth.login`, `auth.signup` |
| `/` | 홈 | `home.get` |
| `/recap/:entryId` | AI 복기 | `recap.get`, `library.list`, `library.progress` |
| `/library` | 기록(서재) · 작품 찾기 | `library.list`, `catalog.search`, `library.add`, `library.progress` |
| `/review/new` | 감상록 작성 · 내 감상록 | `review.create`, `review.list`, `library.list` |
| `/dashboard` | 감상 대시보드 | `activity.get`, `stats.get` |
| `/cpti` | CPTI 유형 분석 | `cpti.get` |
| `/recommend` | 추천 콘텐츠 | `recommend.list`, `library.add` |
| `/my` | 마이 · 포인트 상점 | `points.get`, `shop.list`, `shop.purchase`, `shop.equip`, `profile.update` |

## 동작 메모

- 로그인 토큰은 `localStorage`(`remento.token`)에 저장하고, 매 요청의 `token` 필드에도 넣습니다.
  재연결되면 `auth.resume`을 먼저 보냅니다.
- 연결이 끊긴 동안 들어온 요청은 큐에 쌓였다가 연결되면 보냅니다. 이미 보냈는데 응답 전에 끊긴 요청은
  중복 실행을 막기 위해 다시 보내지 않고 실패로 처리합니다.
- 서버 푸시 `points.awarded`가 오면 "+20P 감상록 작성" 같은 토스트를 띄웁니다.
- 상점에서 `theme-`으로 시작하는 테마를 장착하면 아이템의 `preview` 색으로 기본 색이 바뀝니다
  (`theme-night`는 다크 모드).
