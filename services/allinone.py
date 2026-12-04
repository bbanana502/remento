"""배포용 올인원 실행 파일 (Render 무료 플랜처럼 메모리가 작은 곳에서 사용).

서비스 코드(user / content / cpti / recommendation / ai / gateway)는 그대로 두고,
gRPC 서버 하나에 서비스 5개를 모두 등록한 뒤 게이트웨이와 같은 프로세스에서 돌린다.
게이트웨이 → 각 서비스 호출은 여전히 gRPC(localhost)로 오간다.

    PORT=8000 python services/allinone.py
"""
import importlib.util
import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path

HERE = Path(__file__).resolve().parent
INTERNAL = os.getenv("INTERNAL_GRPC_PORT", "50050")
for key in ("USER_GRPC", "CONTENT_GRPC", "CPTI_GRPC", "RECOMMENDATION_GRPC", "AI_GRPC"):
    os.environ.setdefault(key, f"localhost:{INTERNAL}")
sys.path.insert(0, str(HERE / "common"))

import grpc  # noqa: E402
import uvicorn  # noqa: E402

from remento_common.runtime import log  # noqa: E402


def load(name: str):
    """services/<name>/app 패키지를 svc_<name> 이라는 이름으로 불러온다 (모두 이름이 app이라 겹치지 않게)."""
    pkg = f"svc_{name}"
    spec = importlib.util.spec_from_file_location(pkg, HERE / name / "app" / "__init__.py",
                                                  submodule_search_locations=[str(HERE / name / "app")])
    module = importlib.util.module_from_spec(spec)
    sys.modules[pkg] = module
    spec.loader.exec_module(module)
    return importlib.import_module(f"{pkg}.main")


SERVICES = [load(n) for n in ("user", "content", "cpti", "recommendation", "ai")]
gateway = load("gateway")
app = gateway.app


@asynccontextmanager
async def lifespan(_app):
    for svc in SERVICES:
        if getattr(svc, "startup", None):
            await svc.startup()
    server = grpc.aio.server()
    for svc in SERVICES:
        svc.register(server)
    server.add_insecure_port(f"127.0.0.1:{INTERNAL}")
    await server.start()
    log.info("all-in-one: 5 services on gRPC 127.0.0.1:%s, gateway on :%s", INTERNAL, os.getenv("PORT", "8000"))
    yield
    await server.stop(grace=2)


app.router.lifespan_context = lifespan

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8000")), proxy_headers=True, forwarded_allow_ips="*")
