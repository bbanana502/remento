"""CPTI Service — 콘텐츠 이용 스타일(CPTI) 유형 분석 + 포인트 적립 · 상점(프로필 꾸미기).

CPTI 네 가지 축 (계획서 5. 주요 기능)
- T / V : 글 중심 콘텐츠(도서 · 웹툰) vs 영상 중심 콘텐츠(영화 · 드라마)
- D / R : 감성 · 드라마 장르 vs 사건 · 장르물(스릴러 · SF · 판타지 등)
- C / S : 복잡하게 이어지는 세계관(시리즈) vs 독립적인 이야기(단편 · 단독작)
- N / E : 완성도를 볼 때 서사(스토리) 중시 vs 연출 · 작화(표현) 중시
"""
from datetime import datetime, timedelta

import grpc
from sqlalchemy import Boolean, DateTime, Integer, String, func, select
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from remento_common import clients, config
from remento_common.db import Database
from remento_common.pb import common_pb2, cpti_pb2, cpti_pb2_grpc, user_pb2
from remento_common.runtime import create_service_app, log
from remento_common.timeutil import iso, today, utcnow

db = Database("cpti")

DRAMA_GENRES = {"로맨스", "휴먼", "드라마", "힐링", "성장", "일상", "뮤지컬", "고전", "법정"}

AXES = [
    # key, left, right, left_label, right_label
    ("TV", "T", "V", "글 중심", "영상 중심"),
    ("DR", "D", "R", "감성 드라마", "사건 · 장르물"),
    ("CS", "C", "S", "이어지는 세계관", "독립적인 이야기"),
    ("NE", "N", "E", "서사 중시", "연출 · 작화 중시"),
]

WORDS = {
    "T": ("글로 읽는", "문장과 컷을 천천히 곱씹으며 상상하는 걸 좋아해요"),
    "V": ("화면으로 보는", "영상과 소리로 몰입하는 감상을 즐겨요"),
    "D": ("감성", "인물의 감정선과 관계 변화에 크게 끌려요"),
    "R": ("장르", "사건이 몰아치고 수수께끼가 풀리는 전개에 빠져들어요"),
    "C": ("세계관 탐험가", "긴 시리즈의 큰 세계관을 따라가는 걸 즐겨요"),
    "S": ("한 편 완주가", "한 작품 안에서 깔끔하게 완결되는 이야기를 선호해요"),
    "N": ("서사파", "작품을 평가할 때 이야기의 짜임새를 가장 중요하게 봐요"),
    "E": ("연출파", "작품을 평가할 때 연출 · 작화 · 영상미를 중요하게 봐요"),
}
KEYWORDS = {"T": "#활자러", "V": "#정주행러", "D": "#감정이입", "R": "#떡밥수집", "C": "#세계관덕후",
            "S": "#깔끔완결", "N": "#스토리중시", "E": "#영상미중시"}

# 하루 적립 한도
POINT_RULES = {"watch": (5, 5), "review": (20, 5), "recap": (10, 3)}

SHOP = [
    # id, name, kind, price, preview, description
    ("frame-lavender", "라벤더 테두리", "frame", 100, "#B39DDB", "프로필 사진에 연보라 테두리를 둘러요."),
    ("frame-mint", "민트 테두리", "frame", 150, "#4DB6AC", "산뜻한 민트색 테두리예요."),
    ("frame-gold", "골드 테두리", "frame", 300, "#F2B705", "꾸준히 기록한 사람만의 금빛 테두리."),
    ("theme-forest", "포레스트 테마", "theme", 200, "#2E7D32", "앱 대표 색을 숲속 초록으로 바꿔요."),
    ("theme-sunset", "선셋 테마", "theme", 200, "#EF6C00", "앱 대표 색을 노을 주황으로 바꿔요."),
    ("theme-night", "나이트 테마", "theme", 400, "#283593", "앱 대표 색을 깊은 남색으로 바꿔요."),
    ("badge-streak", "7일 연속 배지", "badge", 120, "7일 연속", "프로필에 연속 기록 배지를 달아요."),
    ("badge-recap", "복기 마스터 배지", "badge", 150, "복기 마스터", "AI 복기를 자주 쓰는 사람의 배지."),
    ("badge-reader", "다독가 배지", "badge", 180, "다독가", "여러 작품을 끝까지 본 사람의 배지."),
]
SHOP_BY_ID = {s[0]: s for s in SHOP}
REASON_LABEL = {"watch": "감상 기록", "review": "감상록 작성", "recap": "AI 복기", "purchase": "상점 구매",
                "welcome": "가입 환영", "streak": "연속 기록 보너스"}


