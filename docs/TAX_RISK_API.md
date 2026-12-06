# TAX · RISK 기술 인터페이스 — INNER CIRCLE · 메신저 세션용

빌드 8.6.31부터. 엔진: `js/ptax.js`(개인 세제) · `js/threat.js`(위험 · 사건). 설계: [personal-tax-design](personal-tax-design.md) · [threat-design](threat-design.md).

**역할 나누기**

| 누가 | 하는 일 |
|---|---|
| 이 두 엔진 | 소득 분류 · 세액 계산 · 정산 · 납부 · 가산금 / 노출도 · 징후 · 사건 · 피해와 회수의 장부 반영 · 외부 계약형 예방 수단 |
| INNER CIRCLE (`js/office.js` 등) | 세무사 · 경호실장 · 경호원 · 경호시설 **사람과 시설 자체**, 그들의 급여 · 건설비 · 능력 · 대사. 아래 함수로 값을 읽고, 플레이어 대신 실행한다 |
| 메신저 · 대사 엔진 | `P.prev` 사건 기록을 **읽기만** 한다. 문장은 대사 원고가 고른다 |

세무사를 고용했다는 이유만으로 세금이 줄지 않는다 — 엔진에는 「고문 할인」이 없다. 고문이 할 수 있는 일은 아래 조회 결과를 보여 주고, 플레이어가 승인한 기존 기능(매도 · 기부 · 법인 전환 · 납부)을 대신 누르는 것이다.

---

## 1. 개인 세제 `P.tax`

`P.tax`가 없으면 세제가 없는 게임이다(세제 도입 전 저장 · SANDBOX · 캠페인). 모든 함수는 그때 `null` · `[]` · `{ ok: false }`를 돌려준다.

### 1.1 상태 확인 · 켜고 끄기

| 함수 | 돌려주는 것 |
|---|---|
| `MM.taxOn(G)` | 지금 과세 중인지 |
| `MM.taxEnable(G, true)` | 기존 저장에 오늘부터 적용. 오늘까지의 평가이익은 면제 한도(`gf`)로 남는다 |
| `MM.taxEnable(G, false)` | 끄기 — 세제 도입 전 게임(`T.opt`)과 SANDBOX만 |
| `MM.taxSync(G)` | 마지막 관찰 뒤의 거래 · 소득을 지금 읽어 들인다. 여러 번 불러도 같다. 아래 조회 함수는 스스로 부른다 |
| `MM.taxAudit(G)` | 감사 오류 목록 |

### 1.2 세무 자문 기능 6종 (지시 A3)

| 기능 | 함수 | 주요 값 |
|---|---|---|
| 예상 세금 조회 | `MM.taxForecast(G)` | `now`(지금까지의 실제 세액 계산) · `yearEnd`(근로 · 사업 · 임대를 남은 기간에도 같은 속도로 번다고 본 연간 추정 — 양도소득은 늘려 잡지 않는다) · `monthly`(월 환산) · `settle`(정산일) · `dueBy`(납부 기한) · `unpaid` |
| 세무 보고서 | `MM.taxReport(G, y?)` | `income`(근로 · 사업 · 임대 · 기타) · `capital`(금융투자 · 지분 · 부동산) · `financial`(배당 이자 총액 · 원천징수) · `exempt` · `donation` · `r`(세액 계산) · `rate`(원천징수 포함 실효세율) · `final`(확정 여부). `y`를 주면 그 해의 확정 보고서(최근 12년) |
| 납부 자금 확보 | `MM.taxFunding(G)` | `need = due + est` · `cash`(주문 가능 현금) · `liquid`(바로 팔 수 있는 상장 자산) · `gapNow` · `gapAll` · `nextDue` · `nextIn` · `monthly`(달마다 떼어 둘 돈). 실제 자금 마련(매도 · 위탁 회수)은 INNER CIRCLE이 기존 주문 · 패밀리오피스 기능으로 한다 |
| 과세 구조 비교 | `MM.taxCompare(G, profit, other?)` | 한 해 세전 이익 `profit`을 `personal`(개인 사업, 누진) · `corpDiv`(법인세 22% 뒤 전부 배당 15.4%) · `corpKeep`(법인에 유보)으로 벌 때의 `tax` · `net` · `rate`, `better`, `even`(개인과 법인 배당이 같아지는 이익, 없으면 null) |
| 세금 일정 관리 | `MM.taxCalendar(G)` | `[{ d, in, kind, amt }]` — `kind`: `due` 납부 기한(`plan: 1`이면 예정) · `late` 밀린 세금 · `month` 월간 예상 갱신 · `settle` 연간 정산 · `cfExpire` 이월결손금 소멸 |
| 공제 · 절세 전략 검토 | `MM.taxStrategies(G)` | `[{ k, save, amt, risk, … }]` — `harvest` 손실 실현 · `capRoom` 남은 양도 공제 · `donate` 기부금 공제 여력 · `incorp` 법인 전환 검토 · `cfExpire` 소멸 예정 결손금 · `home` 거주 주택 비과세. 모든 항목에 `risk`(유의 사항)가 있다. 실행은 하지 않는다 |

