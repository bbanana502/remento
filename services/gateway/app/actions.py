"""WebSocket 액션 → 내부 서비스 gRPC 호출. 액션 목록은 docs/API.md 참고."""
import asyncio
from dataclasses import dataclass, field
from typing import Any, Awaitable, Callable

import grpc
from google.protobuf.json_format import MessageToDict

from remento_common import clients
from remento_common.pb import (
    ai_pb2,
    common_pb2,
    content_pb2,
    cpti_pb2,
    recommendation_pb2,
    user_pb2,
)

T = 10  # gRPC 호출 타임아웃(초)
POINT_LABEL = {"watch": "감상 기록", "review": "감상록 작성", "recap": "AI 복기"}


class ApiError(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code, self.message = code, message


@dataclass
class Conn:
    user: dict | None = None
    send_event: Callable[[str, dict], Awaitable[None]] | None = None
    extra: dict = field(default_factory=dict)

    @property
    def uid(self) -> int:
        if not self.user:
            raise ApiError("UNAUTHENTICATED", "로그인이 필요해요.")
        return int(self.user["id"])


def d(msg) -> dict:
    return MessageToDict(msg, always_print_fields_with_no_presence=True)


def need(payload: dict, key: str, kind: type = str) -> Any:
    v = payload.get(key)
    if v is None or (kind is str and not str(v).strip()):
        raise ApiError("BAD_REQUEST", f"'{key}' 값이 필요해요.")
    try:
        return kind(v)
    except (TypeError, ValueError):
        raise ApiError("BAD_REQUEST", f"'{key}' 값 형식이 맞지 않아요.") from None


def opt_int(payload: dict, key: str, default: int = 0) -> int:
    v = payload.get(key)
    if v in (None, ""):
        return default
    try:
        return int(v)
    except (TypeError, ValueError):
        raise ApiError("BAD_REQUEST", f"'{key}' 값은 숫자여야 해요.") from None


Handler = Callable[[Conn, dict], Awaitable[dict]]
ACTIONS: dict[str, tuple[Handler, bool]] = {}


def action(name: str, auth: bool = True):
    def deco(fn: Handler) -> Handler:
        ACTIONS[name] = (fn, auth)
        return fn
    return deco


async def award(conn: Conn, reason: str, ref_id: int) -> dict:
    """포인트 적립. 실패해도 본 요청은 성공으로 처리한다."""
    try:
        bal = await clients.cpti().AwardPoints(cpti_pb2.AwardRequest(user_id=conn.uid, reason=reason, ref_id=ref_id), timeout=T)
    except grpc.aio.AioRpcError:
        return {"balance": 0, "earnedTotal": 0, "history": [], "awarded": 0}
    if bal.awarded and conn.send_event:
        await conn.send_event("points.awarded", {"amount": bal.awarded, "reason": POINT_LABEL.get(reason, reason), "balance": bal.balance})
    return d(bal)


# ---------- 인증 ----------
@action("auth.signup", auth=False)
async def signup(conn: Conn, p: dict) -> dict:
    r = await clients.user().SignUp(user_pb2.SignUpRequest(
        email=need(p, "email"), password=need(p, "password"), nickname=need(p, "nickname")), timeout=T)
    conn.user = d(r.user)
    return {"token": r.token, "user": conn.user}


@action("auth.login", auth=False)
async def login(conn: Conn, p: dict) -> dict:
    r = await clients.user().Login(user_pb2.LoginRequest(email=need(p, "email"), password=need(p, "password")), timeout=T)
    conn.user = d(r.user)
    return {"token": r.token, "user": conn.user}


@action("auth.config", auth=False)
async def auth_config(conn: Conn, p: dict) -> dict:
    r = await clients.user().AuthConfig(common_pb2.Empty(), timeout=T)
    return {"googleClientId": r.google_client_id}


@action("auth.google", auth=False)
async def auth_google(conn: Conn, p: dict) -> dict:
    r = await clients.user().GoogleLogin(user_pb2.GoogleLoginRequest(id_token=need(p, "idToken")), timeout=T)
    conn.user = d(r.user)
    return {"token": r.token, "user": conn.user, "isNew": r.is_new}


@action("auth.resume", auth=False)
async def resume(conn: Conn, p: dict) -> dict:
    u = await clients.user().VerifyToken(user_pb2.VerifyTokenRequest(token=need(p, "token")), timeout=T)
    conn.user = d(u)
    return {"user": conn.user}


@action("auth.me")
async def me(conn: Conn, p: dict) -> dict:
    u = await clients.user().GetProfile(common_pb2.UserId(user_id=conn.uid), timeout=T)
    conn.user = d(u)
    return {"user": conn.user}


@action("profile.update")
async def profile_update(conn: Conn, p: dict) -> dict:
    u = await clients.user().UpdateProfile(user_pb2.UpdateProfileRequest(
        user_id=conn.uid, nickname=need(p, "nickname"), bio=str(p.get("bio", ""))), timeout=T)
    conn.user = d(u)
    return {"user": conn.user}


# ---------- 홈 ----------
@action("home.get")
async def home(conn: Conn, p: dict) -> dict:
    uid = common_pb2.UserId(user_id=conn.uid)
    user, activity, library, reviews, cpti, points = await asyncio.gather(
        clients.user().GetProfile(uid, timeout=T),
        clients.content().GetActivity(content_pb2.ActivityRequest(user_id=conn.uid, days=84), timeout=T),
        clients.content().ListLibrary(uid, timeout=T),
        clients.content().ListReviews(content_pb2.ListReviewsRequest(user_id=conn.uid, limit=5), timeout=T),
        clients.cpti().Analyze(uid, timeout=T),
        clients.cpti().GetPoints(uid, timeout=T),
    )
    watching = [e for e in library.entries if e.status == "watching"][:5]
    return {
        "user": d(user), "activity": d(activity),
        "continueWatching": [d(e) for e in watching],
        "recentReviews": [d(r) for r in reviews.reviews],
        "cpti": d(cpti), "points": d(points),
    }


# ---------- 카탈로그 · 서재 ----------
@action("catalog.search")
async def catalog_search(conn: Conn, p: dict) -> dict:
    r = await clients.content().SearchCatalog(content_pb2.SearchCatalogRequest(
        query=str(p.get("query", "")), type=str(p.get("type", "") or "")), timeout=T)
    return d(r)


@action("library.list")
async def library_list(conn: Conn, p: dict) -> dict:
    return d(await clients.content().ListLibrary(common_pb2.UserId(user_id=conn.uid), timeout=T))


@action("library.add")
async def library_add(conn: Conn, p: dict) -> dict:
    e = await clients.content().AddToLibrary(content_pb2.AddToLibraryRequest(user_id=conn.uid, catalog_id=need(p, "catalogId", int)), timeout=T)
    return {"entry": d(e)}


@action("library.progress")
async def library_progress(conn: Conn, p: dict) -> dict:
    e = await clients.content().UpdateProgress(content_pb2.UpdateProgressRequest(
        user_id=conn.uid, entry_id=need(p, "entryId", int), position=need(p, "position", int),
        minutes=opt_int(p, "minutes")), timeout=T)
    return {"entry": d(e), "points": await award(conn, "watch", e.id)}


# ---------- 감상록 ----------
def _characters(items) -> list[common_pb2.Character]:
    return [common_pb2.Character(name=str(c.get("name", "")), role=str(c.get("role", "")), note=str(c.get("note", "")))
            for c in (items or []) if isinstance(c, dict)]


def _relations(items) -> list[common_pb2.Relation]:
    return [common_pb2.Relation(**{"from": str(r.get("from", "")), "to": str(r.get("to", "")),
                                   "label": str(r.get("label", "")), "kind": str(r.get("kind", "etc"))})
            for r in (items or []) if isinstance(r, dict)]


def _events(items) -> list[common_pb2.StoryEvent]:
    out = []
    for e in items or []:
        if isinstance(e, dict):
            out.append(common_pb2.StoryEvent(position=opt_int(e, "position"), title=str(e.get("title", "")), detail=str(e.get("detail", ""))))
    return out


@action("review.create")
async def review_create(conn: Conn, p: dict) -> dict:
    r = await clients.content().CreateReview(content_pb2.CreateReviewRequest(
        user_id=conn.uid, entry_id=need(p, "entryId", int), position=opt_int(p, "position"),
        characters=_characters(p.get("characters")), relations=_relations(p.get("relations")),
        events=_events(p.get("events")), review_text=str(p.get("reviewText", "")),
        rating=opt_int(p, "rating"), focus=str(p.get("focus", "story"))), timeout=T)
    return {"review": d(r), "points": await award(conn, "review", r.id)}


@action("review.list")
async def review_list(conn: Conn, p: dict) -> dict:
    return d(await clients.content().ListReviews(content_pb2.ListReviewsRequest(
        user_id=conn.uid, entry_id=opt_int(p, "entryId"), limit=opt_int(p, "limit", 50)), timeout=T))


# ---------- AI 복기 ----------
@action("recap.get")
async def recap_get(conn: Conn, p: dict) -> dict:
    entry_id = need(p, "entryId", int)
    r = await clients.ai().Recap(ai_pb2.RecapRequest(
        user_id=conn.uid, entry_id=entry_id, position=opt_int(p, "position"),
        pasted_text=str(p.get("pastedText", ""))), timeout=T * 3)
    await clients.content().RecordActivity(content_pb2.RecordActivityRequest(user_id=conn.uid, kind="recap", entry_id=entry_id), timeout=T)
    return {"recap": d(r), "points": await award(conn, "recap", entry_id)}


@action("ai.summarize")
async def ai_summarize(conn: Conn, p: dict) -> dict:
    return d(await clients.ai().Summarize(ai_pb2.SummarizeRequest(text=need(p, "text"), title=str(p.get("title", ""))), timeout=T * 3))


# ---------- 대시보드 · CPTI · 추천 ----------
@action("activity.get")
async def activity_get(conn: Conn, p: dict) -> dict:
    return d(await clients.content().GetActivity(content_pb2.ActivityRequest(user_id=conn.uid, days=opt_int(p, "days", 182)), timeout=T))


@action("stats.get")
async def stats_get(conn: Conn, p: dict) -> dict:
    return d(await clients.content().GetStats(common_pb2.UserId(user_id=conn.uid), timeout=T))


@action("cpti.get")
async def cpti_get(conn: Conn, p: dict) -> dict:
    return d(await clients.cpti().Analyze(common_pb2.UserId(user_id=conn.uid), timeout=T))


@action("recommend.list")
async def recommend_list(conn: Conn, p: dict) -> dict:
    return d(await clients.recommendation().Recommend(recommendation_pb2.RecommendRequest(
        user_id=conn.uid, limit=opt_int(p, "limit", 10), type=str(p.get("type", "") or "")), timeout=T))


# ---------- 포인트 · 상점 ----------
@action("points.get")
async def points_get(conn: Conn, p: dict) -> dict:
    return d(await clients.cpti().GetPoints(common_pb2.UserId(user_id=conn.uid), timeout=T))


@action("shop.list")
async def shop_list(conn: Conn, p: dict) -> dict:
    return d(await clients.cpti().ListShop(common_pb2.UserId(user_id=conn.uid), timeout=T))


@action("shop.purchase")
async def shop_purchase(conn: Conn, p: dict) -> dict:
    return d(await clients.cpti().Purchase(cpti_pb2.ShopItemRequest(user_id=conn.uid, item_id=need(p, "itemId")), timeout=T))


@action("shop.equip")
async def shop_equip(conn: Conn, p: dict) -> dict:
    shop = await clients.cpti().Equip(cpti_pb2.ShopItemRequest(user_id=conn.uid, item_id=need(p, "itemId")), timeout=T)
    u = await clients.user().GetProfile(common_pb2.UserId(user_id=conn.uid), timeout=T)
    conn.user = d(u)
    return {**d(shop), "user": conn.user}
