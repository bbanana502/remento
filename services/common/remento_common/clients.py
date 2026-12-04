"""서비스 간 gRPC 클라이언트 (채널은 프로세스당 하나씩 재사용)."""
import grpc

from .config import GRPC_ADDR
from .pb import (
    ai_pb2_grpc,
    content_pb2_grpc,
    cpti_pb2_grpc,
    recommendation_pb2_grpc,
    user_pb2_grpc,
)

_channels: dict[str, grpc.aio.Channel] = {}


def _channel(name: str) -> grpc.aio.Channel:
    ch = _channels.get(name)
    if ch is None:
        ch = grpc.aio.insecure_channel(GRPC_ADDR[name])
        _channels[name] = ch
    return ch


def user() -> user_pb2_grpc.UserServiceStub:
    return user_pb2_grpc.UserServiceStub(_channel("user"))


def content() -> content_pb2_grpc.ContentServiceStub:
    return content_pb2_grpc.ContentServiceStub(_channel("content"))


def cpti() -> cpti_pb2_grpc.CptiServiceStub:
    return cpti_pb2_grpc.CptiServiceStub(_channel("cpti"))


def recommendation() -> recommendation_pb2_grpc.RecommendationServiceStub:
    return recommendation_pb2_grpc.RecommendationServiceStub(_channel("recommendation"))


def ai() -> ai_pb2_grpc.AiServiceStub:
    return ai_pb2_grpc.AiServiceStub(_channel("ai"))