class Base(DeclarativeBase):
    pass


class PointRow(Base):
    __tablename__ = "point_transactions"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, index=True)
    amount: Mapped[int] = mapped_column(Integer)
    reason: Mapped[str] = mapped_column(String(20))
    ref_id: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class OwnedRow(Base):
    __tablename__ = "owned_items"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, index=True)
    item_id: Mapped[str] = mapped_column(String(40))
    equipped: Mapped[bool] = mapped_column(Boolean, default=False)


def ratio(a: int, b: int) -> tuple[int, int]:
    """+1 스무딩으로 데이터가 적어도 한쪽으로 극단적으로 쏠리지 않게."""
    left = round(100 * (a + 1) / (a + b + 2))
    return left, 100 - left


def count_of(kcs, key: str) -> int:
    return next((kc.count for kc in kcs if kc.key == key), 0)


async def _balance(s, user_id: int) -> tuple[int, int]:
    bal = await s.scalar(select(func.coalesce(func.sum(PointRow.amount), 0)).where(PointRow.user_id == user_id))
    earned = await s.scalar(select(func.coalesce(func.sum(PointRow.amount), 0)).where(PointRow.user_id == user_id, PointRow.amount > 0))
    return int(bal or 0), int(earned or 0)


async def _point_balance(s, user_id: int, awarded: int = 0) -> cpti_pb2.PointBalance:
    bal, earned = await _balance(s, user_id)
    rows = (await s.scalars(select(PointRow).where(PointRow.user_id == user_id).order_by(PointRow.created_at.desc()).limit(20))).all()
    return cpti_pb2.PointBalance(
        balance=bal, earned_total=earned, awarded=awarded,
        history=[cpti_pb2.PointTx(amount=r.amount, reason=REASON_LABEL.get(r.reason, r.reason), created_at=iso(r.created_at)) for r in rows],
    )


async def _shop_list(s, user_id: int) -> cpti_pb2.ShopList:
    owned = {o.item_id: o for o in (await s.scalars(select(OwnedRow).where(OwnedRow.user_id == user_id))).all()}
    bal, _ = await _balance(s, user_id)
    items = [cpti_pb2.ShopItem(id=i, name=n, kind=k, price=p, preview=pv, description=d,
                               owned=i in owned, equipped=bool(owned.get(i) and owned[i].equipped))
             for i, n, k, p, pv, d in SHOP]
    return cpti_pb2.ShopList(items=items, balance=bal)


