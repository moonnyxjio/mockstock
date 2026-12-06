# INNER CIRCLE 사건 기록 `P.icev` — 메신저·대사 엔진 연결용

빌드 8.6.8부터. **경제 엔진(비서실 `js/office.js`, 패밀리오피스 `js/family.js` · `js/wealth.js`)이 쓰고, 대사·메신저 엔진은 읽기만 한다.** 사건에는 문장을 넣지 않는다. 문장은 대사 원고(CAPITALISM & IDIOTS)와 메신저 쪽이 고른다. 외부 AI API는 쓰지 않는다.

```js
P.icev = { seq: 42, list: [   // 최근 300건
  { id: 41, d: 1530, kind: 'fo.priv.propose',
    who: { src: 'fo', key: '5-1', name: '편하율', role: 'cio', persona: 'genius', style: 'quality', temper: 'bold', grade: 'S' },   // 8.6.12: 성향·등급   // 비서실이면 { src: 'office', key: 'OF3', name, role: 'chief' | 'sec' | … }
    data: { deal: 7, name: '루프AI', amt: 900000000, score: 72 } } ] }
```

읽기: `MM.icEvents(G, sinceId)` — `sinceId` 다음 사건들. 종류 목록: `MM.IC_EV_KINDS`.

| 종류 | 언제 | data |
|---|---|---|
| `of.cmd.done` · `of.cmd.fail` | 비서실 명령 완료·실패 | cmd, k(명령 키), res |
| `of.cmd.wait` | 결재가 필요한 명령 | cmd, k, cost |
| `of.offer` | 비서실 직원 이직 제안 | who, pay |
| `of.depart` | 비서실 직원 퇴사(이직·사직·은퇴·해고) | why |
| `of.report` | 비서실 월간 보고 | d, n, paid |
| `fo.priv.propose` | 비상장 투자·후속 투자 제안 | deal/inv, name, amt, score, follow |
| `fo.priv.invest` · `fo.priv.follow` | 투자 실행 | inv, name, amt |
| `fo.priv.exit` · `fo.priv.fail` | IPO·매각 회수 / 폐업 | name, how, cost, got |
| `fo.re.propose` | 부동산 매입·매각 제안 | name, amt, side |
| `fo.re.buy` · `fo.re.sell` | 부동산 실행 | name, amt / got |
| `fo.bonus` | 연간 성과 보수 | amt, alpha |
| `fo.raise.ask` | 연봉 인상 요청 | pct, pay |
| `fo.offer` | 책임자 이직 제안 | who, pay |
| `of.pay` (8.6.35) | 비서실 직원 연봉 조정 | from, to, mult(시장 대비), react: zeal · doubt · slack · ok · cut |
| `of.pay.peer` · `of.pay.ask` · `of.pay.ask.miss` · `of.pay.warn` (8.6.35) | 다른 직원의 질투 · 형평성 인상 요구 · 요구 무시 · 비서실장 경고 | peer, gap / pay / mult, cost |
| `fo.quit` · `fo.retire` | 책임자 사직·이직 / 은퇴 (8.6.23: 급여를 줄 현금이 없으면 why '급여 체불') | why |
| `fo.trade.ask` (8.6.12) | 자동 승인 한도를 넘는 증권 매수·매도 결재 | pid, sym, side, amt, act |
| `fo.alert` (8.6.12부터 실제로 씀) | 고점 대비 손실이 보고 기준을 넘음 | dd, limit |
| `fo.perf` (8.6.12) | 연간 성과가 시장보다 5%p(허세 강한 전문가는 2%p) 이상 | ret, bench, retG(비용 전) |
| `fo.quit.intent` (8.6.12) | 만족도 40 미만 — 사직 예고 | sat |
| `fo.strat.suggest` (8.6.12) | 책임자의 전략 변경 제안 (신중형: 손실 때 안정형으로 · 공격형: 상승장에 성장형으로 · 냉철한 천재·허세형은 거절당해도 석 달 뒤 다시) | from, to, why, dd, r63, insist, act |
| `fo.contract` (8.6.12) | 계약 갱신 | renew, until |

## 메신저가 읽는 방식 (8.6.15)

`js/talk.js`의 `icScan`이 매일 새 사건을 읽어 화자 `cio`의 대화를 연다(대화 트리거 `on: 'ic_<종류에서 fo. 뺀 이름, 점은 밑줄>'`, 예: `fo.trade.ask` → `ic_trade_ask`). 대화 값은 `MM.cxIcVars(G, e)`가 사건 데이터로만 채운다(금액은 `○억원`, 비율은 `+○.○%`). 대사 팩 스키마는 `docs/content/CONV_GRAPH_SPEC.md`, 조건 `persona` · `ic: 'open'`과 답장 `act: 'ic:<응답>'`이 추가됐다.

