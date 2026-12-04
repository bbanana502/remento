"""User Service — 회원가입 · 로그인 · 인증(JWT) · 프로필."""
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta

import grpc
import jwt
from sqlalchemy import DateTime, Integer, String, select
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from remento_common import config
from remento_common.db import Database
from remento_common.pb import user_pb2, user_pb2_grpc
from remento_common.runtime import create_service_app, log
from remento_common.timeutil import iso, utcnow

db = Database("user")


class Base(DeclarativeBase):
    pass


class UserRow(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    nickname: Mapped[str] = mapped_column(String(40))
    bio: Mapped[str] = mapped_column(String(200), default="")
    password_hash: Mapped[str] = mapped_column(String(128))
    salt: Mapped[str] = mapped_column(String(64))
    avatar_frame: Mapped[str] = mapped_column(String(40), default="")
    theme: Mapped[str] = mapped_column(String(40), default="")
    badge: Mapped[str] = mapped_column(String(40), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


def hash_password(password: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 200_000).hex()


def make_token(user_id: int) -> str:
    payload = {"sub": str(user_id), "exp": utcnow() + timedelta(days=config.JWT_DAYS)}
    return jwt.encode(payload, config.JWT_SECRET, algorithm="HS256")


def to_pb(u: UserRow) -> user_pb2.User:
    return user_pb2.User(
        id=u.id, email=u.email, nickname=u.nickname, bio=u.bio,
        avatar_frame=u.avatar_frame, theme=u.theme, badge=u.badge, created_at=iso(u.created_at),
    )


def valid_email(email: str) -> bool:
    return "@" in email and "." in email.split("@")[-1] and len(email) <= 255


class UserService(user_pb2_grpc.UserServiceServicer):
    async def SignUp(self, request, context):
        email = request.email.strip().lower()
        nickname = request.nickname.strip()
        if not valid_email(email):
            await context.abort(grpc.StatusCode.INVALID_ARGUMENT, "이메일 형식을 확인해 주세요.")
        if len(request.password) < 8:
            await context.abort(grpc.StatusCode.INVALID_ARGUMENT, "비밀번호는 8자 이상이어야 해요.")
        if not 1 <= len(nickname) <= 20:
            await context.abort(grpc.StatusCode.INVALID_ARGUMENT, "닉네임은 1~20자로 정해 주세요.")
        async with db.session() as s:
            if await s.scalar(select(UserRow).where(UserRow.email == email)):
                await context.abort(grpc.StatusCode.ALREADY_EXISTS, "이미 가입된 이메일이에요.")
            salt = secrets.token_hex(16)
            u = UserRow(email=email, nickname=nickname, salt=salt, password_hash=hash_password(request.password, salt))
            s.add(u)
            await s.commit()
            await s.refresh(u)
            return user_pb2.AuthReply(token=make_token(u.id), user=to_pb(u))

    async def Login(self, request, context):
        email = request.email.strip().lower()
        async with db.session() as s:
            u = await s.scalar(select(UserRow).where(UserRow.email == email))
        if not u or not hmac.compare_digest(u.password_hash, hash_password(request.password, u.salt)):
            await context.abort(grpc.StatusCode.UNAUTHENTICATED, "이메일 또는 비밀번호가 맞지 않아요.")
        return user_pb2.AuthReply(token=make_token(u.id), user=to_pb(u))

    async def VerifyToken(self, request, context):
        try:
            data = jwt.decode(request.token, config.JWT_SECRET, algorithms=["HS256"])
            user_id = int(data["sub"])
        except (jwt.PyJWTError, KeyError, ValueError):
            await context.abort(grpc.StatusCode.UNAUTHENTICATED, "로그인이 만료됐어요. 다시 로그인해 주세요.")
        async with db.session() as s:
            u = await s.get(UserRow, user_id)
        if not u:
            await context.abort(grpc.StatusCode.UNAUTHENTICATED, "계정을 찾을 수 없어요.")
        return to_pb(u)

    async def GetProfile(self, request, context):
        async with db.session() as s:
            u = await s.get(UserRow, request.user_id)
        if not u:
            await context.abort(grpc.StatusCode.NOT_FOUND, "사용자를 찾을 수 없어요.")
        return to_pb(u)

    async def UpdateProfile(self, request, context):
        nickname = request.nickname.strip()
        if not 1 <= len(nickname) <= 20:
            await context.abort(grpc.StatusCode.INVALID_ARGUMENT, "닉네임은 1~20자로 정해 주세요.")
        async with db.session() as s:
            u = await s.get(UserRow, request.user_id)
            if not u:
                await context.abort(grpc.StatusCode.NOT_FOUND, "사용자를 찾을 수 없어요.")
            u.nickname = nickname
            u.bio = request.bio.strip()[:200]
            await s.commit()
            return to_pb(u)

    async def SetCosmetics(self, request, context):
        async with db.session() as s:
            u = await s.get(UserRow, request.user_id)
            if not u:
                await context.abort(grpc.StatusCode.NOT_FOUND, "사용자를 찾을 수 없어요.")
            u.avatar_frame, u.theme, u.badge = request.avatar_frame, request.theme, request.badge
            await s.commit()
            return to_pb(u)


async def startup() -> None:
    await db.create_all(Base)
    if not config.DEMO_SEED:
        return
    async with db.session() as s:
        if await s.get(UserRow, config.DEMO_USER_ID):
            return
        if await s.scalar(select(UserRow).where(UserRow.email == "demo@remento.app")):
            return
        salt = secrets.token_hex(16)
        s.add(UserRow(
            id=config.DEMO_USER_ID, email="demo@remento.app", nickname="민지",
            bio="오늘도 콘텐츠와 함께 좋은 하루 보내세요.", salt=salt,
            password_hash=hash_password("remento1234", salt), avatar_frame="frame-lavender", badge="badge-streak",
        ))
        await s.commit()
        if db.url.startswith("postgresql"):
            # id를 직접 넣었으니 시퀀스를 맞춰 둬야 다음 가입자가 id 충돌을 안 낸다
            from sqlalchemy import text
            await s.execute(text("SELECT setval(pg_get_serial_sequence('users','id'), (SELECT MAX(id) FROM users))"))
            await s.commit()
        log.info("demo user created (demo@remento.app / remento1234)")


def register(server: grpc.aio.Server) -> None:
    user_pb2_grpc.add_UserServiceServicer_to_server(UserService(), server)


app = create_service_app("user", 50051, register, startup)
