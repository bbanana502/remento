"""AI Service — 스포일러 없는 복기(요약 · 인물 관계도 · 사건 타임라인), 페이지 내용 요약."""
import grpc

from remento_common import clients
from remento_common.pb import ai_pb2_grpc, content_pb2
from remento_common.runtime import create_service_app

from .providers import get_provider

provider = get_provider()


class AiService(ai_pb2_grpc.AiServiceServicer):
    async def Recap(self, request, context):
        # 마지막 감상 지점까지의 감상록만 Content Service에서 받아 온다
        try:
            source = await clients.content().GetRecapSource(content_pb2.RecapSourceRequest(
                user_id=request.user_id, entry_id=request.entry_id, position=request.position))
        except grpc.aio.AioRpcError as e:
            await context.abort(e.code(), e.details() or "콘텐츠 정보를 불러오지 못했어요.")
        return provider.recap(source, request.pasted_text[:8000])

    async def Summarize(self, request, context):
        if not request.text.strip():
            await context.abort(grpc.StatusCode.INVALID_ARGUMENT, "요약할 내용을 넣어 주세요.")
        return provider.summarize(request.text[:8000], request.title)


def register(server: grpc.aio.Server) -> None:
    ai_pb2_grpc.add_AiServiceServicer_to_server(AiService(), server)


app = create_service_app("ai", 50055, register)
