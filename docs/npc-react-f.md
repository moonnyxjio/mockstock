# 8.7.2 NPC REACTIONS — 행동에 맞는 NPC 메시지 · 반복 억제 · 단체방 화자 (PRE-LAUNCH F · H-06 · H-08)

원문: [specs/directives/2026-12-06-pre-launch-experience-overhaul.md](specs/directives/2026-12-06-pre-launch-experience-overhaul.md) F항. 근거: [QA_GAME_EXPERIENCE](QA_GAME_EXPERIENCE.md) QA-06 · QA-16, [QA_HANDOFF](QA_HANDOFF.md) B항.

**새 대화 엔진이 아니다.** 대사 엔진(`js/dialogue.js`, CAPITALISM & IDIOTS SEASON 1 원고)과 대화 엔진(`js/talk.js`, NPC EXPERIENCE)을 그대로 쓰고, 반복 억제 규칙과 「행동 → 반응」 연결만 더했다. 새 문장은 한 줄도 쓰지 않았다(SEASON 1 동결).

## 1. 바뀐 파일

| 파일 | 내용 |
|---|---|
| `js/npc-react.js` (신규) | 플레이어 행동 감지 → 반응. 다른 엔진의 장부를 하루 끝에 **읽기만** 한다(행동 함수를 감싸지 않음). `MM.npcActs` · `MM.npcScan` · `MM.NPC_ACTS` · `MM.ntfNpcLevel` |
| `js/talk.js` | 자동 연락 반복 억제, 덜 쓴 대화 · 조건이 구체적인 대화 우선, 「중요」 규칙(`MM.cxImp`) |
| `js/dialogue.js` | 한 줄 반복 억제 · 상황(state) 구체적인 줄 우선 · 일상 대사는 침묵 허용, 반응 발동 12종 활성, 단체 대화 항목 화자 |
| `js/ui-q.js` | 메신저 「중요」 칩을 `MM.cxImp`로 (한 줄) |
| `index.html` | `js/npc-react.js`를 `js/pr-talk.js` 바로 뒤에 |
| `tests/npc-react.test.js` (신규) | 7건 |

## 2. 반복 억제 규칙

| 대상 | 규칙 | 전(8.6.38) |
|---|---|---|
| 자동 연락 대화(일상 · 콜백 · 시장 급락/급등 · 순위 · 분기 승부 · 단체방) | 같은 대화 252거래일(1년) 안 재사용 금지 · 한 판 5번까지 · 제목이 같은 대화(뜻이 같은 대화)도 1년 · 같은 사람은 5거래일 안에 다시 먼저 연락하지 않음 · 5거래일 안에 한마디(대사 엔진)를 보낸 사람은 대화를 또 걸지 않음(한 사건에 연락 하나) | 원고의 `cool`만(대부분 없음) |
| 대화 고르기 | 공식 원고 > 덜 쓴 대화 > 조건(관계 · 기억 · 상황)이 더 구체적인 대화 > 해시 | 공식 원고 > 해시 |
| 한마디(대사 엔진) | 같은 줄 126거래일 · 같은 사람이 같은 종류 일로 30거래일 · 최근 5거래일에 말한 사람은 뒤로 · 상황을 더 많이 짚는 줄 먼저 · 덜 쓴 줄 먼저. 일상 대사는 조건을 만족하는 사람이 없으면 **아무도 말하지 않음** — 중요 사건(major · force)은 한 사람은 말함 | 같은 줄 30거래일, 조용한 사람이 없으면 아무나 |
| 단체 대화 G05 | 한 판 5번까지. 같은 날 단체방 대화(`group_g05`)로 열리면 받은편지함 중복 항목을 그 대화로 합침 | 5년마다 무제한, 같은 장면이 두 번 |
| 「중요」 | 답이 필요한 사건(결재 · 세금 · 위험 등 imp 2) + 내 순자산 급감만 | imp 1 이상 전부 |

사건이 정한 대화(`bound: 'event'` — 세제 · 위험 · HUMAN FACTOR · 비서실 연봉, 사건 잇기, INNER CIRCLE 결재, 직접 말 걸기)는 값이 매번 달라 위 규칙 밖이다. `MM.cxOpen`(다른 엔진 · 시험이 직접 여는 것)도 밖이다.

## 3. 행동 → 반응

