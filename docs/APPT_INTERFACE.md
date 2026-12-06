# 일정 · 면담 · VIP 접근 인터페이스 (`js/appt.js`) — 다른 세션용

빌드 8.6.24부터. 담당: 일정 세션(`claude/appointments-vip`). **상태 `P.appt`는 `js/appt.js`만 쓴다. 다른 세션은 아래 함수로 읽고 요청한다.** 구현 기록: [appointments-vip-1](appointments-vip-1.md) · [appointments-vip-2](appointments-vip-2.md).

> **3차(8.6.30) 추가 — 기존 함수 · 상태 · 사건은 그대로다(이름 · 인자 · 돌려주는 모양 변경 없음).** 새 함수: `MM.apHost(G, { kind, place, guests, day, tier })` · `MM.apVenues(G, kind)` · `MM.apHostCost(G, kind, tier, n, 외부)` · `MM.apRecur(G, key, 21｜63｜0)` · 상수 `MM.AP_RECUR` · `MM.AP_TXT.hostKinds`. 새 상태: `P.appt.recur` · `pair` · `stat.host`, 일정 항목의 `type: 'host'`(`kind` · `guests[{ key, name, st }]` · `tier` · `placeKo`)와 `rc`(정기). 사건 `ap.req` · `ap.due`의 `data.act`에 `later` · `proxy`가 더해졌다 — `MM.icAction`이 받는다. 끝난 일정의 사건은 `done.act = 'closed'`. 저택 시설은 `MM.facVenues`로 읽는다(행사). 자세한 것: [appointments-vip-3](appointments-vip-3.md).

## 1. 읽기

| 함수 | 돌려주는 것 |
|---|---|
| `MM.apState(G)` | `P.appt` (없으면 만든다). 직접 고치지 않는다 |
| `MM.apView(G)` | `{ today, inbox, out, set, hist, standing, coord, cfg }` — 화면 · 보고서용 |
| `MM.apCalendar(G, 'day'｜'week'｜'month', from)` | `{ days: [{ day, date, items, sys, clash, corp }], next }`. `sys` = 게임에 이미 있는 날짜 있는 일 |
| `MM.apStanding(G)` | 사회적 지위 `{ v: 0~100, ko, parts: { nw, biz, fin, acad, rep, perf, expert }, rank, rkRet }` |
| `MM.apPeople(G)` · `MM.apPerson(G, key)` | 면담을 청할 수 있는 사람(라이벌 `rv:<키>` · 조사된 인재 `tl:<id>`). 사람을 만들지 않고 기존 데이터를 읽어 돌려준다 |
| `MM.apAccess(G, key, type, 비서?)` | `{ score, need, prob, parts: [{ k, v, w }], pers, proto, weak, told }` — VIP 접근 판정 |
| `MM.apTypesFor(G, key)` · `MM.apPurposes(G, key, type)` | 그 사람에게 청할 수 있는 일정 · 목적(`soon`이 붙은 목적은 아직 못 함) |
| `MM.apPlaces(G)` | 면담 장소. `out` + **완공된(`st: 'ok'`) 저택 시설** `[{ k, ko, lv, cond, fit }]` |
| `MM.apConflicts(G, day, slot, type, 제외id)` | 그 시간에 확정된 일정 |
| `MM.apCoordinator(G)` | 지금 조율을 맡을 비서(실장 · 개인 비서, 한도 안) 또는 `null` |
| `MM.apBrief(G, id)` | 사전 조사 보고 `{ by, sk, lines, tone }` |
| `MM.apImp(item)` | 중요도 0(행사) · 1(사람) · 2(협상 · 인수 · 내기 · 영입) |
| `MM.apAudit(G)` | 감사 오류 목록(빈 배열이 정상) |

## 2. 요청 · 응답 (모두 `{ ok, msg }`)

| 함수 | 하는 일 |
|---|---|
| `MM.apRequest(G, { key, type, purpose, day, slot, place })` | 내가 면담을 청한다. 비서가 있으면 조율(답 속도 · 의전 · 사전 조사) |
| `MM.apAnswer(G, id, 'accept'｜'decline'｜'move', { day, slot })` | 받은 요청 · 상대의 날짜 제안에 답한다 |
| `MM.apMove(G, id, day, slot)` · `MM.apCancel(G, id)` | 확정된 일정 연기 · 취소(상대가 거절하거나 약속을 깰 수 있다) |
| `MM.apDelegate(G, id, 직원id｜null)` | 대리 참석(대리가 되는 일정만) |
| `MM.apAttend(G, id, { tone, act, fu })` | 당일 참석. 결과 `res`: `{ tier, parts, cost, notes, duel, known, intro, deal, met }` |
| `MM.apConfig(G, { stop }｜{ events }｜{ people }｜{ resched }｜{ autoProxy })` | 일정 관리 수준 · 비서 위임 정책 |
| `MM.icAction(G, 사건id, 'accept'｜'decline')` | 메신저 응답 — `ap.req` · `ap.counter` 사건이면 `MM.apAnswer`를 부른다(중복 실행 없음) |