화면용 묶음: `MM.taxView(G)` — `on` · `year` · `left`(정산까지 거래일) · `y`(올해 누계) · `est`(세액 계산) · `unpaid` · `bills[]` · `late` · `auto` · `gf` · `cf` · `defer` · `hist[]` · `led[]` · `paid` · `pen` · `back` · `k`(난이도 세율 배수) · `cpi`.

### 1.3 실행

| 함수 | 내용 |
|---|---|
| `MM.taxPay(G, amt?)` | 고지된 세금 납부(오래된 것부터, 주문 가능 현금 안에서). `MM.flow`로 투자 계좌에서 나간다 |
| `MM.taxAuto(G, on)` | 자동 납부. 켜면 현금이 고지액 이상일 때 바로 낸다. 꺼도 기한일에는 있는 만큼 빠져나간다 |
| `MM.taxDeduct(G, 'don', amt, memo)` | 다른 엔진(재단 · 사회 환원)이 기부금 공제 대상 지출을 알린다. 대학 설립 기금 · 기부(`acFound` · `acDonate`)는 이미 연결돼 있다 |
| `MM.taxCalc(G, Y?)` | 누계 객체 `Y`(없으면 올해)로 세액만 계산. 「만약」 계산에 쓴다 — 상태를 바꾸지 않는다 |

### 1.4 다른 엔진이 지켜 줄 것

- 개인 돈의 출입은 지금처럼 `MM.flow` · `MM.bizPay(G, 'me', …)`로. 세제는 각 엔진의 기록을 읽는다 — 아래 기록의 모양을 바꾸면 `tools/qa/tax/t200.js`가 깨진다: `P.trades[].{id,side,pnl,fee,tax,qty,sym}` · `P.incomeLog[].{d,gross,tax,net,kind}` · `P.re.led[].{d,net}` · `P.re.sold[].{d,price,got}` · `P.sb.brands[].{put,got,hist[].{d,net,mine},cid,d}` · `P.sb.closed[].{d,name,put,got}` · `P.biz.cos[].{put,got,par,owner,dead,kind,sb,d0,acq,tick,listed}` · `P.biz.closed[].{d,name,owner,put,got}` · `P.priv.done[].{d,cost,got}` · `P.fundFees` · `P.hold.inc`.
- 새 **근로소득**(급여 · 보수)을 만들면 `P.incomeLog`에 `{ d, sym: 'CASH', kind, net, cat: 'wage' }`로 남긴다 → 8% 원천징수 뒤 종합소득에 합산된다. (지금은 경영 계약 보수 `…경영 보수` · `…경영 성과급`을 이름으로 알아본다.)
- 새 처분 경로가 기록을 남기지 않으면 `js/ptax.js`의 「함수 감싸기」 절에 추가한다.

---

## 2. 위험 · 사건 `P.risk`

### 2.1 경호 인터페이스 (지시 B3)

`MM.riskView(G)`가 돌려주는 값:

