"""Content Service — 카탈로그 · 서재(감상 기록) · 감상록 · 감상 습관(잔디) · 통계."""
from collections import Counter
from datetime import timedelta

import grpc
from sqlalchemy import func, or_, select

from remento_common.db import Database
from remento_common.pb import common_pb2, content_pb2, content_pb2_grpc
from remento_common.runtime import create_service_app
from remento_common.timeutil import iso, local_date, local_hour, today, utcnow

from .models import ActivityRow, Base, CatalogRow, LibraryRow, ReviewRow
from .seed import seed

db = Database("content")
VALID_KINDS = {"ally", "rival", "love", "family", "etc"}


def item_pb(c: CatalogRow) -> common_pb2.CatalogItem:
    return common_pb2.CatalogItem(
        id=c.id, title=c.title, type=c.type, genres=list(c.genres or []), creator=c.creator, year=c.year,
        total_units=c.total_units, unit_label=c.unit_label, synopsis=c.synopsis, world=c.world,
        cover_color=c.cover_color, format=c.format,
    )


def entry_pb(e: LibraryRow, review_count: int = 0) -> content_pb2.LibraryEntry:
    days = (today() - local_date(e.last_activity_at)).days
    return content_pb2.LibraryEntry(
        id=e.id, user_id=e.user_id, item=item_pb(e.item), position=e.position, status=e.status,
        started_at=iso(e.started_at), last_activity_at=iso(e.last_activity_at),
        days_since_last=max(days, 0), review_count=review_count,
    )


def review_pb(r: ReviewRow) -> content_pb2.Review:
    item = r.entry.item
    return content_pb2.Review(
        id=r.id, entry_id=r.entry_id, user_id=r.user_id, position=r.position,
        characters=[common_pb2.Character(**c) for c in r.characters or []],
        relations=[common_pb2.Relation(**{**x, "from": x.get("from", "")}) for x in r.relations or []],
        events=[common_pb2.StoryEvent(**ev) for ev in r.events or []],
        review_text=r.review_text, rating=r.rating, focus=r.focus, created_at=iso(r.created_at),
        item_title=item.title, item_type=item.type, unit_label=item.unit_label,
    )


async def _review_counts(s, entry_ids: list[int]) -> dict[int, int]:
    if not entry_ids:
        return {}
    rows = await s.execute(select(ReviewRow.entry_id, func.count()).where(ReviewRow.entry_id.in_(entry_ids)).group_by(ReviewRow.entry_id))
    return dict(rows.all())


async def _own_entry(s, context, user_id: int, entry_id: int) -> LibraryRow:
    e = await s.get(LibraryRow, entry_id)
    if not e or e.user_id != user_id:
        await context.abort(grpc.StatusCode.NOT_FOUND, "서재에서 작품을 찾을 수 없어요.")
    return e


def _clean(text: str, limit: int) -> str:
    return (text or "").strip()[:limit]


