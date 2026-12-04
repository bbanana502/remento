# Remento

> Re(다시) + Memento(기억) — 오랜만에 다시 보는 영화 · 드라마 · 웹툰 · 도서를, 마지막으로 본 지점까지 **스포일러 없이** 복기해 주는 AI 기반 콘텐츠 관리 플랫폼

제11회 전국 고등학교 동아리 AI·SW 경진대회 · 부산소프트웨어마이스터고등학교 **수태지와 아이들** (최수혁 · 김태후 · 김지운)

## 주요 기능

| 기능 | 설명 |
|---|---|
| AI 복기 | 마지막 감상 지점까지의 요약, 인물 관계도(마인드맵), 사건 타임라인, 다음 회차 전에 알아야 할 것 |
| 감상록 작성 | 어디까지 봤는지, 등장인물 · 관계 · 주요 사건 · 감상평 기록 |
| 감상 대시보드 | 날짜별 활동을 잔디로 시각화, 연속 기록, 장르 · 시간대 통계 |
| CPTI 유형 분석 | T/V(글·영상) · D/R(감성·장르물) · C/S(세계관·단편) · N/E(서사·연출) 네 축으로 감상 스타일 분석 |
| 콘텐츠 추천 | 감상한 장르와 CPTI 유형을 비교해 취향에 맞는 작품 추천 |
| 포인트 · 상점 | 감상 · 감상록 · 복기 활동으로 포인트 적립, 프로필 테두리 · 테마 · 배지 구매 |

> AI 복기는 지금 **목업 AI**로 동작한다. 사용자가 쓴 감상록 중 마지막 감상 지점 이전 것만 모아 규칙으로 정리하므로 스포일러가 생길 수 없다. 나중에 LLM API 키를 연결하면 실제 AI 요약으로 바꿀 수 있다 (`services/ai/app/providers.py`).

## 구조 (계획서 6장 그대로)

```
React 웹 ─┐                         ┌─ User Service            (회원 · 로그인 · 프로필)
          ├─ WebSocket(JSON) ─ Gateway ─ gRPC ─┼─ Content Service         (서재 · 감상록 · 잔디 · 통계)
RN 앱  ───┘      (FastAPI)              ├─ CPTI Service            (유형 분석 · 포인트 · 상점)
                                        ├─ Recommendation Service  (추천)
                                        └─ AI Service              (복기 · 요약) ── LLM API(추후)
                                                 │
                                            PostgreSQL
```

| 폴더 | 내용 |
|---|---|
| `proto/` | 서비스끼리 주고받는 gRPC 약속(메시지 · 함수 정의) |
| `services/` | 백엔드 서비스 6개 (모두 FastAPI + Python) |
| `web/` | React + TypeScript 웹 |
| `mobile/` | React Native(Expo) + TypeScript 앱 |
| `docs/API.md` | 웹 · 앱이 게이트웨이에 보내는 요청 목록 |

## 내 컴퓨터에서 실행하기

### 1. 백엔드 (Docker 없이, 한 줄)

```bash
python3.12 -m venv .venv
.venv/bin/pip install -r services/requirements.txt
.venv/bin/python scripts/run_all.py
```

- 서비스 6개가 한꺼번에 켜진다. 끄려면 `Ctrl+C`.
- 데이터는 `data/` 폴더의 SQLite 파일에 저장된다. 지우면 처음 상태로 돌아간다.
- 잘 켜졌는지: <http://localhost:8000/health> 에서 서비스 5개가 모두 `ok`.
- 전체 점검: 다른 터미널에서 `.venv/bin/python scripts/smoke_test.py`

### 1-1. 백엔드 (Docker, PostgreSQL 포함 — 계획서 구조 그대로 컨테이너 7개)

```bash
docker compose up --build
```

### 2. 웹

```bash
cd web
npm install
npm run dev        # http://localhost:5173
```

### 3. 앱

```bash
cd mobile
npm install
npx expo start
```

휴대폰에서 열 때는 `mobile/app.json` 의 `gatewayWs` 를 PC의 내부 IP(예: `ws://192.168.0.10:8000/ws`)로 바꾼다.

**데모 계정:** `demo@remento.app` / `remento1234` — 가상 예시 드라마 "달빛 여관"(10화까지 감상)으로 AI 복기를 열어 보면 관계도와 타임라인이 채워져 있다.

## 배포

- 웹: Vercel (`web/`), 주소 <https://remento.duckdns.org>
- 백엔드: Render 무료 웹 서비스 (`render.yaml`, `Dockerfile`). 메모리가 작아서 배포할 때만 서비스 5개와 게이트웨이를 한 프로세스로 묶어 실행한다 (`services/allinone.py`). 서비스끼리는 그대로 gRPC로 통신한다.
- DB: Supabase PostgreSQL (`DB_SCHEMA=remento` 로 테이블을 별도 스키마에 둔다)

자세한 순서는 [docs/DEPLOY.md](docs/DEPLOY.md).

## proto를 고쳤다면

```bash
./scripts/gen_proto.sh     # services/common/remento_common/pb/ 를 다시 만든다
```
