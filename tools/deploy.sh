#!/bin/bash
# MARKET MASTERS 배포 — main과 Pages(gh-pages)에 올리고, 실제로 올라갔는지 다시 조회해 확인한다.
# 사용: tools/deploy.sh            (지금 브랜치의 커밋을 main에 빨리감기로 올린다)
#       REMOTE=<원격> tools/deploy.sh   (시험용 원격 지정)
# 규칙: 강제 푸시를 하지 않는다. 원격 main에 내가 모르는 커밋이 있으면 멈춘다 — 먼저 받아서 합치고 다시 시험한 뒤 재실행한다.
# 어느 단계든 실패하면 0이 아닌 값으로 끝나고, 마지막 줄에 DEPLOY FAILED 를 찍는다.
set -uo pipefail
R="${REMOTE:-origin}"
fail() { echo "DEPLOY FAILED: $1" >&2; exit 1; }
cd "$(git rev-parse --show-toplevel)" || fail "저장소가 아님"
[ -z "$(git status --porcelain)" ] || fail "커밋하지 않은 변경이 있음"
for f in js/*.js; do node --check "$f" || fail "문법 오류 $f"; done
grep -o 'src="js/[^"]*"' index.html | sed 's/src="//; s/"//' | while read -r f; do [ -f "$f" ] || { echo "index.html이 가리키는 파일 없음: $f" >&2; exit 1; }; done || fail "스크립트 목록 불일치"
git fetch -q "$R" main || fail "원격 main을 받지 못함"
git merge-base --is-ancestor FETCH_HEAD HEAD || fail "원격 main에 내 브랜치에 없는 커밋이 있음 ($(git rev-parse --short FETCH_HEAD)) — 받아서 합치고 회귀 시험 뒤 다시 실행"
H="$(git rev-parse HEAD)"
git push "$R" "HEAD:refs/heads/main" || fail "main 푸시 거절"
git push "$R" "HEAD:refs/heads/gh-pages" || fail "gh-pages 푸시 거절 (main은 올라갔음 — Pages가 main보다 뒤처짐)"
RM="$(git ls-remote "$R" refs/heads/main | cut -f1)"; RP="$(git ls-remote "$R" refs/heads/gh-pages | cut -f1)"
[ "$RM" = "$H" ] || fail "원격 main($RM) ≠ 로컬($H)"
[ "$RP" = "$H" ] || fail "원격 gh-pages($RP) ≠ 로컬($H)"
echo "DEPLOY OK: main = gh-pages = $(git rev-parse --short HEAD) · build $(grep -o "id: '[^']*'" js/build.js 2>/dev/null | head -1)"
echo "남은 확인: 1~2분 뒤 https://moonnyxjio.github.io/mockstock/js/build.js 의 id가 위와 같은지, 아티팩트에 같은 빌드를 게시했는지."