class ContentService(content_pb2_grpc.ContentServiceServicer):
    # ---------- 카탈로그 ----------
    async def SearchCatalog(self, request, context):
        q = select(CatalogRow)
        if request.query.strip():
            like = f"%{request.query.strip()}%"
            q = q.where(or_(CatalogRow.title.ilike(like), CatalogRow.creator.ilike(like)))
        if request.type:
            q = q.where(CatalogRow.type == request.type)
        async with db.session() as s:
            rows = (await s.scalars(q.order_by(CatalogRow.title).limit(50))).all()
        return content_pb2.CatalogList(items=[item_pb(c) for c in rows])

    async def ListCatalog(self, request, context):
        async with db.session() as s:
            rows = (await s.scalars(select(CatalogRow).order_by(CatalogRow.id))).all()
        return content_pb2.CatalogList(items=[item_pb(c) for c in rows])

    async def GetCatalogItem(self, request, context):
        async with db.session() as s:
            c = await s.get(CatalogRow, request.id)
        if not c:
            await context.abort(grpc.StatusCode.NOT_FOUND, "작품을 찾을 수 없어요.")
        return item_pb(c)

    # ---------- 서재 ----------
    async def AddToLibrary(self, request, context):
        async with db.session() as s:
            c = await s.get(CatalogRow, request.catalog_id)
            if not c:
                await context.abort(grpc.StatusCode.NOT_FOUND, "작품을 찾을 수 없어요.")
            exists = await s.scalar(select(LibraryRow).where(LibraryRow.user_id == request.user_id, LibraryRow.catalog_id == c.id))
            if exists:
                await context.abort(grpc.StatusCode.ALREADY_EXISTS, "이미 서재에 있는 작품이에요.")
            e = LibraryRow(user_id=request.user_id, catalog_id=c.id, position=0, status="watching")
            s.add(e)
            await s.commit()
            await s.refresh(e, attribute_names=["item"])
            return entry_pb(e)

    async def ListLibrary(self, request, context):
        async with db.session() as s:
            rows = (await s.scalars(select(LibraryRow).where(LibraryRow.user_id == request.user_id)
                                    .order_by(LibraryRow.last_activity_at.desc()))).unique().all()
            counts = await _review_counts(s, [e.id for e in rows])
        return content_pb2.LibraryList(entries=[entry_pb(e, counts.get(e.id, 0)) for e in rows])

    async def GetLibraryEntry(self, request, context):
        async with db.session() as s:
            e = await _own_entry(s, context, request.user_id, request.entry_id)
            counts = await _review_counts(s, [e.id])
        return entry_pb(e, counts.get(e.id, 0))

    async def UpdateProgress(self, request, context):
        if request.position < 0 or request.minutes < 0:
            await context.abort(grpc.StatusCode.INVALID_ARGUMENT, "진행 위치와 시간은 0 이상이어야 해요.")
        async with db.session() as s:
            e = await _own_entry(s, context, request.user_id, request.entry_id)
            total = e.item.total_units
            e.position = min(request.position, total) if total else request.position
            e.status = "done" if total and e.position >= total else "watching"
            e.last_activity_at = utcnow()
            s.add(ActivityRow(user_id=request.user_id, kind="watch", entry_id=e.id, minutes=min(request.minutes, 1440)))
            await s.commit()
            counts = await _review_counts(s, [e.id])
            return entry_pb(e, counts.get(e.id, 0))

    # ---------- 감상록 ----------
    async def CreateReview(self, request, context):
        if not request.review_text.strip() and not request.events and not request.characters:
            await context.abort(grpc.StatusCode.INVALID_ARGUMENT, "감상평이나 인물 · 사건 중 하나는 적어 주세요.")
        if request.rating and not 1 <= request.rating <= 5:
            await context.abort(grpc.StatusCode.INVALID_ARGUMENT, "별점은 1~5 사이로 골라 주세요.")
        async with db.session() as s:
            e = await _own_entry(s, context, request.user_id, request.entry_id)
            pos = request.position or e.position
            if e.item.total_units:
                pos = min(pos, e.item.total_units)
            chars = [{"name": _clean(c.name, 30), "role": _clean(c.role, 40), "note": _clean(c.note, 120)}
                     for c in request.characters if c.name.strip()]
            rels = [{"from": _clean(getattr(r, "from"), 30), "to": _clean(r.to, 30), "label": _clean(r.label, 30),
                     "kind": r.kind if r.kind in VALID_KINDS else "etc"}
                    for r in request.relations if getattr(r, "from").strip() and r.to.strip()]
            events = [{"position": min(ev.position or pos, pos), "title": _clean(ev.title, 60), "detail": _clean(ev.detail, 300)}
                      for ev in request.events if ev.title.strip()]
            r = ReviewRow(user_id=request.user_id, entry_id=e.id, position=pos, characters=chars, relations=rels,
                          events=events, review_text=_clean(request.review_text, 2000), rating=request.rating,
                          focus=request.focus if request.focus in ("story", "visual") else "story")
            s.add(r)
            if pos > e.position:
                e.position = pos
                if e.item.total_units and pos >= e.item.total_units:
                    e.status = "done"
            e.last_activity_at = utcnow()
            s.add(ActivityRow(user_id=request.user_id, kind="review", entry_id=e.id))
            await s.commit()
            await s.refresh(r, attribute_names=["entry"])
            return review_pb(r)

    async def ListReviews(self, request, context):
        q = select(ReviewRow).where(ReviewRow.user_id == request.user_id)
        if request.entry_id:
            q = q.where(ReviewRow.entry_id == request.entry_id)
        q = q.order_by(ReviewRow.created_at.desc()).limit(request.limit or 50)
        async with db.session() as s:
            rows = (await s.scalars(q)).unique().all()
        return content_pb2.ReviewList(reviews=[review_pb(r) for r in rows])

    async def GetRecapSource(self, request, context):
        async with db.session() as s:
            e = await _own_entry(s, context, request.user_id, request.entry_id)
            pos = request.position or e.position
            rows = (await s.scalars(select(ReviewRow).where(ReviewRow.entry_id == e.id, ReviewRow.position <= pos)
                                    .order_by(ReviewRow.position, ReviewRow.created_at))).unique().all()
            counts = await _review_counts(s, [e.id])
        reviews = []
        for r in rows:
            pb = review_pb(r)
            # 감상록 안의 사건도 복기 지점 이후 것은 빼서 스포일러를 막는다
            safe = [ev for ev in pb.events if ev.position <= pos]
            del pb.events[:]
            pb.events.extend(safe)
            reviews.append(pb)
        return content_pb2.RecapSource(entry=entry_pb(e, counts.get(e.id, 0)), position=pos, reviews=reviews)

    # ---------- 활동 · 통계 ----------
    async def RecordActivity(self, request, context):
        if request.kind not in ("watch", "review", "recap"):
            await context.abort(grpc.StatusCode.INVALID_ARGUMENT, "알 수 없는 활동 종류예요.")
        async with db.session() as s:
            s.add(ActivityRow(user_id=request.user_id, kind=request.kind, entry_id=request.entry_id, minutes=request.minutes))
            if request.entry_id:
                e = await s.get(LibraryRow, request.entry_id)
                if e and e.user_id == request.user_id:
                    e.last_activity_at = utcnow()
            await s.commit()
        return common_pb2.Ack(ok=True)

    async def GetActivity(self, request, context):
        days = min(max(request.days or 182, 7), 400)
        start = today() - timedelta(days=days - 1)
        async with db.session() as s:
            rows = (await s.execute(select(ActivityRow.kind, ActivityRow.created_at).where(ActivityRow.user_id == request.user_id))).all()
        per_day: dict = {}
        for kind, created in rows:
            d = local_date(created)
            bucket = per_day.setdefault(d, Counter())
            bucket[kind] += 1
        out = []
        for i in range(days):
            d = start + timedelta(days=i)
            b = per_day.get(d, Counter())
            out.append(content_pb2.DayCount(date=d.isoformat(), count=sum(b.values()),
                                            watch=b["watch"], review=b["review"], recap=b["recap"]))
        # 연속 기록: 오늘 활동이 아직 없으면 어제부터 센다
        active = set(per_day)
        cur, d = 0, today()
        if d not in active:
            d -= timedelta(days=1)
        while d in active:
            cur += 1
            d -= timedelta(days=1)
        longest, run, prev = 0, 0, None
        for d in sorted(active):
            run = run + 1 if prev and (d - prev).days == 1 else 1
            longest, prev = max(longest, run), d
        week = sum(sum(per_day.get(today() - timedelta(days=i), Counter()).values()) for i in range(7))
        return content_pb2.ActivitySummary(days=out, current_streak=cur, longest_streak=longest,
                                           total=len(rows), this_week=week)

    async def GetStats(self, request, context):
        async with db.session() as s:
            entries = (await s.scalars(select(LibraryRow).where(LibraryRow.user_id == request.user_id))).unique().all()
            focus = (await s.execute(select(ReviewRow.focus, func.count()).where(ReviewRow.user_id == request.user_id)
                                     .group_by(ReviewRow.focus))).all()
            acts = (await s.execute(select(ActivityRow.created_at, ActivityRow.minutes).where(ActivityRow.user_id == request.user_id))).all()
        types, genres, formats, worlds = Counter(), Counter(), Counter(), Counter()
        for e in entries:
            types[e.item.type] += 1
            formats[e.item.format] += 1
            worlds[e.item.world] += 1
            for g in e.item.genres or []:
                genres[g] += 1
        hours = [0] * 24
        for created, _ in acts:
            hours[local_hour(created)] += 1

        def kc(counter: Counter):
            return [content_pb2.KeyCount(key=k, count=v) for k, v in counter.most_common()]

        return content_pb2.ContentStats(
            type_counts=kc(types), genre_counts=kc(genres), format_counts=kc(formats), world_counts=kc(worlds),
            focus_counts=[content_pb2.KeyCount(key=k, count=v) for k, v in focus], hour_histogram=hours,
            total_minutes=sum(m for _, m in acts), review_count=sum(v for _, v in focus),
            library_count=len(entries), done_count=sum(1 for e in entries if e.status == "done"),
            seen_catalog_ids=[e.catalog_id for e in entries],
        )


async def startup() -> None:
    await db.create_all(Base)
    await seed(db)


def register(server: grpc.aio.Server) -> None:
    content_pb2_grpc.add_ContentServiceServicer_to_server(ContentService(), server)


app = create_service_app("content", 50052, register, startup)
