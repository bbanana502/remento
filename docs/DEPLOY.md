# 배포 순서

웹(Vercel) → 백엔드(Render) → DB(Supabase) 로 연결된다.

```
브라우저 ── https://remento.duckdns.org (Vercel, 웹 화면)
   └── wss://remento-api.onrender.com/ws (Render, 게이트웨이 + 서비스 5개)
            └── Supabase PostgreSQL (remento 스키마)
```

## 1. Supabase — DB 연결 문자열 준비

1. supabase.com 에서 프로젝트를 연다 (새로 만들거나 기존 프로젝트를 써도 된다. 테이블은 `remento` 스키마에만 생겨서 다른 프로젝트 테이블과 섞이지 않는다).
2. 상단 **Connect** → **Session pooler** 연결 문자열을 복사한다. 형식: `postgresql://postgres.xxxx:[비밀번호]@aws-0-ap-northeast-2.pooler.supabase.com:5432/postgres`
   - Transaction pooler(6543)가 아니라 **Session pooler(5432)** 를 쓴다.
   - 비밀번호 자리(`[YOUR-PASSWORD]`)는 **그대로 두고**, 비밀번호는 Render의 `DB_PASSWORD` 칸에 따로 넣는다. 특수문자도 서버가 알아서 처리한다.

## 2. Render — 백엔드

1. render.com 에 GitHub 계정으로 로그인 → **New + → Blueprint** → 이 저장소 선택.
2. `render.yaml` 을 읽어 `remento-api` 서비스가 만들어진다. `DATABASE_URL` 칸에 1번 연결 문자열을, `DB_PASSWORD` 칸에 DB 비밀번호를 넣고 **Apply**.
3. 배포가 끝나면 `https://remento-api.onrender.com/health` 에서 서비스 5개가 `ok` 인지 확인.
   - 무료 플랜은 15분 동안 요청이 없으면 잠든다. 잠든 뒤 첫 접속은 30~50초 걸린다.

## 3. Vercel — 웹

1. vercel.com → **Add New → Project** → 이 저장소 Import.
2. **Root Directory** 를 `web` 으로 바꾼다.
3. **Environment Variables**: `VITE_GATEWAY_WS` = `wss://remento-api.onrender.com/ws`
4. Deploy.

## 4. DuckDNS — remento.duckdns.org

1. duckdns.org 에서 `remento` 도메인의 **current ip** 를 `76.76.21.21` (Vercel IP) 로 저장.
2. Vercel 프로젝트 → **Settings → Domains** → `remento.duckdns.org` 추가. 인증서는 Vercel이 자동으로 발급한다.
