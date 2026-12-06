# 업종 모듈 개발 가이드 — 다른 세션이 미용실 · 학원 · 게임 개발사 등을 만들 때

창업자 지시 2026-12-06 §4 · §6. 이 가이드를 지키면 다른 파일을 고치지 않고 업종 하나를 전용 미니타이쿤으로 만들 수 있고, 대출 · 가치평가 · 법인 전환 · 상장은 그대로 동작한다.
참고 구현: 과외 `js/solo.js`·`js/ui-tutor.js`, 프리랜서 `js/solo-fl.js`·`js/ui-solo2.js`, 콘텐츠 `js/solo-dg.js`, 커머스 `js/solo-ec.js`·`js/ui-ec.js`.

## 0. 세션 분담 (창업자 제안 2026-12-06)
| 분야 | 업종 | 착수 | 선행 |
|---|---|---|---|
| 디지털 · 개인사업 (지금 세션) | 과외 · 프리랜서 · 콘텐츠 · 커머스 + 이동식 판매 · 무인 판매기 | 계속 | 노점 · 자판기는 공급망 v0 |
| INDUSTRIAL REVOLUTION | 공통 생산 · 재고 · 공급망 | V8.7-1 완료(8.7.0: 유통기한 · 매입 · 납품 계약). 다음 생산 레시피 | [supply-chain-interface](supply-chain-interface.md) — 전담 세션 없음, 지금은 커머스 이어받은 스레드가 맡음 |
| FOOD & RETAIL | 외식 6 · 소매(무인 매장 · 편의점 · 약국 · 패션 · 백화점) | 공급망 인터페이스 뒤 | 유통기한 재고 · 매입 계약 |
| SERVICE TYCOON | 미용실 · 학원 · 동물병원 | 지금 설계 가능 | 공통 서비스 모듈(미용실에서 처음 뽑는다) |
| CREATIVE INDUSTRIES | 출판사 · 게임 개발사 | 지금 설계 가능 | 콘텐츠 · 프리랜서 모델 재사용 |
| FACILITY TYCOON | 헬스장 · 스터디카페 · PC방 · 영화관 · 호텔 | 공통 시설 모듈 뒤 | 수용량 · 예약 모듈 |
| CORPORATE TYCOON | STEP 2 기업 6개 산업 | 지금 설계 가능 | [corporate-tycoon](corporate-tycoon.md) C-1 |

## 1. 파일 · 이름
- 엔진 `js/solo-<업종>.js`(DOM 없음), 화면 `js/ui-<업종>.js`. index.html에서 엔진은 `js/solo-ec.js` 뒤, 화면은 `js/ui-ec.js` 뒤에 넣는다.
- 상태는 브랜드 객체의 업종 칸 하나(`b.tu` · `b.fl` · `b.dg` · `b.ec`처럼 두 글자). 저장은 자동(P.sb 안).
- 시험 `tools/qa/fable/tsolo<N>.js`(엔진) · `uisolo<N>.js`(브라우저) — 번호는 저장소에서 비어 있는 것.

