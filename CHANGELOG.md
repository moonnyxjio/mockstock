# CHANGELOG

실제 배포 이력은 git 기록을 따른다. 이 파일은 2026-12-05부터 쓴다. 이전 버전은 [ROADMAP](docs/ROADMAP.md) 1장.

## 2026-12-05 — T1 저장 안전 1차 + 검증

- 저장 압축(`js/savecodec.js`): 긴 게임 저장이 5MB 한도를 넘어 저장이 멈추던 결함 수정. 예비 저장(10분), 손상 시 원본 보관·예비 칸 복구, 탭을 닫을 때 즉시 저장. 내보내기도 100만 자가 넘으면 압축.
- 검증 대기 11건 일괄 검증, 테스트 도구 `tools/qa/` 추가 ([QA_MASTER](docs/QA_MASTER.md)).
- COMMERCIAL RELEASE MASTER PLAN V2.0·V3.0 원문 보존, 장별 업무 대조, [ROADMAP](docs/ROADMAP.md), [FOUNDER_CHECKLIST](docs/FOUNDER_CHECKLIST.md).
- 저장 호환: 옛 저장(평문)은 그대로 열린다. 압축 저장은 이 버전 이후에서만 열린다.
