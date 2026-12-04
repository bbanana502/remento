"""Gateway Service — 클라이언트(웹 · 앱)의 모든 요청을 WebSocket(JSON)으로 받아 내부 서비스로 라우팅."""
import asyncio
import json
import logging

import grpc
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from remento_common import clients
from remento_common.pb import ai_pb2, common_pb2, recommendation_pb2

from .actions import ACTIONS, ApiError, Conn

log = logging.getLogger("remento.gateway")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s [%(name)s] %(message)s")

GRPC_CODE = {
    grpc.StatusCode.INVALID_ARGUMENT: "BAD_REQUEST",
    grpc.StatusCode.UNAUTHENTICATED: "UNAUTHENTICATED",
    grpc.StatusCode.NOT_FOUND: "NOT_FOUND",
    grpc.StatusCode.ALREADY_EXISTS: "ALREADY_EXISTS",
    grpc.StatusCode.FAILED_PRECONDITION: "FAILED_PRECONDITION",
    grpc.StatusCode.UNAVAILABLE: "UNAVAILABLE",
    grpc.StatusCode.DEADLINE_EXCEEDED: "UNAVAILABLE",
}

app = FastAPI(title="Remento Gateway")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.get("/health")
async def health() -> dict:
    """게이트웨이와 내부 서비스 5개 상태를 한 번에 확인."""
    checks = {
        "user": clients.user().GetProfile(common_pb2.UserId(user_id=0), timeout=2),
        "content": clients.content().ListCatalog(common_pb2.Empty(), timeout=2),
        "cpti": clients.cpti().GetPoints(common_pb2.UserId(user_id=0), timeout=2),
        "recommendation": clients.recommendation().Recommend(recommendation_pb2.RecommendRequest(user_id=0, limit=1), timeout=2),
        "ai": clients.ai().Summarize(ai_pb2.SummarizeRequest(text="상태 확인"), timeout=2),
    }
    out = {}
    for name, call in checks.items():
        try:
            await call
            out[name] = "ok"
        except grpc.aio.AioRpcError as e:
            # NOT_FOUND 등 정상 응답 에러는 서비스가 살아 있다는 뜻
            out[name] = "down" if e.code() in (grpc.StatusCode.UNAVAILABLE, grpc.StatusCode.DEADLINE_EXCEEDED) else "ok"
    return {"gateway": "ok", "services": out}


def error_payload(exc: Exception) -> dict:
    if isinstance(exc, ApiError):
        return {"code": exc.code, "message": exc.message}
    if isinstance(exc, grpc.aio.AioRpcError):
        code = GRPC_CODE.get(exc.code(), "INTERNAL")
        if code == "UNAVAILABLE":
            msg = "서버 일부가 잠시 응답하지 않아요. 잠시 후 다시 시도해 주세요."
        elif code == "INTERNAL":
            log.error("grpc error %s: %s", exc.code(), exc.details())
            msg = "서버에서 문제가 생겼어요."
        else:
            msg = exc.details() or "요청을 처리하지 못했어요."
        return {"code": code, "message": msg}
    log.exception("unhandled error", exc_info=exc)
    return {"code": "INTERNAL", "message": "서버에서 문제가 생겼어요."}


@app.websocket("/ws")
async def ws(websocket: WebSocket) -> None:
    await websocket.accept()
    lock = asyncio.Lock()

    async def send(obj: dict) -> None:
        async with lock:
            await websocket.send_text(json.dumps(obj, ensure_ascii=False))

    async def send_event(event: str, data: dict) -> None:
        await send({"event": event, "data": data})

    conn = Conn(send_event=send_event)
    tasks: set[asyncio.Task] = set()

    async def handle(msg: dict) -> None:
        rid = msg.get("id")
        name = msg.get("action", "")
        try:
            entry = ACTIONS.get(name)
            if not entry:
                raise ApiError("UNKNOWN_ACTION", f"알 수 없는 요청이에요: {name}")
            fn, needs_auth = entry
            token = msg.get("token")
            if needs_auth and token and not conn.user:
                await ACTIONS["auth.resume"][0](conn, {"token": token})
            if needs_auth and not conn.user:
                raise ApiError("UNAUTHENTICATED", "로그인이 필요해요.")
            payload = msg.get("payload") or {}
            if not isinstance(payload, dict):
                raise ApiError("BAD_REQUEST", "payload는 객체여야 해요.")
            data = await fn(conn, payload)
            await send({"id": rid, "ok": True, "data": data})
        except Exception as exc:  # noqa: BLE001 — 어떤 에러든 클라이언트에 응답은 보낸다
            try:
                await send({"id": rid, "ok": False, "error": error_payload(exc)})
            except Exception:  # 연결이 이미 끊긴 경우
                pass

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
                assert isinstance(msg, dict)
            except (json.JSONDecodeError, AssertionError):
                await send({"id": None, "ok": False, "error": {"code": "BAD_REQUEST", "message": "JSON 형식이 아니에요."}})
                continue
            t = asyncio.create_task(handle(msg))
            tasks.add(t)
            t.add_done_callback(tasks.discard)
    except WebSocketDisconnect:
        pass
    finally:
        for t in tasks:
            t.cancel()