class CptiService(cpti_pb2_grpc.CptiServiceServicer):
    async def Analyze(self, request, context):
        stats = await clients.content().GetStats(common_pb2.UserId(user_id=request.user_id))
        drama = sum(kc.count for kc in stats.genre_counts if kc.key in DRAMA_GENRES)
        genre_total = sum(kc.count for kc in stats.genre_counts)
        pairs = {
            "TV": ratio(count_of(stats.format_counts, "text"), count_of(stats.format_counts, "video")),
            "DR": ratio(drama, genre_total - drama),
            "CS": ratio(count_of(stats.world_counts, "series"), count_of(stats.world_counts, "standalone")),
            "NE": ratio(count_of(stats.focus_counts, "story"), count_of(stats.focus_counts, "visual")),
        }
        axes, code = [], ""
        for key, left, right, ll, rl in AXES:
            ls, rs = pairs[key]
            picked = left if ls >= rs else right
            code += picked
            axes.append(cpti_pb2.CptiAxis(key=key, left=left, right=right, left_label=ll, right_label=rl,
                                          left_score=ls, right_score=rs, picked=picked))
        enough = stats.library_count >= 3 or stats.review_count >= 2
        title = f"{WORDS[code[0]][0]} {WORDS[code[1]][0]} {WORDS[code[2]][0]}"
        desc = ". ".join(WORDS[c][1] for c in code) + "."
        if not enough:
            desc = "아직 기록이 적어서 임시 결과예요. 작품을 3개 이상 담거나 감상록을 2개 이상 쓰면 더 정확해져요. " + desc
        return cpti_pb2.CptiResult(code=code, axes=axes, title=title, description=desc,
                                   keywords=[KEYWORDS[c] for c in code], enough_data=enough)

    async def GetPoints(self, request, context):
        async with db.session() as s:
            return await _point_balance(s, request.user_id)

    async def AwardPoints(self, request, context):
        rule = POINT_RULES.get(request.reason)
        if not rule:
            await context.abort(grpc.StatusCode.INVALID_ARGUMENT, "적립할 수 없는 활동이에요.")
        amount, daily_cap = rule
        async with db.session() as s:
            start = datetime.combine(today(), datetime.min.time(), tzinfo=config.TZ)
            n_today = await s.scalar(select(func.count()).select_from(PointRow).where(
                PointRow.user_id == request.user_id, PointRow.reason == request.reason, PointRow.created_at >= start))
            awarded = 0
            if (n_today or 0) < daily_cap:
                s.add(PointRow(user_id=request.user_id, amount=amount, reason=request.reason, ref_id=request.ref_id))
                await s.commit()
                awarded = amount
            return await _point_balance(s, request.user_id, awarded)

    async def ListShop(self, request, context):
        async with db.session() as s:
            return await _shop_list(s, request.user_id)

    async def Purchase(self, request, context):
        item = SHOP_BY_ID.get(request.item_id)
        if not item:
            await context.abort(grpc.StatusCode.NOT_FOUND, "상점에 없는 아이템이에요.")
        item_id, name, kind, price, preview, desc = item
        async with db.session() as s:
            if await s.scalar(select(OwnedRow).where(OwnedRow.user_id == request.user_id, OwnedRow.item_id == item_id)):
                bal, _ = await _balance(s, request.user_id)
                return cpti_pb2.PurchaseReply(ok=False, message="이미 가지고 있는 아이템이에요.", balance=bal)
            bal, _ = await _balance(s, request.user_id)
            if bal < price:
                return cpti_pb2.PurchaseReply(ok=False, message=f"포인트가 {price - bal}P 부족해요.", balance=bal)
            s.add(PointRow(user_id=request.user_id, amount=-price, reason="purchase"))
            s.add(OwnedRow(user_id=request.user_id, item_id=item_id))
            await s.commit()
            bal, _ = await _balance(s, request.user_id)
            return cpti_pb2.PurchaseReply(ok=True, message=f"{name}을(를) 구매했어요.", balance=bal,
                                          item=cpti_pb2.ShopItem(id=item_id, name=name, kind=kind, price=price,
                                                                 preview=preview, description=desc, owned=True))

    async def Equip(self, request, context):
        item = SHOP_BY_ID.get(request.item_id)
        if not item:
            await context.abort(grpc.StatusCode.NOT_FOUND, "상점에 없는 아이템이에요.")
        kind = item[2]
        async with db.session() as s:
            owned = (await s.scalars(select(OwnedRow).where(OwnedRow.user_id == request.user_id))).all()
            target = next((o for o in owned if o.item_id == item[0]), None)
            if not target:
                await context.abort(grpc.StatusCode.FAILED_PRECONDITION, "먼저 아이템을 구매해 주세요.")
            turn_on = not target.equipped  # 장착된 걸 다시 누르면 해제
            for o in owned:
                if SHOP_BY_ID.get(o.item_id, (None, None, None))[2] == kind:
                    o.equipped = False
            target.equipped = turn_on
            await s.commit()
            equipped = {SHOP_BY_ID[o.item_id][2]: o.item_id for o in owned if o.equipped and o.item_id in SHOP_BY_ID}
            await clients.user().SetCosmetics(user_pb2.SetCosmeticsRequest(
                user_id=request.user_id, avatar_frame=equipped.get("frame", ""),
                theme=equipped.get("theme", ""), badge=equipped.get("badge", "")))
            return await _shop_list(s, request.user_id)


async def startup() -> None:
    await db.create_all(Base)
    if not config.DEMO_SEED:
        return
    uid = config.DEMO_USER_ID
    async with db.session() as s:
        if await s.scalar(select(func.count()).select_from(PointRow).where(PointRow.user_id == uid)):
            return
        base = utcnow() - timedelta(days=40)
        s.add(PointRow(user_id=uid, amount=100, reason="welcome", created_at=base))
        for i in range(30):
            reason = ["watch", "watch", "review", "recap"][i % 4]
            s.add(PointRow(user_id=uid, amount=POINT_RULES[reason][0], reason=reason, created_at=base + timedelta(days=i, hours=21)))
        s.add(PointRow(user_id=uid, amount=-100, reason="purchase", created_at=base + timedelta(days=10)))
        s.add(PointRow(user_id=uid, amount=-120, reason="purchase", created_at=base + timedelta(days=25)))
        s.add(OwnedRow(user_id=uid, item_id="frame-lavender", equipped=True))
        s.add(OwnedRow(user_id=uid, item_id="badge-streak", equipped=True))
        await s.commit()
        log.info("demo points/items seeded")


def register(server: grpc.aio.Server) -> None:
    cpti_pb2_grpc.add_CptiServiceServicer_to_server(CptiService(), server)


app = create_service_app("cpti", 50053, register, startup)
