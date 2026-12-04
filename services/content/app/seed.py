"""카탈로그 + 데모 계정(user_id=1) 데이터 시드."""
import random
from datetime import timedelta

from sqlalchemy import func, select

from remento_common import config
from remento_common.config import TZ
from remento_common.runtime import log
from remento_common.timeutil import today

from .catalog import CATALOG, FORMAT, UNIT_LABEL
from .models import ActivityRow, CatalogRow, LibraryRow, ReviewRow


def C(name, role, note=""):
    return {"name": name, "role": role, "note": note}


def R(a, b, label, kind):
    return {"from": a, "to": b, "label": label, "kind": kind}


def E(pos, title, detail):
    return {"position": pos, "title": title, "detail": detail}


# 가상 예시 작품 "달빛 여관" 감상록 (10화까지)
MOONLIGHT_REVIEWS = [
    (2, [C("서하", "달빛 여관 주인", "천 년째 여관을 지키는 존재"), C("도윤", "여관 지배인", "응급의학과 의사")],
     [R("서하", "도윤", "1년 계약", "ally")],
     [E(1, "보름달 밤의 여관", "야간 근무를 마친 도윤이 보름달 아래에서만 보이는 여관을 발견한다."),
      E(2, "지배인 계약", "도윤이 빚을 갚는 조건으로 서하와 1년짜리 지배인 계약을 맺는다.")],
     "분위기가 정말 좋다. 서하가 왜 천 년이나 여관을 지키는지 궁금해짐.", 4, "visual"),
    (4, [C("마루", "여관 직원", "서하의 오른팔"), C("은솔", "도윤의 동생", "고등학생")],
     [R("서하", "마루", "주인과 조력자", "ally"), R("도윤", "은솔", "남매", "family")],
     [E(3, "첫 손님", "시험을 망친 수험생 영혼의 미련을 풀어 주며 도윤이 여관 일을 배운다."),
      E(4, "보이는 아이", "은솔도 영혼을 볼 수 있다는 사실이 드러나고 여관에 드나들기 시작한다.")],
     "에피소드식 손님 이야기가 따뜻하다. 은솔 캐릭터 귀엽다.", 4, "story"),
    (6, [C("강현", "부동산 사업가", "여관 부지를 사겠다고 찾아온 인물")],
     [R("강현", "서하", "여관을 노림", "rival")],
     [E(5, "수상한 사업가", "강현이 여관 부지를 사겠다며 서하를 찾아와 압박한다."),
      E(6, "달빛 비녀", "서하의 방에서 천 년 전 약속의 흔적인 달빛 비녀가 발견된다.")],
     "강현이 단순한 사업가가 아닌 것 같다. 비녀가 핵심 떡밥인 듯.", 5, "story"),
    (8, [C("마루", "여관 직원", "서하에게 빚진 여우 정령"), C("강현", "저승 쪽 인물", "서하를 데려가려 함")],
     [R("도윤", "강현", "경계", "rival"), R("서하", "도윤", "신뢰", "ally")],
     [E(7, "마루의 정체", "마루가 오래전 서하에게 목숨을 빚진 여우 정령이라는 사실이 밝혀진다."),
      E(8, "강현의 정체", "강현이 저승 쪽 인물이며 여관이 닫히면 서하를 데려가려 한다는 것이 드러난다.")],
     "반전 두 개가 연달아 나와서 몰입감 최고. 서하와 도윤 사이가 확실히 가까워졌다.", 5, "story"),
    (10, [C("연화", "수수께끼의 손님", "천 년 전 서하의 친구")],
     [R("연화", "서하", "천 년 전 인연", "etc")],
     [E(9, "도윤의 선택", "여관의 위험을 알게 된 도윤이 계약을 연장하고 남기로 결심한다."),
      E(10, "연화의 등장", "천 년 전 서하의 친구였던 연화가 손님으로 나타나며 새로운 전개를 예고한다.")],
     "엔딩에 연화 등장해서 소름. 다음 화부터 과거 이야기가 본격적으로 나올 듯.", 5, "story"),
]

