"""환경변수 설정. 로컬 기본값은 한 PC에서 전부 띄우는 개발 환경 기준."""
import os
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[3]

TZ = ZoneInfo(os.getenv("REMENTO_TZ", "Asia/Seoul"))
DATA_DIR = Path(os.getenv("REMENTO_DATA_DIR", str(ROOT / "data")))

JWT_SECRET = os.getenv("JWT_SECRET", "remento-dev-secret-change-me")
JWT_DAYS = int(os.getenv("JWT_DAYS", "30"))

DB_SCHEMA = "".join(ch for ch in os.getenv("DB_SCHEMA", "") if ch.isalnum() or ch == "_")

DEMO_SEED =os.getenv("DEMO_SEED", "1") == "1"
DEMO_USER_ID = 1

# 서비스별 gRPC 주소 (Gateway와 서비스 간 호출에 사용)
GRPC_ADDR = {
    "user": os.getenv("USER_GRPC", "localhost:50051"),
    "content": os.getenv("CONTENT_GRPC", "localhost:50052"),
    "cpti": os.getenv("CPTI_GRPC", "localhost:50053"),
    "recommendation": os.getenv("RECOMMENDATION_GRPC", "localhost:50054"),
    "ai": os.getenv("AI_GRPC", "localhost:50055"),
}


def grpc_listen_port(default: int) -> int:
    return int(os.getenv("GRPC_PORT", str(default)))


def database_url(service: str) -> str:
    """DATABASE_URL이 있으면 PostgreSQL 등 그대로 사용, 없으면 서비스별 SQLite 파일."""
    url = os.getenv("DATABASE_URL")
    if url:
        if url.startswith("postgresql://"):
            url = url.replace("postgresql://", "postgresql+asyncpg://", 1)
        # 비밀번호를 주소 안에 직접 넣지 않고 DB_PASSWORD로 따로 받을 수 있게 한다
        # (특수문자는 자동으로 퍼센트 인코딩). 예: postgresql://user:[YOUR-DATABASE-PASSWORD]@host/db
        pw = os.getenv("DB_PASSWORD", "")
        if pw:
            from urllib.parse import quote
            for placeholder in ("[YOUR-DATABASE-PASSWORD]", "[YOUR-PASSWORD]"):
                url = url.replace(placeholder, quote(pw, safe=""))
        return url
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    return f"sqlite+aiosqlite:///{DATA_DIR / (service + '.db')}"
