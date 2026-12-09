# 대화 원고 인수 절차 — GPT 공식 다중 턴 에피소드 (목표 2,500편)

담당: NPC 대화 엔진 · LIVE MESSENGER · 원고 자동 통합 · 대화 QA 세션. 규격: [CONV_GRAPH_SPEC](CONV_GRAPH_SPEC.md) · 다른 엔진 연결: [CX_INTEGRATION](../CX_INTEGRATION.md).
엔진(`js/talk.js`)은 원고 때문에 고치지 않는다. 원고를 다시 쓰지 않는다.

## 0-0. 2026-12-09 공정 변경 — Claude 직접 생산

창립자 지시로 Claude가 원고 생산 · 검수 · 통합 · 배포를 직접 한다(GPT READY를 기다리지 않음). 경로 · 집계 · 다음 작업은 [CONV_PRODUCTION](CONV_PRODUCTION.md), 말투 기준은 [CHARACTER_PROFILES](CHARACTER_PROFILES.md). 아래 공장 인수 절차는 GPT가 READY를 다시 낼 때를 위해 그대로 둔다.

## 0. 현행 — GPT 콘텐츠 공장 → content 브랜치 → Actions → 인수 (2026-12-06, 창립자 지시)

GPT 예약 작업이 `gpt/ci-content-factory`에 원고 · 개정 패치를 쓰고 `docs/content/factory/<이름>.ready.json`(READY)을 발행한다. 운영 계약: 그 브랜치의 `docs/content/factory/README.md`.
**원고 브랜치 전체를 병합하지 않는다. 원고 브랜치에 쓰지 않는다. 원고를 손으로 고치지 않는다. 창립자가 파일을 내려받거나 전달하지 않는다.**
우선순위: 기존 VOL.01 말투 개정(READY 이름 예: `vol01-r2`) → 신규 권.

```
node tools/content/factory-intake.cjs --list      # READY ↔ 영수증 대조
node tools/content/factory-intake.cjs --dry       # 로컬 검증만, 되돌림(푸시 · Actions 없음)
node tools/content/factory-intake.cjs --deploy    # content 브랜치 · Actions · 인수 · 영수증 · 배포
node tools/content/conv-rev.cjs check             # 작업 트리 원고 ↔ main 구조 대조
```

| 단계 | 하는 일 |
|---|---|
| 1 대조 | READY마다 main의 `docs/content/factory/<이름>.receipt.json`. 영수증의 `ready.blob` = 지금 READY blob이고 INTEGRATED+`deploy.state` DEPLOYED 또는 BLOCKED면 끝난 것. PENDING_CI면 같은 커밋으로 이어 봄(영수증 `pending_ci_checks`에 몇 회째인지 누적). INTEGRATED인데 배포 PENDING·FAILED, 또는 영수증 JSON 해석 불가면 다시 인수하지 않고 「확인 필요」(종료 코드 4). READY를 다시 쓰면(blob 변경) 다시 인수. 원격 목록·영수증 조회 실패는 「0건」·「영수증 없음」으로 바꾸지 않고 실패(종료 코드 1). `--list` 끝 줄 「요약:」이 READY 파일 수 · 인수 대상 · 완료 · BLOCKED · PENDING_CI · 확인 필요를 센다 |
| 2 원고 확인 | READY가 가리키는 파일만: 원고 통째(`docs/content/conv-volNN.md · .json · -manifest.json`) 또는 개정 패치(`docs/content/factory/revisions/*.json`, `basePath` · `baseBlob` · `revisions[{id, graph}]`). 기록된 blob = 원고 브랜치의 실제 blob(다르면 BLOCKED). READY의 `status`가 있으면 `READY`여야 함 |
| 3 content 브랜치 | 최신 main + 원고 파일만 커밋(패치는 `conv-rev.cjs apply`가 해당 json 블록만 교체, 패치 기준 원고와 지금 원고의 그 블록이 같을 때만) → `content/conv-volNN-<이름>-<READY blob 7자리>` 푸시 → **GitHub Actions `conv-content`**: 원고 영역만 바뀌었는지 · 개정 구조 대조 · conv-build · 단위 시험 전체 · 규모 예산 |
| 4 로컬 검증 | 같은 커밋으로 같은 검사를 이쪽에서도 |
| 5 인수 | Actions 결과(공개 API로 조회, 최대 20분 대기)와 로컬이 모두 통과 → 인수 브랜치 `claude/factory-intake-<이름>`에 원고 커밋(cherry-pick) + 생성물 + `CONV_STATUS.json` 이력 + 영수증 → `--deploy`면 빌드 id(날짜 · 순번) · BUILDS · `tools/deploy.sh`. 실패면 BLOCKED 영수증만 main에, 원고 · 생성물은 안 들어감 |