DEMO_LIBRARY = [
    # (title, position, status, days_ago_last)
    ("달빛 여관", 10, "watching", 23),
    ("나 혼자만 레벨업", 120, "watching", 1),
    ("미드나잇 라이브러리", 180, "watching", 4),
    ("인터스텔라", 169, "done", 30),
    ("비밀의 숲", 16, "done", 50),
    ("아몬드", 264, "done", 70),
]


async def seed(db) -> None:
    async with db.session() as s:
        if not await s.scalar(select(func.count()).select_from(CatalogRow)):
            for title, typ, genres, creator, year, total, world, color, synopsis in CATALOG:
                s.add(CatalogRow(
                    title=title, type=typ, genres=genres, creator=creator, year=year, total_units=total,
                    unit_label=UNIT_LABEL[typ], synopsis=synopsis, world=world, cover_color=color, format=FORMAT[typ],
                ))
            await s.commit()
            log.info("catalog seeded (%d items)", len(CATALOG))

        uid = config.DEMO_USER_ID
        if not config.DEMO_SEED or await s.scalar(select(func.count()).select_from(LibraryRow).where(LibraryRow.user_id == uid)):
            return

        from datetime import datetime, time
        def at(days_ago: int, hour: int, minute: int = 0):
            d = today() - timedelta(days=days_ago)
            return datetime.combine(d, time(hour, minute), tzinfo=TZ)

        by_title = {c.title: c for c in (await s.scalars(select(CatalogRow))).all()}
        entries = {}
        for title, pos, status, ago in DEMO_LIBRARY:
            e = LibraryRow(user_id=uid, catalog_id=by_title[title].id, position=pos, status=status,
                           started_at=at(ago + 20, 20), last_activity_at=at(ago, 22, 10))
            s.add(e)
            entries[title] = e
        await s.flush()

        moon = entries["달빛 여관"]
        for i, (pos, chars, rels, events, text, rating, focus) in enumerate(MOONLIGHT_REVIEWS):
            s.add(ReviewRow(user_id=uid, entry_id=moon.id, position=pos, characters=chars, relations=rels,
                            events=events, review_text=text, rating=rating, focus=focus,
                            created_at=at(23 + (len(MOONLIGHT_REVIEWS) - 1 - i) * 3, 23)))
        s.add(ReviewRow(user_id=uid, entry_id=entries["인터스텔라"].id, position=169,
                        characters=[C("쿠퍼", "파일럿"), C("머피", "쿠퍼의 딸")],
                        relations=[R("쿠퍼", "머피", "부녀", "family")],
                        events=[E(169, "약속", "쿠퍼가 딸 머피와의 약속을 지키기 위해 돌아오려 한다.")],
                        review_text="영상미와 음악이 압도적. 다시 봐도 좋을 영화.", rating=5, focus="visual",
                        created_at=at(30, 23, 30)))
        s.add(ReviewRow(user_id=uid, entry_id=entries["나 혼자만 레벨업"].id, position=110,
                        characters=[C("성진우", "헌터", "혼자만 레벨업하는 플레이어")], relations=[],
                        events=[E(110, "직업 전직", "성진우가 전직 퀘스트를 마치고 새로운 힘을 얻는다.")],
                        review_text="전투 연출이 시원시원하다.", rating=4, focus="visual", created_at=at(9, 22)))

        # 최근 12주 활동 (저녁 시간대 위주, 매일은 아니게)
        rng = random.Random(42)
        titles = ["나 혼자만 레벨업", "미드나잇 라이브러리", "달빛 여관", "인터스텔라"]
        for ago in range(0, 84):
            if ago > 0 and rng.random() < 0.28:
                continue
            for _ in range(rng.choice([1, 1, 2, 3])):
                t = rng.choice(titles)
                s.add(ActivityRow(user_id=uid, kind=rng.choice(["watch", "watch", "watch", "review", "recap"]),
                                  entry_id=entries[t].id, minutes=rng.choice([15, 25, 40, 60]),
                                  created_at=at(ago, rng.choice([7, 12, 19, 21, 22, 22, 23]), rng.randint(0, 59))))
        # 최근 14일은 연속으로
        for ago in range(0, 14):
            s.add(ActivityRow(user_id=uid, kind="watch", entry_id=entries["나 혼자만 레벨업"].id, minutes=20,
                              created_at=at(ago, 22, 30)))
        await s.commit()
        log.info("demo library/reviews/activities seeded for user %s", uid)
