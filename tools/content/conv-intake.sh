#!/usr/bin/env bash
# GPT 원고 브랜치 인수 — 사용: tools/content/conv-intake.sh <원고 브랜치> [--smoke] [--no-push]
#   예: tools/content/conv-intake.sh content/conv-vol02
# 하는 일 (배포는 하지 않는다 — main · Pages는 창립자 승인 뒤 tools/deploy.sh)
#   1. 원격 main과 원고 브랜치를 받는다
#   2. 원고 브랜치가 바꾼 파일이 원고 영역(docs/content/conv-volNN.md · .json · -manifest.json)뿐인지 확인 — 엔진 · 다른 파일을 바꿨으면 멈춘다
#   3. 최신 main에서 인수 브랜치(claude/intake-<원고 브랜치>)를 만들고 원고 파일만 가져온다
#   4. conv-build.cjs(검증 · 생성 · 색인 · 상태 · 모든 길) → 단위 시험 전체 → 규모 측정(2,500편 · 2년) → (--smoke) 브라우저
#   5. 커밋하고 인수 브랜치를 올린다(--no-push면 올리지 않음). 결과 요약: docs/content/CONV_STATUS.json · CONV_INDEX.md
set -uo pipefail
fail() { echo "INTAKE FAILED: $1" >&2; exit 1; }
B="${1:-}"; [ -n "$B" ] || fail "원고 브랜치 이름이 필요합니다 (예: content/conv-vol02)"
SMOKE=0; PUSH=1; for a in "${@:2}"; do [ "$a" = "--smoke" ] && SMOKE=1; [ "$a" = "--no-push" ] && PUSH=0; done
cd "$(git rev-parse --show-toplevel)" || fail "저장소가 아님"
[ -z "$(git status --porcelain)" ] || fail "커밋하지 않은 변경이 있음"
git fetch -q origin "main:refs/remotes/origin/main" "$B:refs/remotes/origin/$B" || fail "원격 브랜치를 받지 못함: $B"
CHANGED="$(git diff --name-only "origin/main...origin/$B")"
[ -n "$CHANGED" ] || fail "원고 브랜치에 바뀐 파일이 없음"
BAD="$(echo "$CHANGED" | grep -vE '^docs/content/conv-vol[0-9]+(\.md|\.json|-manifest\.json)$' || true)"
[ -z "$BAD" ] || fail "원고 영역 밖의 파일을 바꿨음 — 엔진 · 다른 파일은 원고 브랜치에서 고치지 않는다:
$BAD"
NB="claude/intake-$(echo "$B" | tr '/' '-')"
git checkout -q -B "$NB" origin/main || fail "인수 브랜치를 만들지 못함"
git checkout "origin/$B" -- $CHANGED || fail "원고 파일을 가져오지 못함"
echo "== 원고: $(echo "$CHANGED" | tr '\n' ' ')"
node tools/content/conv-build.cjs || fail "원고 검증 · 통합 실패 (위 오류 목록)"
node --test tests/*.test.js > /tmp/intake-test.log 2>&1; grep -E "^# (pass|fail)" /tmp/intake-test.log; grep -q "^# fail 0" /tmp/intake-test.log || fail "회귀 시험 실패 — /tmp/intake-test.log"
node tools/qa/ci/conv-scale.cjs 2500 2 || fail "규모 예산 초과"
if [ "$SMOKE" = 1 ]; then node tests/smoke.js | tail -1 || fail "브라우저 시험 실패"; fi
git add -A && git commit -qm "원고 인수: $B — 검증 · 생성 · 색인 · 상태 갱신 (conv-intake.sh)" || fail "커밋 실패"
[ "$PUSH" = 1 ] && { git push -q origin "HEAD:refs/heads/$NB" || fail "인수 브랜치 푸시 실패"; }
echo "INTAKE OK: $NB · $(node -e "const s=require('./docs/content/CONV_STATUS.json');console.log(s.vols.map(v=>'VOL.'+String(v.vol).padStart(2,'0')+' 활성 '+v.active+'/'+v.convs).join(' · '))")"
echo "다음: 창립자 승인 뒤 tools/deploy.sh (main · Pages), BUILDS 기록, 아티팩트 동기화"
