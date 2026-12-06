# 저택 시설 슬롯 `P.lx.fac` — 데이터 구조

INNER CIRCLE 3차(빌드 8.6.1)에서 만들었다. **저택 시설은 이 구조 하나만 쓴다.** UI RELEASE 2의 저택 배치도는 이 구조를 읽어 그리고, 새 저택 엔진을 따로 만들지 않는다.

## 상태

```js
P.lx.fac = {
  v: 1,
  seq: 7,              // 시설 id 발급 번호
  slots: [             // 지은 시설 (집마다 슬롯 수 이내)
    { id: 3, pid: 1,   // pid = LIFE의 L.props[].id (자가로 가진 집)
      k: 'gallery',    // MM.FAC_TYPES의 키
      lv: 1,           // 1~3
      st: 'ok',        // 'build'(공사 중) | 'ok'
      to: 2,           // 확장 공사 중일 때만: 목표 단계
      d0, done,        // 공사 시작·완공 거래일
      cond: 100,       // 상태 40~100. 효과·전시 절감에 곱한다
      spent: 4000000000 } // 이 시설에 쓴 돈(건설·확장·보수)
  ],
  led: [{ d, m, amt }], // 최근 80건 기록
  paid: 0,             // 시설에 쓴 돈 합계 = Σ spent + gone
  gone: 0,             // 철거·매각으로 사라진 시설의 spent
  mon: -1              // 마지막으로 월 처리한 달
}
```

옛 저장에는 없다. `MM.facState(G)`가 처음 부를 때 만든다.

## 정적 데이터

| 이름 | 내용 |
|---|---|
| `MM.FAC_SLOTS` | 집 등급(LIFE `MM.LX_HOMES` 키)별 슬롯 수: town 1 · villa 2 · pent 2 · mansion 6 · abroad 6 · castle 9 · island 12 |
| `MM.FAC_TYPES` | 시설 10종 (8.6.16: 극장 theater · 수영장 pool 추가 — 만족도 3 · 2), 처음 8종 (8.6.5: 연구실 경험치 15 → 6/단계, 플레이어 레벨이 높을수록 감소): library · lab · gallery · vault · garage · hall · garden · guest. 각 항목 `ko, cost, up, staff, days, sat, cats, cap, save, fx, d` |
| `MM.FAC_SOON` | 아직 없는 시설(체육시설 — 건강 시스템, 영빈관 — VIP·의전, 경호시설 — 경호, 전용기·헬기 — 이동)과 필요한 선행 시스템 |

## 함수

| 함수 | 용도 |
|---|---|
| `MM.facHomes(G)` | 시설을 지을 수 있는 내 집 목록: `{ p, H, n, used, live }` |
| `MM.facBuild(G, pid, k)` · `facUpgrade(G, id)` · `facRepair(G, id)` · `facDemolish(G, id)` | 건설 · 확장 · 보수 · 철거 |
| `MM.facShow(G, f)` | 그 시설에 전시된 소장품(분야가 맞는 물건을 비싼 순으로 수용량만큼): `[{ it, x }]` |
| `MM.facKeep(G)` | 월 유지비 `{ up, save, base, butler }`. LIFE `budget()`이 `keep += up − save` |
| `MM.facSat(G)` | 사는 집 시설의 만족도(최대 +10). LIFE `sat()`이 더한다 |
| `MM.facFx(G, key)` | 효과 합계: `ap` · `xp` · `scout` · `staff` |
| `MM.facView(G)` | 화면용 묶음 |
| `MM.facAudit(G)` | 감사: id 중복, 팔린 집에 남은 시설, 슬롯 초과, 단계·상태 범위, 지출 합계 |

## 다른 코드와 닿는 곳

- `js/life.js` 훅 두 줄: `budget()`의 유지비, `sat()`의 만족도. 시설이 없으면 0이라 결과가 바뀌지 않는다.
- `js/office.js`: 집사(`butler`) 한 명이 시설 6곳까지 맡는다 — 유지비 4~12% 절감(MASTER BUTLER 두 배), 매달 상태 +5. 맡는 사람이 없으면 매달 −3(최저 40). 연회장은 인재 스카우트 조사 인원 +, 게스트하우스는 묵는 직원의 만족도 +2/월 · 이직 제안 확률 절반.
- 집을 팔면(`lxSellHome`) 그 집의 시설은 다음 거래일에 사라진다. 8.6.16부터 건설비의 일부가 잔존가치로 집값에 남는다: `MM.facResid(G, pid)` = Σ 쓴 돈 × 35% × 상태/100 × max(20%, 1 − 5% × 완공 후 연수), 공사 중이면 들어간 돈 × 35%. LIFE `propVal`에 더해져 순자산 · 담보 한도 · 매각가에 반영된다(상수 `MM.FAC_RESID`). 보유 비용(시세 × 0.4%/년)은 시세 기준 그대로. 철거하면 잔존가치도 사라진다.

## 경호시설 (8.6.34)

`secfac` — 건설 25억 · 63일 · 월 1,500만원 · 인력 2. `MM.facSecSync(G)`가 가장 좋은 경호시설 하나로 위협 엔진 보호 수준(시설 0.3 × 단계 × 상태 + 경호원 0.1, 자산 0.2 × 단계 × 상태)을 `MM.riskGuard(G, 'facility')`에 알린다. 매각 · 철거 · 시설 없음이면 지운다.

## 장소 인터페이스 (8.6.23)

`MM.facVenues(G, use)` · `MM.FAC_USES` — 완공 시설의 쓰임새 · 수용 인원 · 상태(60 이상 `ready`). 읽기 전용. 남은 시설 선행 조건: 체육시설 = HEALTH ENGINE · 영빈관 = APPOINTMENTS & VIP ACCESS · 경호시설 = THREAT ENGINE · 격납고 · 헬리패드 = MOBILITY ENGINE. 검증 `t178`(시설 전수) · `t179`(잔존가치 장기).

## 향후

- 시설 관리 인력은 지금 머릿수와 유지비로만 있다. 공통 인물 ID 엔진(HUMAN FACTOR H1)이 생기면 실제 인물로 바꾼다 — 그때도 `slots[].staff` 같은 새 필드로 붙이고 기존 필드는 유지한다.
- 배치도의 좌표가 필요하면 `slots[].pos`를 추가한다(엔진은 읽지 않는다).
