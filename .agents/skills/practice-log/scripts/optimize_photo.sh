#!/bin/bash
set -euo pipefail

if [[ $# -lt 2 ]]; then
  echo "사용법: bash optimize_photo.sh <원본이미지경로> <저장할경로.jpg>"
  exit 1
fi

SRC="$1"
DST="$2"

if [[ ! -f "$SRC" ]]; then
  echo "❌ 원본 파일을 찾을 수 없습니다: $SRC"
  exit 1
fi

mkdir -p "$(dirname "$DST")"
sips -Z 1280 -s format jpeg -s formatOptions 80 "$SRC" --out "$DST" >/dev/null
SIZE_KB=$(du -k "$DST" | cut -f1)
echo "✅ 사진 최적화 완료: $DST (${SIZE_KB}KB)"
