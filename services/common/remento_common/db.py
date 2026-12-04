"""SQLAlchemy(비동기) 엔진 · 세션. 서비스마다 자기 테이블만 가진다."""
from contextlib import asynccontextmanager
from typing import AsyncIterator

from sqlalchemy import event
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from .config import DB_SCHEMA, database_url


class Database:
    def __init__(self, service: str):
        self.url = database_url(service)
        kwargs: dict = {"pool_pre_ping": True}
        if self.url.startswith("postgresql"):
            # Supabase 풀러를 거쳐도 깨지지 않게 prepared statement 캐시를 끈다.
            # DB_SCHEMA를 주면 다른 프로젝트(예: Deduzzle)와 같은 DB를 써도 테이블이 섞이지 않는다.
            server_settings = {"search_path": DB_SCHEMA} if DB_SCHEMA else {}
            kwargs["connect_args"] = {"statement_cache_size": 0, "server_settings": server_settings}
            kwargs["pool_size"] = 2
            kwargs["max_overflow"] = 1
        self.engine: AsyncEngine = create_async_engine(self.url, **kwargs)
        if self.url.startswith("sqlite"):
            @event.listens_for(self.engine.sync_engine, "connect")
            def _sqlite_pragmas(dbapi_conn, _):  # noqa: ANN001
                cur = dbapi_conn.cursor()
                cur.execute("PRAGMA journal_mode=WAL")
                cur.execute("PRAGMA foreign_keys=ON")
                cur.close()
        self.sessionmaker = async_sessionmaker(self.engine, expire_on_commit=False)

    async def create_all(self, base: type[DeclarativeBase]) -> None:
        async with self.engine.begin() as conn:
            if DB_SCHEMA and self.url.startswith("postgresql"):
                from sqlalchemy import text
                await conn.execute(text(f'CREATE SCHEMA IF NOT EXISTS "{DB_SCHEMA}"'))
            await conn.run_sync(base.metadata.create_all)

    @asynccontextmanager
    async def session(self) -> AsyncIterator[AsyncSession]:
        async with self.sessionmaker() as s:
            yield s
