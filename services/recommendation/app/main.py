"""Recommendation Service — 감상한 작품의 장르 데이터와 CPTI 유형을 비교 · 분석해 취향에 맞는 콘텐츠 추천.

점수(0~100) = 장르 유사도 50 + CPTI 적합도 35 + 선호 매체 15
"""
import asyncio
from collections import Counter

import grpc

from remento_common import clients
from remento_common.pb import common_pb2, recommendation_pb2, recommendation_pb2_grpc
from remento_common.runtime import create_service_app

DRAMA_GENRES = {"로맨스", "휴먼", "드라마", "힐링", "성장", "일상", "뮤지컬", "고전", "법정"}
TYPE_LABEL = {"movie": "영화", "drama": "드라마", "webtoon": "웹툰", "book": "도서"}


def score_item(item, genre_w: Counter, type_w: Counter, code: str) -> tuple[int, list[str]]:
    reasons = []
    g_total = sum(genre_w.values()) or 1
    overlap = [g for g in item.genres if genre_w.get(g)]
    genre_score = min(1.0, sum(genre_w[g] for g in overlap) / g_total * 2) * 50
    if overlap:
        reasons.append(f"자주 본 '{overlap[0]}' 장르와 비슷해요")

    fit = 0
    if code:
        want_text = code[0] == "T"
        if (item.format == "text") == want_text:
            fit += 1
            reasons.append("글 중심(T) 취향에 맞아요" if want_text else "영상 중심(V) 취향에 맞아요")
        is_drama = any(g in DRAMA_GENRES for g in item.genres)
        if is_drama == (code[1] == "D"):
            fit += 1
        if (item.world == "series") == (code[2] == "C"):
            fit += 1
            reasons.append("긴 세계관을 즐기는 성향(C)과 맞아요" if code[2] == "C" else "한 편으로 완결되는 이야기(S)예요")
    cpti_score = fit / 3 * 35

    t_total = sum(type_w.values()) or 1
    type_score = type_w.get(item.type, 0) / t_total * 15
    score = round(genre_score + cpti_score + type_score)
    if not reasons:
        reasons.append(f"새로운 {TYPE_LABEL.get(item.type, '작품')}에 도전해 보세요")
    return min(score, 100), reasons[:2]


class RecommendationService(recommendation_pb2_grpc.RecommendationServiceServicer):
    async def Recommend(self, request, context):
        uid = common_pb2.UserId(user_id=request.user_id)
        # 서로 의존하지 않는 호출 3개를 동시에 보낸다
        stats, catalog, cpti = await asyncio.gather(
            clients.content().GetStats(uid),
            clients.content().ListCatalog(common_pb2.Empty()),
            clients.cpti().Analyze(uid),
            return_exceptions=True,
        )
        for r in (stats, catalog):
            if isinstance(r, BaseException):
                raise r
        code = "" if isinstance(cpti, BaseException) else cpti.code  # CPTI가 안 돼도 장르 기반 추천은 계속
        genre_w = Counter({kc.key: kc.count for kc in stats.genre_counts})
        type_w = Counter({kc.key: kc.count for kc in stats.type_counts})
        seen = set(stats.seen_catalog_ids)

        results = []
        for item in catalog.items:
            if item.id in seen or (request.type and item.type != request.type):
                continue
            score, reasons = score_item(item, genre_w, type_w, code)
            results.append(recommendation_pb2.Recommendation(item=item, score=score, reason=" · ".join(reasons)))
        results.sort(key=lambda r: (-r.score, r.item.id))
        return recommendation_pb2.RecommendList(
            items=results[: request.limit or 10], cpti_code=code,
            top_genres=[g for g, _ in genre_w.most_common(3)],
        )


def register(server: grpc.aio.Server) -> None:
    recommendation_pb2_grpc.add_RecommendationServiceServicer_to_server(RecommendationService(), server)


app = create_service_app("recommendation", 50054, register)
