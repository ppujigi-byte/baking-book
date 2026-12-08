#!/bin/bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/../../../.." && pwd)"
cd "$REPO_DIR"

echo "🔍 [1/3] recipes.js 자바스크립트 문법 및 필수 필드 검증 중..."
osascript -l JavaScript -e '
  ObjC.import("Foundation");
  var window = {};
  var fm = $.NSFileManager.defaultManager;
  var raw = $.NSString.stringWithContentsOfFileEncodingError("recipes.js", $.NSUTF8StringEncoding, null).js;
  if (!raw) { throw new Error("recipes.js 파일을 읽을 수 없습니다."); }
  eval(raw);
  if (!Array.isArray(window.RECIPES_DATA) || window.RECIPES_DATA.length === 0) {
    throw new Error("window.RECIPES_DATA 배열이 비어 있거나 올바르지 않습니다.");
  }
  var seen = {};
  var missingImages = [];
  window.RECIPES_DATA.forEach(function(r, idx) {
    if (!r.id || !r.title) {
      throw new Error("인덱스 " + idx + " 레시피에 id 또는 title이 없습니다.");
    }
    if (seen[r.id]) {
      throw new Error("중복된 레시피 id 발견: " + r.id);
    }
    seen[r.id] = true;
    if (r.coverImage && r.coverImage.indexOf("./") === 0) {
      var cPath = r.coverImage.slice(2);
      if (!fm.fileExistsAtPath(cPath)) missingImages.push(r.id + " -> " + cPath);
    }
    (r.steps || []).forEach(function(s, sIdx) {
      if (s.image && s.image.indexOf("./") === 0) {
        var iPath = s.image.slice(2);
        if (!fm.fileExistsAtPath(iPath)) missingImages.push(r.id + " step " + (sIdx + 1) + " -> " + iPath);
      }
    });
    (r.bakingLogs || []).forEach(function(log, lIdx) {
      (log.photos || []).forEach(function(p) {
        if (p.indexOf("./") === 0) {
          var pPath = p.slice(2);
          if (!fm.fileExistsAtPath(pPath)) missingImages.push(r.id + " log " + (lIdx + 1) + " -> " + pPath);
        }
      });
    });
  });
  if (missingImages.length > 0) {
    throw new Error("누락된 로컬 이미지 파일:\n  - " + missingImages.join("\n  - "));
  }
  "   ✅ 검증 통과: 총 " + window.RECIPES_DATA.length + "개 레시피 (최신: " + window.RECIPES_DATA[0].title + ")";
'

CACHE_LINE="$(head -n 1 sw.js)"
echo "🔍 [2/3] 서비스 워커 캐시 버전 확인: $CACHE_LINE"

if [[ "${1:-}" == "--check" || -z "${1:-}" ]]; then
  echo "✅ 점검 완료 (--check 모드 또는 커밋 메시지 미지정으로 배포는 생략합니다)."
  exit 0
fi

COMMIT_MSG="$1"
echo "🚀 [3/3] Git 커밋 및 GitHub Pages(origin/main) 푸시 진행 중..."
git add -A
if git diff --cached --quiet; then
  echo "ℹ️ 변경된 파일이 없어 커밋을 건너뜁니다."
else
  git commit -m "$COMMIT_MSG"
fi
git push origin main
echo "🎉 배포 완료! 약 1분 뒤 ppujigi-byte.github.io/baking-book 에 반영됩니다."
