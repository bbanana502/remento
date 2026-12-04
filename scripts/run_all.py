"""Remento 서비스 6개를 한 번에 실행 (Docker 없이, SQLite로).

    .venv/bin/python scripts/run_all.py

Ctrl+C 를 누르면 전부 같이 꺼진다. 로그는 화면에 서비스 이름을 붙여 보여 준다.
"""
import os
import signal
import subprocess
import sys
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PY = sys.executable

# (이름, HTTP 포트, gRPC 포트) — 의존하는 서비스가 먼저 뜨도록 순서대로
SERVICES = [
    ("user", 8101, 50051),
    ("content", 8102, 50052),
    ("cpti", 8103, 50053),
    ("recommendation", 8104, 50054),
    ("ai", 8105, 50055),
    ("gateway", 8000, None),
]
COLORS = ["35", "36", "33", "32", "34", "95"]


def pump(name: str, color: str, proc: subprocess.Popen) -> None:
    for line in proc.stdout:  # type: ignore[union-attr]
        sys.stdout.write(f"\033[{color}m{name:>14}\033[0m | {line}")
        sys.stdout.flush()


def main() -> None:
    env = {**os.environ, "PYTHONPATH": str(ROOT / "services" / "common"), "PYTHONUNBUFFERED": "1"}
    procs = []
    for (name, http_port, grpc_port), color in zip(SERVICES, COLORS):
        e = dict(env)
        if grpc_port:
            e["GRPC_PORT"] = str(grpc_port)
        p = subprocess.Popen(
            [PY, "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", str(http_port)],
            cwd=ROOT / "services" / name, env=e, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
        )
        procs.append(p)
        threading.Thread(target=pump, args=(name, color, p), daemon=True).start()
        time.sleep(0.8)
    print("\n  Remento 실행 중 — 게이트웨이 ws://localhost:8000/ws  (상태: http://localhost:8000/health)")
    print("  데모 계정: demo@remento.app / remento1234   종료: Ctrl+C\n")

    def stop(*_):
        for p in procs:
            if p.poll() is None:
                p.terminate()
        for p in procs:
            try:
                p.wait(timeout=5)
            except subprocess.TimeoutExpired:
                p.kill()
        sys.exit(0)

    signal.signal(signal.SIGINT, stop)
    signal.signal(signal.SIGTERM, stop)
    while True:
        for (name, *_), p in zip(SERVICES, procs):
            if p.poll() is not None:
                print(f"\n  [{name}] 서비스가 종료됐어요 (코드 {p.returncode}). 전체를 멈춥니다.")
                stop()
        time.sleep(1)


if __name__ == "__main__":
    main()
