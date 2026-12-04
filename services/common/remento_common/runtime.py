"""각 서비스 = FastAPI 앱(헬스 체크) + 같은 프로세스에서 도는 gRPC 서버."""
import logging
from contextlib import asynccontextmanager
from typing import Awaitable, Callable

import grpc
from fastapi import FastAPI

from .config import grpc_listen_port

log = logging.getLogger("remento")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s [%(name)s] %(message)s")


def create_service_app(
    name: str,
    default_grpc_port: int,
    register: Callable[[grpc.aio.Server], None],
    startup: Callable[[], Awaitable[None]] | None = None,
) -> FastAPI:
    port = grpc_listen_port(default_grpc_port)
    state: dict = {}

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if startup:
            await startup()
        server = grpc.aio.server()
        register(server)
        server.add_insecure_port(f"[::]:{port}")
        await server.start()
        state["server"] = server
        log.info("%s gRPC listening on :%s", name, port)
        yield
        await server.stop(grace=2)

    app = FastAPI(title=f"Remento {name} service", lifespan=lifespan)

    @app.get("/health")
    async def health() -> dict:
        return {"service": name, "status": "ok", "grpc_port": port}

    return app
