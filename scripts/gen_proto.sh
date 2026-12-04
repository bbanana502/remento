#!/usr/bin/env bash
# proto/*.proto -> services/common/remento_common/pb/*_pb2(_grpc).py
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/services/common/remento_common/pb"
PY="${PYTHON:-$ROOT/.venv/bin/python}"
mkdir -p "$OUT"
"$PY" -m grpc_tools.protoc -I "$ROOT/proto" --python_out="$OUT" --pyi_out="$OUT" --grpc_python_out="$OUT" "$ROOT"/proto/*.proto
# 생성 코드의 절대 import를 패키지 상대 import로 바꾼다
for f in "$OUT"/*_pb2*.py "$OUT"/*_pb2.pyi; do
  sed -i.bak -E 's/^import ([a-z_]+_pb2)( as [A-Za-z0-9_]+)?$/from . import \1\2/' "$f" && rm -f "$f.bak"
done
touch "$OUT/__init__.py"
echo "generated -> $OUT"
