"""시간 유틸. DB에는 UTC로 저장하고, 날짜 집계(잔디)는 한국 시간 기준."""
from datetime import date, datetime, timezone

from .config import TZ


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def as_utc(dt: datetime) -> datetime:
    # SQLite는 tz 정보를 잃으므로 naive 값은 UTC로 간주
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


def local_date(dt: datetime) -> date:
    return as_utc(dt).astimezone(TZ).date()


def local_hour(dt: datetime) -> int:
    return as_utc(dt).astimezone(TZ).hour


def today() -> date:
    return datetime.now(TZ).date()


def iso(dt: datetime | None) -> str:
    return as_utc(dt).isoformat() if dt else ""
