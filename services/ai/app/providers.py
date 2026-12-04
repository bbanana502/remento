"""AI 제공자.

지금은 LLM 키 없이 동작하는 MockProvider만 있다. 사용자가 쓴 감상록(마지막 감상 지점까지)만 모아서
요약 · 인물 관계도 · 사건 타임라인을 규칙 기반으로 만든다. 그래서 스포일러가 생길 수 없다.

나중에 실제 LLM을 붙일 때는 같은 메서드(recap, summarize)를 가진 클래스를 만들고
AI_PROVIDER 환경변수로 고르게 하면 된다. (외부 LLM API는 계획서상 REST로 호출)
"""
import os
import re
from collections import Counter

from remento_common.pb import ai_pb2, common_pb2

TYPE_LABEL = {"movie": "영화", "drama": "드라마", "webtoon": "웹툰", "book": "도서"}
PARTICLES = re.compile(r"(은|는|이|가|을|를|의|에|에게|와|과|도|로|으로|에서|까지|부터|이다|했다|한다|하고|하며)$")
STOP = {"그리고", "하지만", "그런데", "그래서", "이번", "정말", "너무", "다음", "이야기", "내용", "사람", "생각"}


def _josa_wa(name: str) -> str:
    """'서하와' / '도윤과' — 받침 유무에 맞는 조사."""
    if not name:
        return "와"
    code = ord(name[-1]) - 0xAC00
    return "과" if 0 <= code <= 11171 and code % 28 else "와"


def _sentences(text: str) -> list[str]:
    return [s.strip() for s in re.split(r"(?<=[.!?。])\s+|\n+", text) if len(s.strip()) > 4]


def _keywords(texts: list[str], extra: list[str], n: int = 8) -> list[str]:
    cnt = Counter()
    for t in texts:
        for w in re.findall(r"[가-힣A-Za-z]{2,}", t):
            w = PARTICLES.sub("", w)
            if len(w) >= 2 and w not in STOP:
                cnt[w] += 1
    out = []
    for w in extra + [w for w, _ in cnt.most_common(30)]:
        if w and w not in out:
            out.append(w)
    return out[:n]


class MockProvider:
    name = "mock"

    def recap(self, source, pasted_text: str) -> ai_pb2.RecapReply:
        entry, pos = source.entry, source.position
        item, unit = entry.item, entry.item.unit_label
        reviews = list(source.reviews)

        chars: dict[str, common_pb2.Character] = {}
        rels: dict[tuple[str, str], common_pb2.Relation] = {}
        events: dict[tuple[int, str], common_pb2.StoryEvent] = {}
        texts = []
        for r in reviews:  # position 오름차순 → 나중 기록이 앞 기록을 덮어씀
            for c in r.characters:
                prev = chars.get(c.name)
                chars[c.name] = common_pb2.Character(name=c.name, role=c.role or (prev.role if prev else ""),
                                                     note=c.note or (prev.note if prev else ""))
            for x in r.relations:
                a, b = getattr(x, "from"), x.to
                key = (a, b) if (b, a) not in rels else (b, a)
                rels[key] = common_pb2.Relation(**{"from": a, "to": b, "label": x.label, "kind": x.kind})
            for ev in r.events:
                if ev.position <= pos:
                    events[(ev.position, ev.title)] = ev
            texts.append(r.review_text)
        timeline = sorted(events.values(), key=lambda e: (e.position, e.title))

        notice = f"{pos + 1}{unit}부터의 내용은 포함되지 않았어요." if item.total_units > pos else "완결까지 감상한 기록을 바탕으로 정리했어요."
        if timeline:
            lead = f"{item.title}의 {pos}{unit}까지 이야기를 감상록 {len(reviews)}개로 정리했어요."
            body = " ".join(f"{e.detail}" for e in timeline[-6:])
            summary = f"{lead} {body}"
        elif pasted_text.strip():
            summary = " ".join(_sentences(pasted_text)[:4])
        else:
            summary = (f"아직 {pos}{unit}까지의 감상록이 없어서 작품 소개로 대신했어요. {item.synopsis} "
                       "감상록에 인물과 사건을 적어 두면 다음 복기부터 관계도와 타임라인이 채워져요.")

        must = []
        for e in timeline[-3:]:
            must.append(f"{e.position}{unit} · {e.title}: {e.detail}")
        for x in list(rels.values())[-2:]:
            a = getattr(x, "from")
            must.append(f"{a}{_josa_wa(a)} {x.to}의 관계: {x.label}")

        if pasted_text.strip():
            texts.append(pasted_text)
            if not timeline:
                for i, s in enumerate(_sentences(pasted_text)[:5]):
                    timeline.append(common_pb2.StoryEvent(position=pos, title=f"붙여 넣은 내용 {i + 1}", detail=s))

        keywords = _keywords([e.title + " " + e.detail for e in timeline] + texts,
                             list(chars)[:4] + list(item.genres))
        return ai_pb2.RecapReply(
            title=item.title, item_type=item.type, position=pos, unit_label=unit, spoiler_notice=notice,
            summary=summary, must_know=must, characters=list(chars.values()), relations=list(rels.values()),
            timeline=timeline, keywords=keywords, provider=self.name, source_count=len(reviews),
            next_position=min(pos + 1, item.total_units) if item.total_units else pos + 1,
        )

    def summarize(self, text: str, title: str) -> ai_pb2.SummaryReply:
        sents = _sentences(text)
        names = Counter(w for w in re.findall(r"[가-힣]{2,3}(?=[은는이가을를의와과에게]\s)", text))
        chars = [common_pb2.Character(name=n, role="등장인물") for n, c in names.most_common(6) if c >= 2]
        return ai_pb2.SummaryReply(
            summary=" ".join(sents[:3]) if sents else text[:200],
            characters=chars,
            keywords=_keywords([text], [title] if title else []),
            events=[common_pb2.StoryEvent(position=0, title=s[:20], detail=s) for s in sents[:5]],
            provider=self.name,
        )


def get_provider():
    name = os.getenv("AI_PROVIDER", "mock")
    if name != "mock":
        raise RuntimeError(f"AI_PROVIDER={name} 는 아직 연결되지 않았어요. 지금은 mock만 지원해요.")
    return MockProvider()