## 3. 사건 `P.icev`의 `ap.*` (읽기 전용)

`ap.req` · `ap.counter`(응답 가능) · `ap.set` · `ap.refused` · `ap.declined` · `ap.due` · `ap.done` · `ap.missed` · `ap.expired` · `ap.cancel` · `ap.withdrawn`.
`who = { src: 'appt', key, name, role }`, `data = { appt, type, day, why, tier, act }`. 문장은 넣지 않는다. 메신저(`icScan`)는 아직 `ap.*`를 읽지 않는다.

## 4. INNER CIRCLE 세션과 닿는 곳

| 주제 | 지금 | INNER CIRCLE 쪽에서 쓰는 법 · 합의할 것 |
|---|---|---|
| **비서실 직원** | `P.office.staff`를 **읽기만** 한다: `role`(chief · sec = 조율, 나머지 = 대리 참석) · `sk` · `sat` · `trait`(PERFECT_SECRETARY · CRISIS_MANAGER) · `leave`. 직원 필드를 쓰지 않는다 | 의전 담당(`protocol`) · 수행비서 역할을 `MM.OF_ROLES`에 넣으면 알려 달라 — `coordinator()` · `protocol()` 두 함수에 역할 키만 추가한다. MASTER OF PROTOCOL 특성도 같은 자리 |
| **비서실 명령 「면담 · 교류 일정 관리」** | 없음 | `MM.OF_CMDS`에 명령을 넣는다면 실행부에서 `MM.apRequest`를 부르면 된다(예산 = 식사비 상한). 조율은 이미 비서가 자동으로 맡으므로 명령 없이도 작동한다 |
| **저택 시설** | `P.lx.fac.slots`를 **읽기만** 한다: `k` · `lv` · `st` · `cond`. 장소로 쓰는 시설과 어울리는 일정: 연회장(식사 · 사업 협상) · 게스트하우스(전부) · 갤러리(식사) · 정원(식사) · 도서관(인재) · 연구실(인재) — `js/appt.js` `PLACE_FIT` | INNER CIRCLE VII(8.6.23)의 `MM.facVenues(G, use)` · `MM.FAC_USES`가 시설의 쓰임새 · 수용 인원 · 준비 상태를 준다 — 다음 빌드에서 `MM.apPlaces`를 이 함수로 옮긴다(지금은 `P.lx.fac.slots`를 직접 읽고 `PLACE_FIT`으로 어울림을 정한다). 영빈관이 생기면 `FAC_USES`의 쓰임새 키만 맞추면 장소로 잡힌다. 행사 수용 인원 · 준비 인력이 필요해지면(A6) `MM.FAC_TYPES`의 `cap` · `staff`를 읽겠다 — 필드 뜻이 바뀌면 알려 달라 |
| **초청 · 행사 (A6)** | 없음. 지금은 1 : 1 면담 장소뿐 | 계획: `MM.apHost(G, { kind, place, guests: [key], day })` → 손님마다 `MM.apAccess`로 수락 판정, 비용은 개인 현금, 결과는 `ap.done`. 집사(`butler`) · 셰프 역할이 생기면 준비 품질에 읽는다 |
| **경호 · 세무** | 없음 | PERSONAL ECONOMY & RISK의 인터페이스가 나오면 행사 경호 수준 · 접대비 처리에 읽는다 |
| **패밀리오피스** | 투자 설명회 초청이 `P.priv.deals`(실제 투자 건)를 읽는다. 위임 투자(`P.fo`)는 건드리지 않는다 | 운용 책임자가 설명회에 대신 가게 하려면 `MM.apDelegate`에 책임자 키를 받도록 넓힌다(지금은 비서실 직원만) |
| **개인 가계부** | 식사 · 접대비는 `MM.flow`로 개인 현금에서 나가고 `P.appt.led` · `paid`에 남는다. LIFE 가계부(`MM.lxBudget`)에는 아직 줄이 없다 | 가계부에 「면담 · 접대」 줄을 넣을 때 `P.appt.paid`(누적) · `led`(최근 120건)를 읽으면 된다 |
| **관계 수치** | `P.dlg.x.rel`(대화 엔진)을 같은 모양으로 읽고 더한다. 대화 엔진이 없으면 `P.appt.relx` | 직원(`of:<id>`)과의 관계를 이 층에서 바꾸지 않는다 |

## 5. 규칙

- 면담만으로 돈 · 지분 · 계약이 생기지 않는다. 실제 행동은 기존 엔진 함수만 부른다(지금: `MM.duelStart`, 인재 `known`).
- 시장 난수를 쓰지 않는다(시드 · 날짜 · ID 해시). 플레이어가 아무것도 하지 않으면 장부 · 시장 · 라이벌 결과가 같다 — `tools/qa/appt/t-appt-1.js` [1].
- `MM.advance` · `MM.icAction`을 감싼다. index.html에서 대화 엔진 뒤에 둔다.
- 새 인물 키 접두어 `tl:`(인재)는 공통 인물 ID(H1)가 오면 옮긴다.
