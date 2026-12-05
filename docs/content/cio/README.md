# CIO 대사 집필 자료 (GPT 공식 원고용)

패밀리오피스 운용 책임자(화자 `cio`)가 메신저로 먼저 연락하는 대화의 집필 자료다. **이 폴더의 JSON · 표는 자동 생성이다 — 손으로 고치지 않는다.** 다시 만들기: `node tools/content/cio-talk-export.cjs`.

| 파일 | 내용 |
|---|---|
| `cio-spec.json` | 사건 11종(실제 사건 id · 언제 · 쓸 수 있는 값 · 승인/반려 동작 · 중요도), 화자 성향 5종과 설명, 등급 · 전략 이름, 분기 조건, 답장 동작, 후속 대화, 저장되는 기억, 공식 원고 교체 규칙, 원하는 대사의 결 |
| `cio-temp-convs.json` | 지금 쓰는 Claude 임시 대사 전체(대화 그래프 원본 그대로, 스키마는 `docs/content/CONV_GRAPH_SPEC.md`) |
| `cio-temp-convs.md` | 같은 내용을 사람이 읽기 좋게 |

## 공식 원고 교체 절차

1. GPT가 `cio-spec.json`의 사건 · 조건 · 값만으로 대화 그래프를 쓴다(스키마 `CONV_GRAPH_SPEC.md`, 화자 `cio`, `src: "official"`). 임시 대화와 **같은 id**(`TMP-FO-…`)를 쓰거나 새 id를 쓴다 — 같은 발동(`on`)에서는 공식이 먼저 고른다.
2. 원고는 `docs/content/`에 원문 그대로 보존하고, 기존 통합 도구(`tools/content/conv-build.cjs`)로 `js/talk-volNN.js` 팩을 만든다. 검증: id 중복 · 노드 연결 · 순환 · 태그 설명.
3. 결정 답장은 `act: "ic:<응답>"`(사건마다 정해진 응답만) + `need: { ic: "open" }`, 실패 대비 `fail` 노드. 대사로 거래를 만들지 않는다.
4. 시험: `node tools/qa/fable/t176.js`(메신저 연동) · `node --test tests/talk.test.js`.
5. 임시 팩 `js/talk-fo-temp.js`는 남긴다(공식이 없는 사건의 대체 · 옛 저장 호환).

## 아직 엔진이 주지 않는 것

- 책임자 기억(`P.fo.mgr.mem`)은 「사람」 탭에 보이지만 대화 조건으로는 아직 못 쓴다 — 쓰려면 `talk.js`의 조건에 `mem`을 더해야 한다(백로그).
- 다른 책임자와의 경쟁 · 독립 창업 의사 · 플레이어 판단 반박 사건은 아직 없다 — HUMAN FACTOR 공통 인물 엔진 이후.
