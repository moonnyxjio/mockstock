# 대화 엔진 연결 계약 — 다른 엔진(HUMAN FACTOR · 공통 인물 ID · 대학 · 가족 · 친목)이 NPC 대화를 받는 방법 (8.6.18)

대화 엔진은 `js/talk.js` 하나다. 원고는 `docs/content/conv-volNN.md`로만 들어오고, `tools/content/conv-build.cjs`가 검증 · 생성 · 색인 · 시험을 자동으로 한다. **새 원고가 들어와도 엔진을 고치지 않는다.** 엔진이 아직 모르는 화자 · 발동을 쓰는 대화는 자동으로 비활성(사유: `MM.cxInactive()`, `docs/content/CONV_INDEX.md`)으로 남고, 아래처럼 다른 엔진이 등록하면 그 순간 켜진다.

## 1. 화자 등록 — 상시 연락하는 사람

```js
MM.cxSpeaker('partner', G => { const p = G.P.hf && G.P.hf.partner; return p ? { code: 'partner', key: 'person:' + p.id, name: p.name, src: 'hf' } : null; }, '배우자·연인');
```
- 원고의 `"who": "partner"` 대화가 켜진다(일상 연락 `idle` · 말 걸기 `manual` · 콜백 `callback`). `null`을 돌려주면 그때는 연락하지 않는다(헤어짐 · 미성년 등은 등록한 엔진이 판단).
- 인물 키(`key`)는 그 엔진의 실제 ID. 표시 이름으로 사람을 찾지 않는다.

## 2. 인물 키 종류 — 지금도 대화할 수 있는가

```js
MM.cxKeyType('person', { alive: (G, id) => !!G.P.people[id] && !G.P.people[id].dead });
```
사건이 정한 화자(아래 3)는 열기 전에 `alive`로 확인한다. 떠난 사람에게는 대화가 열리지 않는다. 기본 종류: `rv` 라이벌 · `of` 비서실 직원 · `tl` 인재 · `fo` 패밀리오피스 책임자 · `grp` 단체방.

## 3. 발동 등록 + 보내기 — 실제로 일어난 일

```js
MM.cxDeclare('scholar_success', { bound: 'event', vars: ['co', 'cap'], desc: '장학생이 창업해 시가총액이 내 회사를 넘음' });
// 그 일이 실제로 일어난 곳에서:
MM.cxEmit(G, 'scholar_success', { bind: { key: 'person:' + s.id, name: s.name, src: 'hf' }, vars: { co: c.name, cap: '3조' }, imp: 2, inst: 'scholar:' + s.id + ':' + c.id });
```
- `bound: 'event'` = 화자는 보낸 사건이 정한다(원고 `who`는 분류용). `vars` = 원고가 쓸 수 있는 자리표시자. 값이 없으면 그 대화는 열리지 않는다.
- `inst`가 같으면 한 번만. 받을 원고가 없거나 빈도 설정(음소거 등)에 걸리면 아무 일도 없다.
- 하루 진행 중에 보내면 그날 끝에, 화면 조작 중에 보내면 바로 처리한다.
- **사건을 대사로 만들지 않는다.** 보낸 엔진의 상태가 사실이고, 대화는 그것을 읽기만 한다.

## 4. 게임 행동 — 선택지가 일으킬 수 있는 것

- `act: "duel"` 분기 승부 신청(장부 무관).
- `act: "ic:approve"`(reject · accept · decline · match · letgo) INNER CIRCLE 결재 — `on: "ic_<종류>"` 대화에서만, 보통 `need: { ic: "open" }`과 함께. `MM.icAction`이 다시 검증한다(처리됨 · 만료 · 권한 · 잔액). 실패하면 `fail` 노드로.
- 새 행동이 필요하면 그 엔진이 검증 함수를 내고, 대화 엔진에 같은 방식(선택지 필드 → 그 함수)을 추가한다. 대사만으로 거래 · 지출 · 인사를 하지 않는다.

## 5. INNER CIRCLE 사건 (`P.icev`)

INNER CIRCLE 6차 세션(8.6.15 CIO MESSENGER) 설계: 패밀리오피스 사건 11종이 `ic_<종류>` 발동(`ic_trade_ask` · `ic_priv_propose` · `ic_re_propose` · `ic_raise_ask` · `ic_offer` · `ic_strat_suggest` · `ic_alert` · `ic_perf` · `ic_quit_intent` · `ic_bonus` · `ic_contract`)으로 등록돼 있다. 화자 `cio` = 지금의 운용 책임자(사건을 보낸 사람과 같을 때만), 조건 `persona`(성향) · `ic: "open"`, 자리표시자는 종류마다(`CONV_INDEX.md` 발동표 · [IC_EVENTS](IC_EVENTS.md)). 화면에서 먼저 처리되면 대화가 닫힌다. 대화가 없는 결재(원고 없음 · 연락 꺼짐)는 메신저에 결재 카드로 보인다.

## 6. 공통 인물 ID 이전

```js
MM.cxRekey(G, 'tl:123', 'person:77');   // 관계 · 기억 태그 · 마지막 연락 · 열린/지난 대화 · 대사 엔진 기억(D.mem) · 대화함
```
같은 사람에게 키가 둘이면 관계 수치는 더하고(범위 −50~100), 태그는 합친다. 공통 인물 ID 세션이 저장을 옮길 때 한 번 부르면 된다.

## 7. 시험

`node tools/content/conv-build.cjs` — 원고 전체를 실제 엔진에 넣고 모든 길(대화당 최대 64개)을 끝까지 진행한다. `npm test`의 `talk.test.js`가 같은 것을 `--check`로 확인하고, 경제 불변 · 저장 복원 · 화자 고정 · 등록부 · 인물 ID 이전을 시험한다.

## 8. HUMAN FACTOR H1 등록 현황 (8.6.30, HUMAN FACTOR 세션이 덧붙임)

`js/people.js`가 이 계약으로 등록한 것: 키 종류 `person`(명단을 떠난 사람) · `tl` 재등록(기본 등록은 숫자 ID를 문자열과 비교해 늘 "없음"이었고 교수를 못 찾았다 — **대화 엔진 세션 확인 요청**), 발동 `hf_joined_me` · `hf_left_me` · `hf_ex_to_rival` · `hf_ex_founded` · `hf_alum_joined` · `hf_tenure` · `hf_retired`(모두 `bound: 'event'`). 살아 있는 `rv:` · `of:` · `fo:` · `tl:` 키는 옮기지 않고, 죽은 키만 `MM.cxRekey`로 `person:<ID>`에 옮긴다(열린 대화가 있으면 닫힌 뒤). 원고 작가용 표: [HF_CONTENT_CONTRACT](HF_CONTENT_CONTRACT.md).