| 지시 항목 | 필드 | 내용 |
|---|---|---|
| 개인 위험 수준 | `level` | `{ p, p12, score, grade }` — 한 달 · 1년 안에 사건이 날 가능성(투자 제안 제외), 등급 0 해당 없음 ~ 4 심각 |
| 자산 보안 수준 | `assetSec` | 도난 · 침입 · 시설 사고 예방 효과의 평균(0~100) |
| 시설 보안 요구도 | `facNeed` | `{ need, have, ext }` — 권장 시설 보안 단계(0~3), 지금 계약 단계, INNER CIRCLE이 알린 시설 보호 수준 |
| 사건 발생 가능성 | `hazards[]` | 종류마다 `{ k, ko, x(노출도 0~1), why[[원인, 값]], pv(예방 효과), p(한 달 확률), busy }` |
| 위험 경고 | `warn[]` | 징후 단계 사건 `{ id, k, ko, sign, why, tg, due, in, hard }` (투자 제안은 `tg.ask · mult · name · known`) |
| 예방 효과 | `hazards[].pv` · `prot[]` | `prot[]`: 외부 계약 `{ k, ko, lv, cost(월), up(한 단계 올린 월 비용) }` |
| 대응 비용 | `MM.riskOptions(G, id)` · `cost` · `tot` | 사건별 선택지 `[{ k, ko, d, cost }]`, `cost.month/year/check`, 누계 `tot.{prot,resp,loss,ins,rec,coLoss,coResp,coRec,inv}` |
| 사건 해결 상태 | `open[]` · `done[]` | `st`: `sign` → `open` → `done`. `res`: `averted` 무산 · `resolved` 해결 · `rejected` · `expired` · `paid`. `loss` · `ins` · `rec` · `cost` · `claim` · `paid` · `resp` · `end` |

그 밖에 `rep`(평판 0~100, 위험 엔진 내부용) · `pub`(사회적 노출 0~1) · `leak` · `heat` · `check`(남은 거래일) · `flag`(비리 정황이 드러난 비서실 직원 ID → 날짜).

### 2.2 INNER CIRCLE이 부르는 함수

| 함수 | 내용 |
|---|---|
| `MM.riskGuard(G, src, lv)` | **경호 인력 · 경호 시설의 보호 수준을 알린다.** `src`는 출처 이름(예: `'guard'`, `'facility'`), `lv = { person, asset, fac, cyber, staff, legal }` 각 0~1. 다시 부르면 그 출처 값을 덮어쓰고, `null`을 주면 지운다. 비용 · 급여 · 건설비는 부르는 쪽 장부에서 낸다(이 엔진은 받지 않는다). 효과: `person` 사칭 · 침입 / `asset` 도난 / `fac` 침입 · 시설 사고 · 도난 / `cyber` 개인정보 · 기밀 · 사칭 / `staff` 내부자 비리 · 기밀 / `legal` 분쟁 · 투자 제안 · 평판. `legal ≥ 0.5`면 투자 제안이 검증된 채로 온다 |
| `MM.riskProt(G, k, lv)` | 외부 계약 단계(0~3) 바꾸기. `k`: `sec` 시설 보안 · `ins` 보험 · `acc` 접근 권한 · `vault` 자산 보관 · `audit` 내부 감사 · `vet` 직원 검증 · `er` 비상 대응 |
| `MM.riskCheck(G)` | 보안 점검(1회, 1년 효과) |
| `MM.riskRespond(G, id, k)` | 사건 대응 실행. `k`는 `MM.riskOptions`가 준 것만 |
| `MM.riskEnable(G, on)` · `MM.riskOn(G)` · `MM.riskAudit(G)` | 켜기 · 상태 · 감사 |

겹쳐 만들지 않기: 경호원 · 경호실장 · 경호시설(`MM.FAC_SOON`의 「경호시설」)은 INNER CIRCLE이 만들고 `riskGuard`로만 연결한다. 이 엔진의 `sec` · `vault` 등은 사람도 건물도 없는 **외부 용역 계약**이다 — 둘은 곱으로 합쳐지므로(상한 92%) 같이 써도 된다.