개정 규칙(`conv-rev.cjs check`, Actions와 로컬 모두): 바뀌어도 되는 것은 대사 줄 글 · 줄 수(`s`, `alt[].s`) · 선택지 글(`q[].t`) · 제목. 그대로여야 하는 것은 대화 id · 화자 · 발동 · 조건 · 쿨다운 · 시작 노드 · 노드 id 집합 · 선택지 수 · 순서 · 각 선택지의 `to` · `fx`(관계 효과) · `tag`(기억 태그) · `need` · `act` · `go` · `end` · `then` · `alt` 조건 · 그 밖의 모든 키. 단체 대사 화자는 원래 그 대화의 화자만. 그래서 저장 속 열린 대화(노드 위치) · 관계 · 기억이 그대로 이어진다(시험 `talk.test.js` 저장 호환 포함).

집계: 개정은 생산량이 아니다 — 영수증 `production_delta` = 새 대화 id 수(개정이면 0), `revision.revised_count`는 따로. 

양쪽 기록
- main 영수증(`mm-conv-receipt-v2`): `ready`(경로 · blob · 원고 브랜치 커밋 · GPT 신고) · `sources`(신고/실제 blob · main blob) · `kind`(revision/new) · `manuscript`(바뀌기 전 · 후 md blob · sha16) · `revision`(개정 id · 그대로 · 신규 · 위반) · `production_delta` · `content_branch`(이름 · 커밋) · `ci`(Actions run id · URL · 결론) · `local`(구조 · conv-build · 단위 시험 · 규모) · `integration_commit` · `counts` · `inactive`(사유) · `build` · `deploy`(main · gh-pages SHA · Pages id)
- `docs/content/CONV_STATUS.json` 권별 `history`: READY 이름 · READY blob · 종류 · md blob · sha16 · 개정 수 · 신규 수 · Actions · 날짜
- GitHub Actions 요약: content 커밋 · md blob · 구조 대조 · conv-build 결과

정기 실행
- **Claude 정기 인수 작업**(예약 작업): `factory-intake.cjs --deploy` → Pages build.js id 재조회 → 아티팩트에 바뀐 js만 게시 → Airtable. 충돌 · 같은 이유로 거듭 BLOCKED면 멈추고 보고. BLOCKED는 그 READY blob에 한 번만 시험하고(같은 blob은 다시 안 돌림) 만든 실행이 바로 알린다. 다음 실행부터는 `--list`에 「GPT 수정 대기」로 남고, GPT가 READY를 다시 써야(blob 변경) 다시 시험한다.
- **GitHub Actions `conv-factory`**(매시 40분, main): `--list` · `--dry`만(쓰기 없음).

아래 1~2절(`content/conv-volNN`을 GPT가 직접 쓰는 방식 · `conv-intake.sh`)은 공장 이전 방식으로 남겨 둔다. 이제 `content/` 브랜치는 factory-intake가 만든다.

## 1. GPT → 원고 브랜치

