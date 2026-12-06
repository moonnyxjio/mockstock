# WORLD FOUNDATION — 공통 엔진 전수 조사 · 소유 · 연결 계약 (INNER CIRCLE VIII P0, 2026-12-06)

지시 원문: [specs/directive-2026-12-06-inner-circle-8.md](specs/directive-2026-12-06-inner-circle-8.md). 전체 기능 원장은 총괄 세션의 [STATUS](STATUS.md)(브랜치 `claude/status-board`)가 정본이고, 이 문서는 **공통 엔진**만 다룬다. 기준: main `255c3da` (8.6.32) + 관련 브랜치, 코드 직접 대조.

## 1. 공통 엔진 현황

| 엔진 | 상태 (코드 기준) | 어디 | 소유 세션 |
|---|---|---|---|
| 공통 인물 (COMMON PERSON) | **브랜치에만 있음** — 등록소 `P.hf` (인물 ID · 생애 기록 · 관계 10지표 · 성격 7축 · 기억). 읽기 전용, 원래 엔진의 키(`rv:` `of:` `fo:` `tl:`)를 묶는다. 8.6.30 PR 대기(배포 권한 거절) | `claude/human-factor-h1` `js/people.js` | HUMAN FACTOR |
| 공통 계약 (UNIVERSAL CONTRACT) | **없음.** 계약은 엔진마다 따로: 비서실 고용(`P.office.staff` pay · offer), 패밀리오피스 책임자(`P.fo.mgr.contract` 기간 · 위약금), 대학 교수(`academy`), 경영 계약(`gov`), 스톡옵션(`talent` · `group`), 투자(`P.priv`) | 각 엔진 | **미정 → INNER CIRCLE 제안**(아래 3) |
| 건강 · 생활 (HEALTH & WELLBEING) | **없음.** LIFE 만족도(`P.lx` sat)는 화면 · 생활 등급 이름에만 쓰인다 — 게임 결과를 바꾸지 않는다 | `js/life.js` | **미정 → 신규 전담 세션 제안** |
| 위협 · 보안 (THREAT & SECURITY) | **main 배포** (8.6.31): 노출도 · 징후 · 사건 · 장부 반영 · 외부 보안 계약(`js/threat.js`), 개인 세제(`js/ptax.js`). 이번 빌드에서 경호원 · 경호실장 · 경호시설을 `MM.riskGuard`로 연결 | `js/threat.js` | 개인 세제 · 위협 세션 (사람 · 시설은 INNER CIRCLE) |
| 이동 · 공간 (MOBILITY & LOCATION) | **없음.** 일정은 있다(APPOINTMENTS — 날짜 · 장소 종류 · 대리 참석), 위치 · 거리 · 이동 시간은 없다 | `js/appt.js` | **미정 → APPOINTMENTS 세션 제안** |
| 일정 · 면담 · VIP | **main 배포** (8.6.24 · 8.6.32): 일정 · 면담 · VIP 접근 · 내가 여는 행사 — 장소로 `MM.facVenues`를 읽음 | `js/appt.js` | APPOINTMENTS & VIP ACCESS |
| 대화 · 메신저 | **main 배포**: 대화 엔진 · 발동 등록(`cxDeclare` / `cxEmit`) · 인물 키 종류 | `js/talk.js` | NPC EXPERIENCE |
| 저택 시설 | **main 배포**: 시설 10종 · 상태 · 확장 · 잔존가치 · 장소 인터페이스 `MM.facVenues` | `js/mansion.js` | INNER CIRCLE |

## 2. 기능 분류 (지시 0장)

| 분류 | 항목 |
|---|---|
| 완전히 작동 | 패밀리오피스 위임 · 결재 · 메신저 결재(`MM.icAction`), 비서실 명령 · 고용, 저택 시설 건설 · 확장 · 잔존가치, 일정 · 면담 |
| 개별 시스템 안에서만 | 책임자 · 직원 · 교수 · 임원의 고용 계약(서로 다른 구조), 관계 수치(대화 엔진 `P.dlg.x.rel`과 APPOINTMENTS가 같은 저장소를 씀) |
| 공통 엔진은 있으나 미연결 | 공통 인물 등록소 ↔ 각 엔진(브랜치, main 미병합) · 세무사(개인 세제 조회를 보여 주는 비서실 역할 — 아직 없음) |
| UI만 있고 효과 없음 | LIFE 만족도 → 정원 · 극장 · 수영장 효과(만족도만 올림) |
| 데이터 · 연결 지점만 | `MM.facVenues`(장소 목록 — APPOINTMENTS가 아직 새 시설을 안 읽음), CIO 기억 `P.fo.mgr.mem`(대화 조건으로 아직 안 씀), `MM.FEATURE.soon` 기능 스위치 |
| 완전히 미구현 | 공통 계약 · 건강 · 이동 엔진, NPC끼리의 독립 관계 · 친구 · 가족(HUMAN FACTOR H3 · H4), 체육시설 · 영빈관 · 격납고 · 헬리패드 |
| 다른 세션에서 진행 중 | HUMAN FACTOR H1(인물 등록소) · 콘텐츠 공장(공식 원고 인수) · PERF · 총괄 현황표(STATUS) |

