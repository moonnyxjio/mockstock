# 대화 원고 인수 절차 — GPT 공식 다중 턴 에피소드 (목표 2,500편)

담당: NPC 대화 엔진 · LIVE MESSENGER · 원고 자동 통합 · 대화 QA 세션. 규격: [CONV_GRAPH_SPEC](CONV_GRAPH_SPEC.md) · 다른 엔진 연결: [CX_INTEGRATION](../CX_INTEGRATION.md).
엔진(`js/talk.js`)은 원고 때문에 고치지 않는다. 원고를 다시 쓰지 않는다.

## 0. 현행 — GPT 콘텐츠 공장 (2026-12-06~, 창립자 승인)

GPT 예약 작업이 매시간 `gpt/ci-content-factory`에 원고를 쓰고 `docs/content/factory/volNN.ready.json`(READY)을 발행한다. 운영 계약: 그 브랜치의 `docs/content/factory/README.md`.
**원고 브랜치 전체를 main에 병합하지 않는다. 원고 브랜치에 쓰지 않는다. 원고를 고치지 않는다.**

```
node tools/content/factory-intake.cjs --list      # READY ↔ 영수증 대조
node tools/content/factory-intake.cjs --dry       # 인수 · 시험 후 되돌림(쓰기 없음)
node tools/content/factory-intake.cjs --deploy    # 인수 · 영수증 · 빌드 id · main/Pages 배포
```

| 단계 | 하는 일 |
|---|---|
| 대조 | READY마다 main의 `docs/content/factory/volNN.receipt.json`을 본다. 영수증의 `ready.blob`이 지금 READY 파일의 blob과 같으면 끝난 권 — 다시 하지 않는다. GPT가 READY를 다시 쓰면(blob 변경) 다시 인수 |
| 원고 확인 | READY가 가리키는 `docs/content/conv-volNN(.md · .json · -manifest.json)`만, 그 권 번호만. 기록된 blob SHA = 원고 브랜치의 실제 blob이어야 함(READY 뒤 원고가 바뀌면 BLOCKED) |
| 통합 | 최신 main에서 `claude/factory-intake-volNN…` 브랜치 → 원고 파일만 가져옴 → `conv-build.cjs` → 단위 시험 전체(경제 불변 · 저장 호환 · 모든 길 포함) → 규모 예산(2,500편 · 2년) |
| 실패 | 원고 · 생성물을 되돌리고 BLOCKED 영수증(사유 · 오류 목록)만 main에 |
| 배포(`--deploy`) | 빌드 id 날짜 · 순번 갱신(버전 숫자는 그대로, `has`에 `conv-volNN`) · BUILDS 행 → `tools/deploy.sh`(빨리감기 · 강제 없음 · 재조회). main이 앞서 있으면 한 번만 다시 쌓고 재시험, 충돌이면 배포하지 않고 FAILED |
| 영수증 | `schema mm-conv-receipt-v1`: `status`(INTEGRATED/BLOCKED) · `reason` · `ready`(경로 · blob · 원고 브랜치 커밋 · GPT 신고 수량) · `sources`(경로 · 신고/실제 blob · 대체한 main blob) · `integration_commit` · `counts`(대화 · 활성 · 비활성 · 은퇴 · 시험한 길) · `inactive`(대화별 사유) · `tests`(conv_build 요약 · 경고 · 오류, unit pass/fail, scale_2500) · `build` · `deploy`(state DEPLOYED/FAILED/NOT_DEPLOYED, main · gh_pages SHA, Pages id 재조회 결과) |

정기 실행
- **Claude 정기 인수 작업**(예약 작업, 2시간마다): `factory-intake.cjs --deploy` → Pages build.js id 재조회 → 아티팩트에 바뀐 js만 게시 → Airtable 기록. 사람 확인이 필요한 일(충돌 · 같은 이유로 거듭 BLOCKED)은 멈추고 보고.
- **GitHub Actions `conv-factory`**(매시 40분, main에서): `--list` · `--dry`만 — 쓰기 없음. READY가 BLOCKED 될 원고면 실행이 실패로 표시된다.
- 모의 시험(로컬 원격): 정상 권 INTEGRATED → 재실행 시 건너뜀, blob 불일치 BLOCKED → READY 재발행 후 INTEGRATED, 깨진 원고 BLOCKED(원고 · 생성물 main에 안 들어감) 확인.

아래 1~2절(`content/conv-volNN` 권별 브랜치 · `conv-intake.sh`)은 공장 이전 방식으로 남겨 둔다.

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