| 규칙 | 내용 |
|---|---|
| 브랜치 | `content/conv-volNN` (권마다 하나, main에서 갈라짐) |
| 바꿀 수 있는 파일 | `docs/content/conv-volNN.md`(원본, 대화마다 ```` ```json ```` 블록) · `conv-volNN-manifest.json`(`tags` · `nudge` · 보류 `blocked` · 은퇴 `retired`) · 선택 `conv-volNN.json`(md와 같아야 함). **그 밖의 파일을 바꾸면 인수와 자동 검사가 멈춘다** |
| id | `MM-KO-C0001`~ 권을 넘어 유일. 다섯 자리까지(`C99999`) |
| 개정 | 이미 배포된 대화 · 노드 id는 지우지 않는다. 지워야 하면 manifest `retired: { "MM-KO-C0041": "사유" }` — 엔진이 다시 열지 않고, 저장에 열려 있던 대화는 「원고가 바뀌어 닫힌 대화」로 닫는다(관계 · 기억 · 기록은 남음) |
| 자동 검사 | 원고 브랜치에 푸시하면 GitHub Actions `conv-content`가 돈다: 원고 영역만 바뀌었는지 → `conv-build`(검증 · 모든 길) → 대화 · 대사 · 저장 시험 → 규모 예산. 결과는 Actions 요약에 |

## 2. 인수 (이 세션)

```
tools/content/conv-intake.sh content/conv-vol02            # 브라우저 시험까지: --smoke
```
1. 원격 main과 원고 브랜치를 받고, 바뀐 파일이 원고 영역뿐인지 확인
2. 최신 main에서 `claude/intake-content-conv-vol02`를 만들어 원고 파일만 가져옴
3. `conv-build.cjs` → 단위 시험 전체 → 규모 측정(2,500편 · 2년) → (선택) 브라우저
4. 커밋 · 인수 브랜치 푸시. **main · Pages 배포는 창립자 승인 뒤 `tools/deploy.sh`** (BUILDS 기록 · 아티팩트 동기화)

## 3. 원고 상태 — `docs/content/CONV_STATUS.json` (자동)

| 칸 | 뜻 |
|---|---|
| `sha` | 받은 원고(md)의 해시 앞 16자리 — 바뀌면 새 판 |
| `received` | 이 해시를 처음 통합한 빌드 |
| `validated` | `pass` / `fail` |
| `convs · active · inactive · retired` | 대화 수 |
| `paths` | 실제 엔진에서 끝까지 시험한 길(대화당 최대 64) |
| `integrated` | 생성 팩에 들어간 빌드 (main 배포 여부는 `docs/BUILDS.md`) |
| `state` | 대화마다 `active` · `inactive` · `retired` |
| `reasons` | 비활성 · 은퇴 사유(대화별) |

제작 단계(GPT 쪽 집필 · 자체 검수)는 원고 브랜치 이전이라 여기에 없다 — 원고 브랜치에 올라온 순간부터 기록된다.

비활성 사유: manifest `blocked`(사람이 정한 보류) · 엔진이 아직 모르는 발동/화자(자동 — HUMAN FACTOR 등 다른 세션이 등록하면 다음 빌드에서 켜짐) · `retired`.

## 4. 저장 호환

- 대화 상태는 `P.dlg.x`. 지난 대화는 80개까지만 기록(오래된 것부터 지움), 같은 발동 막기 기록은 2년 뒤 지움 — 원고가 늘어도 저장이 커지지 않는다.
- 원고에서 사라진 대화 · 노드(은퇴)는 열린 저장에서 조용히 닫힌다(`MM.cxSweep`). 시험: `talk.test.js` 「저장 호환」.
- `conv-build`가 지금 저장소의 생성 팩과 비교해, 배포된 대화 · 노드가 `retired` 없이 사라지면 오류로 멈춘다.

## 5. 규모 — `tools/qa/ci/conv-scale.cjs` (2026-12-06 측정, Node 22)

| | VOL.01만 (대화 정의 119) | + 2,500편 (2,619) |
|---|---|---|
| 생성 팩 | 110KB | 3.37MB · 압축 0.86MB · 파싱 87~131ms |
| 색인(최초 1회) | 5ms | 15~22ms |
| 하루 처리(경제 엔진 포함 전체) | 3.9~5.8ms | 4.3~5.7ms (차이 1ms 이하) |
| 5년 「매우 활발」 · 대화 상태 | 121KB | 129KB |
| 5년 저장 전체(압축) | 286KB (62KB) | 294KB (64KB) |

예산(넘으면 인수 실패): 색인 300ms · 하루 3ms 증가 · 대화 상태 600KB · 압축 팩 2MB. 생성 팩 합계가 4MB를 넘으면 `conv-build`가 경고한다 — 그때 권별 지연 로딩을 검토한다(지금은 필요 없음). 실제 휴대폰 파싱 시간은 측정하지 않았다.