이미 반영되는 기존 상태: 저택 보관 시설(`vault` · `gallery` · `garage`)에 전시한 소장품은 도난 노출에서 빠진다(`MM.facShow`), 법률고문(`legal`)이 있으면 분쟁 · 투자 제안 예방 +15%, 집사(`butler`)가 있으면 시설 사고 예방 +15%, 세금 체납(`P.tax.late`)은 재산 분쟁 · 평판 위기의 원인이 된다.

---

## 3. 사건 기록 `P.prev` — 메신저 · 대사 엔진용 (지시 B4)

`P.icev`([IC_EVENTS](IC_EVENTS.md))와 같은 모양이다. 최근 300건. **문장은 없다.**

```js
P.prev = { seq: 12, list: [
  { id: 11, d: 1530, kind: 'risk.sign', who: null, data: { inc: 4, k: 'theft', due: 1570, x: 0.42, pv: 0.12, tg: { item: 37, name: 'AURELIAN 퍼페추얼 캘린더' } } },
  { id: 12, d: 1533, kind: 'risk.hit', who: { src: 'office', key: 'OF3', name: '우세린', role: 'chief', pid: null }, data: { inc: 5, k: 'insider', loss: 90000000, ins: 0, claim: 0, until: 1575 } } ] }
```

읽기: `MM.prEvents(G, sinceId)`. 종류 목록: `MM.PR_EV_KINDS`. 쓰기(`MM.prEvent`)는 이 두 엔진만 한다.

| 종류 | 언제 | data |
|---|---|---|
| `tax.on` | 세제 적용 시작 | opt(기존 저장에서 켬), gf(면제 한도), k(세율 배수) |
| `tax.bill` | 연간 정산 고지 | y, amt, due, comp, cap, fin, prepaid |
| `tax.refund` | 환급 | y, amt |
| `tax.paid` | 납부 | amt, auto, left |
| `tax.late` | 기한 넘김 | y, left, pen |
| `tax.clear` | 체납 해소 | — |
| `risk.on` | 위험 엔진 시작 | opt |
| `risk.sign` | 징후(경고) | inc, k, due, x, pv, tg |
| `risk.offer` · `risk.offer.end` | 투자 제안 도착 / 끝(res: reject · expired · paid) | inc, tg{ask, mult, name, known} / res, got |
| `risk.averted` | 징후가 무산 | inc, k, res |
| `risk.hit` | 사건 발생 | inc, k, loss, ins, claim, until |
| `risk.respond` | 대응 선택 | inc, k, a, cost, end, known |
| `risk.resolved` | 해결 | inc, k, res, loss, ins, rec, cost, paid |
| `risk.prot` | 예방 계약 변경 · 끊김(lapse) | k, lv, cost |

`who`는 사람이 얽힌 사건에만 붙는다: `{ src: 'office', key: 직원 ID, name, role, pid }`. `pid`는 HUMAN FACTOR H1의 공통 인물 ID 자리다 — 지금은 `null`, 공통 인물 체계가 생기면 `key`로 찾아 채운다. 외부 AI API는 쓰지 않는다.

---

## 4. 공용 지점 (병렬 개발)

| 곳 | 바뀐 것 |
|---|---|
| `index.html` | `js/wealth.js` 뒤에 `js/ptax.js` · `js/threat.js`, `js/ui-q.js`(LIVE MESSENGER) 뒤에 `js/ui-tax.js` |
| `js/ui-core.js` | `NAV` 끝에 `['tax', 'landmark', 'Tax & Security', '세금·위험 관리']` 한 항목 |
| 엔진 등록 | `MM.advance` · `MM.newGame` · `MM.wealth`(`taxDue` 필드만 추가 — 합계는 그대로)를 감싼다. 감싼 함수: `lxSell` · `lxSellHome` · `holdSell` · `acDonate` · `acFound` |
| 저장 | 새 키 `P.tax` · `P.risk` · `P.prev`. 저장 형식 번호(`fmt`)는 그대로 — 키가 없으면 꺼진 게임으로 읽는다 |
| 설정 | `cfg.tax` · `cfg.risk` (`true` 강제 켬 · `false` 강제 끔 · 없으면 기본: 자유 플레이 새 게임에서 켬, SANDBOX · 캠페인은 끔) |
| 시험 번호 | `tools/qa/tax/` — t200~t209 |
