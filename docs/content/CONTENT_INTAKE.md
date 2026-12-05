# 대화 원고 인수 절차 — GPT 공식 다중 턴 에피소드 (목표 2,500편)

담당: NPC 대화 엔진 · LIVE MESSENGER · 원고 자동 통합 · 대화 QA 세션. 규격: [CONV_GRAPH_SPEC](CONV_GRAPH_SPEC.md) · 다른 엔진 연결: [CX_INTEGRATION](../CX_INTEGRATION.md).
엔진(`js/talk.js`)은 원고 때문에 고치지 않는다. 원고를 다시 쓰지 않는다.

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
| `state` | 대화마다 `active` · `inactive`(사유는 `CONV_INDEX.md`) · `retired` |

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