## 3. 소유 · 연결 계약 (제안 — 각 세션이 동의하면 확정)

**공통 계약 엔진 → INNER CIRCLE 세션.** 이유: 고용 계약의 대부분(비서실 · 책임자)이 이 세션 코드이고, 특별 계약 8종이 여기서 나왔다. 다른 엔진은 어댑터만 단다(자기 계약을 공통 객체로 등록 · 이행 이벤트를 받음). 객체 초안:
```js
P.ct = { seq, list: [{ id, kind, a: 'me', b: '<인물 키>', st: 'offer|counter|active|ended|breach', d0, d1, base, bonus: { kind, rate, hurdle }, equity, rights, duties, pay: 'monthly', renew, end: { notice, penalty }, hist: [] }] }
// MM.ctOffer(G, draft) → NPC 판단(성격 · 시장 가치 · 신뢰 · 재정 · 대안) → accept | counter | reject
// MM.ctPay(G) 달마다 이행(개인 · 법인 장부 중 한 곳만), MM.ctBreach · ctEnd · ctRenew
```
선행: 공통 인물 등록소(당사자 키 · 성격 · 신뢰). H1이 main에 들어온 뒤 시작한다. 그 전에는 지금 계약을 그대로 둔다(중복 객체를 만들지 않는다).

**건강 · 생활 → 신규 전담 세션(제안).** 인물(공통 인물 ID)에 붙는 상태(체력 · 피로 · 스트레스 · 수면 · 신체 · 정신 · 질병 · 회복력 · 생활습관)와 생활 루틴. INNER CIRCLE이 줄 것: `MM.facVenues(G, use)`의 쓰임새 · 수용 인원 · 상태, 시설 사용 기록(아래). 받을 것: `MM.hwUse(G, who, venue, hours)` 같은 사용 함수 — 효과 계산은 건강 엔진이 한다(시설 소유만으로 보너스를 주지 않는다).

**이동 · 공간 → APPOINTMENTS 세션(제안).** 일정이 장소를 이미 갖고 있으므로, 거리 · 이동 시간 · 이동수단을 일정 엔진 옆에 둔다. INNER CIRCLE이 줄 것: 차고 · 격납고 · 헬리패드 · 운전기사(시설 · 직원), 받을 것: `MM.mvTime(G, from, to, mode)`.

**위협 · 보안 → 개인 세제 · 위협 세션(이미 소유).** INNER CIRCLE: 경호원 · 경호실장(비서실 역할) · 경호시설(저택)을 이번 빌드에서 `MM.riskGuard('guard' · 'facility')`로 연결 — [TAX_RISK_API](TAX_RISK_API.md) 그대로. 남은 것: 세무사(개인 세제 조회 6종을 보여 주는 역할).

**공통 인물 → HUMAN FACTOR(이미 소유).** INNER CIRCLE이 할 것(H1 main 병합 뒤): 책임자 · 직원의 성향 · 능력을 등록소 `pers`와 맞추기(지금 패밀리오피스 성향 5종 · 직원 tone 3종은 각 엔진 값), 독립 창업(`MM.bizFound`의 주인 = 인물 ID).

## 4. 이 세션(INNER CIRCLE)이 이번에 한 것 — 8.6.34

- **P0 QA-13** 연봉 직접 조정과 반응: 당사자(성향 원칙형 의심 · 정서형 열의 · 실리형 해이 — 명령 기간 · 실패율 · 이직 제안에 실제 반영), 다른 직원(질투 · 형평성 인상 요구 6주), 비서실장 경고(시장 5배 이상), 삭감, 지급 여력 경고, 메신저 연락(`of_pay_*`, 임시 대사).
- **QA-14** 비서실 등급 보상(LV1 명령 기간 −5% · LV2 동시 명령 +1 · LV3 명령 기간 −10%와 후보 3명)과 조건별 진행도 · 예상 기간 · 다음 보상. **QA-10** 명령 카드 넘침, **QA-11** 기능 스위치 `MM.FEATURE.soon`, **QA-12** 패밀리오피스까지 경로.
- **P5(INNER CIRCLE 몫)** 경호원 · 경호실장 · 경호시설 → 위협 엔진 보호 수준. 보호는 확률을 줄일 뿐 없애지 않는다(외부 계약과 곱, 상한 92%).
- **지시 1장** 책임자 능력 10가지 분리(성향과 독립) · 국면 특기(호황형 · 불황형) · 후보 화면은 추정치(허세형 부풀림), 1년 뒤 실제. 직접 투자자의 분할 주문(`js/split-order.js`). 비교 지표에 변동성 · 위험 조정 · 중앙값 · 분포 · 이긴 비율 · 중단 비율.

## 5. 장기 시뮬레이션 계층 (지시 11장)

HUMAN FACTOR H1이 이미 「인연 없는 사람은 집계 · 5년 뒤 요약본(stub)」을 쓴다. 공통 계약 · 건강도 같은 원칙: **활성 계약 · 플레이어와 인연이 있는 인물만 매일 · 달마다 계산**, 나머지는 끝난 기록만 남긴다. 50년 진행 측정(PERF 세션 도구)은 각 엔진 병합 때마다 다시 잰다.