| 행동 (`act`) | 감지(읽는 장부) | 반응 발동(공식 원고) | 말할 수 있는 사람 | 침묵 조건 |
|---|---|---|---|---|
| `lux.buy` 사치품 | `P.lx.hist` buy | `luxury.collection`(purchase) · `life.luxury_purchase`(item_delivered · duplicate_item) | 자산관리인 · 집사 · 비서 | 순자산의 2% 미만이고 등급 5 미만, 재구매 아님, 그 분야 첫 요트 · 전용기 · 헬기 · 슈퍼카 · 미술 · 골동품 아님 |
| `lux.auction` 경매 낙찰 | `P.lx.hist` 「경매 낙찰」 | `life.auction`(auction_delivery) | 집사 · 자산관리인 | — |
| `home.buy` 집 매입 | `P.lx.hist` home 매매 | `property.operation`(purchase) | 집사, 30억 원 이상이면 라이벌(공개 거래) | — |
| `home.move` 이사 | `P.lx.home` | `estate.daily`(move_in, 30억 원 이상) · `life.residence_move` | 집사 · 비서 | 원룸으로 밀려난 이사 |
| `biz.found` 창업 | `P.biz.cos` 새 회사 | `business.milestone`(founding) | 비서(첫 사업일 때만), 라이벌(자본금 100억 원 미만 「작은 회사」) | 지주회사 |
| `biz.profit` 첫 분기 흑자 | `c.st.profitQ` | `business.milestone`(first_profit) | 그 회사 CFO · 라이벌 | — |
| `biz.ipo` 상장 | `c.listed` | `business.ipo` + 라이벌 한 명 따로 | 그 회사 CFO · 비서 · 라이벌 | — |
| `biz.lockup` 보호예수 해제 | `c.listed.lock` | `ipo.lockup_expiry` | 그 회사 CFO · 비서 · 법률고문 · 라이벌 | 내 지분 없음 |
| `biz.acquire` 인수 | `c.acq`(매도자 ≠ 나) | `business.acquisition` + 라이벌 한 명 | CFO · 법률고문 · 비서(자회사가 둘 이상일 때) · 회생 전문가 · 라이벌 | — |
| `store.open` 점포 | `P.sb.brands` 새 브랜드 | `business.milestone`(founding) | 비서(첫 사업일 때만) | — |
| `academy.found` 대학 | `P.ac` | `academy.founded` | 자산관리인 · 비서 · 법률고문 | — |
| `academy.scholarship` 장학 | `P.ac.schol` 증가 | `academy.scholarship_offer` | 자산관리인 · 스카우터 · 법률고문 · 비서 | — |
| `store.franchise` · `fo.open` | `b.fz` · `P.fo.on` | 기록 · 대화 발동만(맞는 원고 없음) | — | 늘 |

- **같은 날 여러 개**를 사면 가장 큰 한 건에만 반응한다.
- 반응한 사람의 대화 기억에 태그(`act_ipo` 등)가 남아 메신저 사람 탭 「관계 · 기억」에 보인다.
- 행동 기록 `P.dlg.act`(최근 60건): `{ k, d, what, amt, scale, first, who[] }`. 다른 엔진은 `MM.npcActs(G)`로 읽기만.
- 옛 저장: 처음 열 때 지금 상태를 기준점(`P.dlg.rx`)으로만 잡는다 — 지난 일에 반응하지 않는다. 새 판은 `MM.newGame` 직후 기준점을 잡아 첫날 한 일도 잡는다.
- 공식 원고 중 끈 줄: D0215(매물 추리기 — 매입 완료와 다름) · D0225(입찰 한도 기능 없음). 사실 확인이 필요한 줄: D0993 옷(`apparel`) · D0224 작품(`artwork`) · D0079 첫 사업(`firstBiz`) · D0082 작은 회사(`smallCo`) · D0151 자회사 명단(`hasOtherCo`).

## 4. 알림 스레드와의 경계 (사건 발생 ↔ 알림 전달)

- 이 층은 **사건과 메시지 데이터만** 만든다(`P.dlg.inbox` · `P.dlg.x`). 토스트 · 알림 목록 · 요약 · 묶음은 알림 스레드(`js/notify.js`) 소유.
- 반응 한마디 항목에는 `act`가 붙는다 — 알림 묶음 키(`who.key + act`).
- `MM.ntfNpcLevel(G, item)` → `'CRITICAL' | 'IMPORTANT' | 'NORMAL' | 'SOCIAL' | 'DIGEST' | null`. 세제 연체 · 위험 발생 = CRITICAL, 결재 · 세금 기한 · 위험 징후 · 순자산 급감 · 사직 · 부동산 적자 · 선택형 사건 = IMPORTANT, 상장 · 인수 · 대학 = NORMAL, 나머지(시장 · 금리 한마디 포함) = SOCIAL. DIGEST는 알림 쪽이 정한다(사람의 말은 묶음 요약 대상이 아님).

## 5. 측정 (엔진 시뮬, `tools/qa/exp` 방식, 방치 + 월 30만 원, 30년)

