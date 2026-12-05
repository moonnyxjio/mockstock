# CHANGELOG

실제 배포 이력은 git 기록을 따른다. 이 파일은 2026-12-05부터 쓴다. 이전 버전은 [ROADMAP](docs/ROADMAP.md) 1장.

## 2026-12-05 — 8.5.4 STORE TO EMPIRE · 1 (빌드 `8.5.4+20261205d`)

- 점포 법인 지분 재매입(투자 1년 뒤, 평가액의 110%와 원금 중 큰 값). 카페 1호점 → 직영 → 가맹 → 법인 → 투자 유치 → 재매입 → 매각 경로에서 점포 가치가 한 장부에서만 세어지는지 시험(`tools/qa/fable/t133.js`).
- **IPO는 아직 없다.** 설계와 시작 위치는 [v8.6-store-ipo-design](docs/v8.6-store-ipo-design.md).
- 저장 시스템 P0 계획([SAVE_SYSTEM](docs/SAVE_SYSTEM.md)), 배포 환경 구분, 데일리 경험치 측정.
- 저장 호환: 변화 없음.

## 2026-12-05 — 8.5.3 INTEGRATION II (빌드 `8.5.3+20261205c`)

- PR #1 · #2 · #3 병합: 차트·글꼴 오프라인 포함, 저장 형식 버전, 첫 30분 온보딩, 오늘의 시드·결과 공유 카드 ([검토 기록](docs/PR_REVIEW_2026-12-05.md)).
- 통합하며 고친 것: 보관 칸 단일화, 데일리로 넘어가기 전 즉시 저장, 데일리 완주 경험치(1회), ACADEMY 개방 조건.
- 저장 호환: 옛 저장(평문·압축) 그대로 열린다. 이 빌드부터 저장에 형식 번호(fmt 2)가 붙는다.

## 2026-12-05 — 8.5.2 ACADEMY II (빌드 `8.5.2+20261205b`)

- 교수(인재 시장과 같은 인물), 외부 연구비, 연구 과제 → 논문 → 특허 → 기술 이전, 대학 순위, 대학 장부, 자동 운영, GENIUS 프리셋 연동 ([academy-2-v8.5.2](docs/academy-2-v8.5.2.md)).
- 저장 호환: V8.5 대학 저장은 첫 달에 새 항목이 채워진다. 대학이 없는 게임은 결과가 같다.

## 2026-12-05 — 8.5.1 INTEGRATION (빌드 `8.5.1+20261205a`)

- 빌드 식별자(`js/build.js`): 푸터와 진단 보고에 표시. main · Pages · 아티팩트를 같은 빌드로 맞춤 ([BUILDS](docs/BUILDS.md)).
- 비서실 코드 전체 검토·기능 시험, 인재 스카우트 필터 1건 수정 ([inner-circle-1](docs/inner-circle-1.md)).
- 배포 스크립트 `tools/deploy.sh`: 실패를 숨기지 않고, 원격이 앞서 있으면 멈춘다 ([PARALLEL_DEV](docs/PARALLEL_DEV.md)).
- 「150조 원」 → 약 15조 원 정정.
- 저장 호환: 변화 없음.

## 2026-12-05 — T1 저장 안전 1차 + 검증

- 저장 압축(`js/savecodec.js`): 긴 게임 저장이 5MB 한도를 넘어 저장이 멈추던 결함 수정. 예비 저장(10분), 손상 시 원본 보관·예비 칸 복구, 탭을 닫을 때 즉시 저장. 내보내기도 100만 자가 넘으면 압축.
- 검증 대기 11건 일괄 검증, 테스트 도구 `tools/qa/` 추가 ([QA_MASTER](docs/QA_MASTER.md)).
- COMMERCIAL RELEASE MASTER PLAN V2.0·V3.0 원문 보존, 장별 업무 대조, [ROADMAP](docs/ROADMAP.md), [FOUNDER_CHECKLIST](docs/FOUNDER_CHECKLIST.md).
- 저장 호환: 옛 저장(평문)은 그대로 열린다. 압축 저장은 이 버전 이후에서만 열린다.