## 2. 엔진 계약 (전부 지켜야 회계 · 저장이 하나로 유지된다)
```js
(MM.SOLO_U = MM.SOLO_U || {}).<k> = (G, b) => ({ rev, cg, fixed, profit, margin, roy: 0 });  // 이번 결산 매출 · 비용 (단위당: rev/b.own, fixed/b.own)
(MM.SOLO_L = MM.SOLO_L || {}).<k> = (G, b) => 사장시간 / 100;                                  // 모든 1인 사업 · CAREER와 합산 (MM.sbLabor)
(MM.SOLO_V = MM.SOLO_V || {}).<k> = (G, b) => 실물 자산 원가;                                  // 재고 · 장비 등 (없으면 생략)
const adv0 = MM.advance; MM.advance = G => { const res = adv0(G), S = G.P.sb; if (!S || !S.lab || S.lab.d !== G.M.day || S.<x>D === G.M.day) return res; S.<x>D = G.M.day; /* 업종의 한 달 */ return res; };
```
- **점포 결산 직후 한 번**: `S.lab.d === G.M.day`일 때 업종의 한 달을 돈다. 다음 결산에 받을 돈은 업종 칸에 적어 두고(`rcv`), `SOLO_U`가 그것을 돌려준다.
- **인원**: 직원 · 강사 · 개발자 수가 바뀌면 반드시 `MM.sbSetOwn(b, 1 + 인원)` — 상권별 점포 수와 맞춘다(안 맞추면 감사 실패).
- **감싸기**: `MM.sbOpen/sbShut`(「+1/−1」을 업종 행동으로), `MM.sbFranchise`(가맹이 말이 안 되면 막기), `MM.sbFound`(창업 직후 업종 칸 만들기 · 시작 조건 `o` 받기), `MM.sbAudit`(업종 상태 감사 추가).
- **옛 저장**: 업종 칸이 없는 브랜드는 `ensure()`에서 만든다. 지난 매출로 고객 · 계약을 이어받되, **실물 자산을 지어내지 않는다**(순자산이 갑자기 늘면 안 된다).
- **사장 시간 · 피로**: `MM.sbLabor(G)` = { r(업무량), eff, strain } · `MM.sbFatigue(G)`(0~1, 사람 한 명) · `MM.sbFatigueBand(r)`. 구간: ≤70% 여유(실력↑) · ~100% 안정 · ~135% 피로 누적 · ~170% 품질 저하 · 그 위 해지 · 탈진. 업종은 이 값을 읽어 품질 · 이탈에 반영한다(새 시간 엔진 금지).
- **재고 · 공급**: `js/supply.js`의 기록 형식과 함수만 쓴다. 유통기한은 로트 함수(`MM.lotInit/lotAdd/lotTake/lotAge`), 매입 · 납품 계약은 `MM.pcMake` · `MM.scOffer` 형식(8.7.0). 회계 규칙 · 쓰는 법은 [supply-chain-interface](supply-chain-interface.md).
- **난수**: 판(seed) · 브랜드 · 날짜로 고정(`MM.rng(h32(G.M.seed, '<x>', b.id, M.day))`) — 같은 판이면 같은 결과, 다시 시도해 결과를 바꿀 수 없게.
- **사람**: 공통 인물 ID(HUMAN FACTOR) 전에는 업종 안 가벼운 기록(`pid: null` 자리만). 대사는 talk.js 표준 — 대사 엔진을 새로 만들지 않는다.

## 3. 화면 계약
- `UI.<x>Card = x => html | null` 를 만들고, ui-l.js `brand()` 맨 앞 분기 한 줄과 `c12` 조건에 업종 칸을 추가한다(이 두 줄만 고친다).
- 창업 창: `UI.act.sbFoundAsk`를 감싸 업종의 시작 조건을 고르게 하고 `sbFoundSolo`로 `MM.sbFound(G, k, name, 'std', 0, o)` 호출.
- 탭은 업종의 동사로(OVERVIEW · OPERATIONS · PRODUCTS · STAFF · MARKETING · EVENTS · EXPANSION · FINANCE · AUTOMATION 중 필요한 것만, 작을 땐 적게).
- 아래쪽 단추: 법인 전환 · 투자 유치 · 상장 준비 · 평가 내역 · 사업 넘기기 — 점포 장부 동작(`sbIncAsk` · `sbStakeAsk` · `sbIpoAsk` · `sbValAsk` · `sbSellAsk`)을 그대로.
- `biz-models.js`의 그 업종에 `own: 1`.

## 4. 진행도 12항목 (business-models.md 현황표에 업종마다 적는다)
전용 수익 모델 · 전용 경영 UI · 상품/서비스 종류 · 실제 경영 행동 · 미니 이벤트 · 추가 수익 사업 · 인력 · 위임 · 자동경영 · 법인 전환 · 공급망 연결 · 장기 밸런스 · 플레이 검증.
「전용 수익 모델 ○」만 전용 모델 구현으로 센다. 이름만 바꾼 업종은 △. 효과 없는 단추 · 이름만 다른 사건으로 숫자를 채우지 않는다.

## 5. 검증 · 배포 (매 릴리스)
- 엔진 시험: 창업 → 첫 매출, 전략별 결과 차이(최소 2개), 과잉 투자 · 과잉 고용 손실, 실패 → 회복, 감사 0, 저장 · 복원 동일, 옛 저장 이어받기, 법인 전환.
- 브라우저 시험: 새 게임에서 실제 창업 창으로 개설, 탭 · 핵심 단추를 실제로 누르기, 폭 1280 · 390, 콘솔 오류 0, 맞지 않는 점포 조작이 안 보이는지. (폭 시험 ≠ 실제 휴대폰)
- 회귀: `npm test` · `tsolo1~3` · `tbal` · `tbal2` · `tval` · `uisolo` · `uisolo2`.
- 배포: 세션 브랜치 → main 최신 합치기 → `tools/deploy.sh`(main · gh-pages) → Pages build.js id 재조회 → 아티팩트는 해시가 다른 파일만 → `docs/BUILDS.md` · `CHANGELOG.md` · Airtable(기존 레코드에 줄 덧붙이기, 지우거나 줄이지 않기).