| 시드 | 판 | 대화 수 | 다른 대화 | 1년 안 재등장 | 한 대화 최다 | 같은 화자 5일 연속 | 화자 이름 빈 항목 | 대화 중 「중요」 |
|---|---|---|---|---|---|---|---|---|
| 3 | 8.6.38 | 506 | 43 | 86 | 32 | 12 | 6 | 38.8% |
| 3 | 이번 | 197 | 44 | **0** | **5** | **1** | **0** | **2.5%** |
| 9 | 8.6.38 | 519 | 48 | 96 | 34 | 19 | 6 | 52.4% |
| 9 | 이번 | 220 | 49 | **0** | **5** | **2** | **0** | **2.3%** |
| 17 | 8.6.38 | 524 | 47 | 110 | 34 | 11 | 6 | 45.7% |
| 17 | 이번 | 211 | 50 | **0** | **5** | **3** | **0** | **2.4%** |

- `qa-react.js`(시드 21, 3,000억 · 비서실 4명): 30거래일 반응 — 요트 0→1(자산관리인), 저택 0→발생, 창업 0→발생, 대학 0→발생, 장학금 0→발생, 점포 0→발생. 패밀리오피스는 조건 미달로 설립 실패(시험 시나리오 그대로).
- `qa-long.js 9 30`: 순자산 · 감사 · 저장 크기(2,051KB) · 1년 진행 시간 8.6.38과 같음.
- `conv-scale.cjs`(+2,500편 가정): 하루 1.77 → 1.60ms, 5년 연락 524 → 274건(규칙 때문에 줄어든 것 — 원고가 늘어도 주 1건 안팎).
- 8.6.38 저장(3,000억 · 비서실 · 열린 대화 6개)을 이번 코드로 열어 6개 모두 이어 답장, 2년 진행 오류 0, 지난 일에 대한 반응 0.
- 브라우저(Playwright · Chrome, 1280 · 390 폭 흉내 — 실기기 아님): 저택 매입 · 창업 뒤 메신저 「새로 온 한마디」에 이름 · 역할 · 「무슨 일?」 · 공식 대사, 콘솔 오류 0, 가로 넘침 없음.

**남는 한계(판단):** 대화 반복률(30년 동안 들은 대화 중 전에 들은 것)은 0.91 → 0.77. 서로 다른 대화가 약 50개뿐이라 규칙만으로는 더 낮출 수 없다 — 규칙은 「같은 말을 자주 듣는 것」을 막고, 그 뒤엔 침묵한다. 더 낮추려면 원고가 필요하다(아래 6장).

## 6. GPT 원고 요청 목록 (콘텐츠 공장용 — 엔진은 준비됨)

발동 이름만 쓰면 엔진을 고치지 않고 켜진다(`bound: 'event'`, 화자는 반응한 실제 인물로 고정, 없으면 비서실장). 자리표시자: `{what}` 대상 이름 · `{amt}` 금액 · `{scale}` small/notable/big/huge · `{first}` 처음이면 1.

| 발동 | 지금 원고 | 필요한 것 |
|---|---|---|
| `act_lux_buy` · `act_lux_auction` | 한마디(직원)만 | 라이벌 · 친구의 반응(요트 · 전용기 · 미술품 — 공개되는 큰 소비), scale별 강도 |
| `act_home_buy` · `act_home_move` | 한마디(직원 · 라이벌 1) | 집들이 초대 · 이사 뒤 콜백 |
| `act_biz_found` · `act_biz_profit` · `act_biz_ipo` · `act_biz_acquire` | 한마디 | 다중 턴 대화(라이벌 질투 · 축하 · 견제), 몇 달 뒤 콜백(태그 `act_ipo` · `act_acquire` · `act_found`) |
| `act_store_open` · `act_store_franchise` | 첫 사업 한 줄만 | 점포 · 가맹 전용 반응(지금 맞는 원고 없음) |
| `act_academy_found` · `act_academy_scholarship` | 한마디 | 장학생 · 교수 반응(HUMAN FACTOR 인물과 연결) |
| `act_fo_open` | 없음 | 운용 책임자 첫 인사 |
| 콜백 `on: callback` + `need.tag: act_*` | 없음 | 「지난번 그 요트」 같은 기억 콜백 |

## 7. 다음 시작점

1. GPT 원고(6장)가 오면 `tools/content/factory-intake.cjs`로 인수 → 발동이 바로 켜짐. 콜백 시험 추가.
2. 친구 · 연인 · 가족 화자(FRIEND · CAPITAL · HEIR 원형)는 HUMAN FACTOR 인물이 생기면 `MM.cxSpeaker`로 등록 — 사치품 · 창업 원고의 절반이 이 화자라 지금은 비활성.
3. 경매 패찰(bid_outbid · D1013) — 패찰 기록(`P.lx.aucLog`)과 연결.
4. 성격(`MM.hfTraits`)으로 같은 사건에 다른 강도의 반응 고르기 — 원고에 성격 조건이 생기면.