## 응답이 필요한 사건과 `MM.icAction` (8.6.12)

`data.act`가 있는 사건은 응답을 받는다. 메신저는 **`MM.icAction(G, eventId, act)`만 부른다** — 대사 출력만으로는 아무 거래도 일어나지 않는다.

| 종류 | act | 부르는 기존 엔진 |
|---|---|---|
| `fo.priv.propose` · `fo.re.propose` · `fo.trade.ask` | approve · reject | `MM.foApprove` (화면 결재와 같은 함수) |
| `fo.raise.ask` | accept · decline | `MM.pwRaise` |
| `fo.offer` | match · letgo | `MM.pwOffer` |
| `fo.strat.suggest` | accept · decline | `MM.pwStrat` |

- 처리된 사건에는 `done: { d, act, by }`가 붙는다. `by`: `messenger` · `screen`(FAMILY OFFICE 화면에서 처리) · `engine`(기한 만료). `done`이 있으면 메신저는 응답 단추를 그리지 않는다.
- 재검증(같은 일이 두 번 실행되지 않게): 이미 처리됨 · 결재가 사라짐(기한 한 달 지남 · 위임 해제) → `expired` · 위임 꺼짐(비상장·부동산) · 자산군 위임 꺼짐(주식·ETF·채권) · 위탁 현금 부족 → 실패 응답, 사건은 그대로(다시 시도 가능). 권한 검사는 `MM.foApprove` 안에 있어 화면 결재도 똑같이 막힌다.
- 반환: `{ ok, msg }`. 메신저는 `msg`를 그대로 보여 주거나 대사 원고의 결과 대사로 바꾼다.

종류에는 있지만 아직 쓰지 않는 것: `fo.report` (월간 보고는 화면 보고서로만 나간다).

성향(`persona`)별 연락 방식은 메신저·대사 쪽이 정한다. 경제 엔진은 성향에 따라 **무엇을 언제 알리는지**만 다르게 한다: 허세형은 작은 성과도 알리고, 냉철한 천재·허세형은 거절된 전략을 다시 꺼내며(`insist`), 책임자의 기억(`m.mem`: 인상 거절 · 제안 맞춤 · 전략 수락/거절)은 대사 엔진이 콜백에 쓸 수 있다. 별도 대사 엔진이나 외부 AI API는 쓰지 않는다.
기존 대사 엔진(`js/dialogue.js`)은 지금 비서실 상태(`P.office`)를 직접 읽는다. 이 기록을 쓰도록 옮길지는 메신저 담당 세션이 정한다.

## 일정 사건 `ap.*` (8.6.24, 일정 세션)

`js/appt.js`가 같은 기록에 `ap.req` · `ap.counter`(응답 `accept` · `decline`) · `ap.set` · `ap.refused` · `ap.declined` · `ap.due` · `ap.done` · `ap.missed` · `ap.expired` · `ap.cancel` · `ap.withdrawn`을 남긴다. `who.src = 'appt'`, `who.key`는 인물 키(`rv:` · `tl:` · `org:`). `MM.icAction`은 `ap.*` 사건이면 `MM.apAnswer`를, 그 밖에는 기존 처리기를 부른다. 메신저(`icScan`)는 아직 `ap.*`를 읽지 않는다 — [appointments-vip-1](appointments-vip-1.md) 「연결 지점」.

**세금 · 위험 사건(8.6.31)** 은 같은 모양의 다른 기록 `P.prev`에 쌓인다 (`MM.prEvents(G, sinceId)`, 종류 `tax.*` · `risk.*`) — [TAX_RISK_API](TAX_RISK_API.md) 3절. 두 기록은 `d`(날짜)로 합쳐 읽으면 된다. `id`는 기록마다 따로 센다. 8.6.37 추가 종류: `tax.prepay` · `tax.xfer` · `tax.raise` · `risk.probe` · `risk.fx`. 당사자 키는 대사 엔진의 인물 키(`of:` · `rv:` · `tl:`). 같은 사건을 대사 엔진 발동(`tax_*` · `risk_*`, `js/pr-talk.js`)으로도 보낸다 — [TAX_RISK_API](TAX_RISK_API.md) 5.6.
8.6.30: `ap.req`의 `act`에 `later`(며칠 뒤로 미루기) · `proxy`(직원을 대신 보내기, 행사 초청만)가, `ap.due`에 `later`(사람) · `proxy`(행사)가 더해졌다. 일정이 끝나면 답하지 않은 사건에 `done = { act: 'closed', by: 'engine' }`. [appointments-vip-3](appointments-vip-3.md).
