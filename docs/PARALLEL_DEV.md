# 병렬 개발 · 배포 규칙

여러 세션이 같은 저장소를 고친다. 2026-12-05에 실제로 한 세션의 푸시가 거절됐는데 스크립트가 오류를 숨겨 늦게 알았다. 그 뒤로 아래 규칙을 따른다.

## 1. 작업 순서

1. **시작할 때** `git fetch origin` 후 원격 main과 열린 브랜치를 확인한다.
2. **세션마다 브랜치**를 만든다 (`claude/<주제>`). main에서 직접 고치지 않는다.
3. 다른 세션이 만든 파일은 덮어쓰지 않는다. 고쳐야 하면 고친 이유를 그 기능 문서에 적는다.
4. **합치기 전** 다시 `git fetch`. 원격 main이 앞서 있으면 받아서 합친 뒤 관련 기능 전체를 회귀 시험한다.
5. 배포는 `tools/deploy.sh`만 쓴다. 강제 푸시(`--force`)는 하지 않는다.
6. 배포 뒤 `docs/BUILDS.md`에 빌드를 기록한다.

## 2. 통합 때 반드시 같이 보는 곳

여러 세션이 동시에 건드리기 쉬운 공용 지점이다.

| 곳 | 내용 |
|---|---|
| `index.html` | 스크립트 목록과 순서 |
| `js/ui-core.js` | 메뉴(`NAV`), 저장(`UI.save`), 푸터 |
| `js/build.js` | 빌드 식별자와 기능 목록 |
| 엔진 등록 | `MM.advance` · `MM.wealth` · `MM.lxBudget`을 감싸는 층 (불러오는 순서가 곧 실행 순서) |
| 저장 구조 | `P.<모듈>` 새 키, `MM.serialize` / `MM.restore`, 저장 형식 표시 |
| `js/office.js` 후보 이름 (`uniqName`) | 8.6.3 CI 세션이 라이벌 이름과 겹치는 후보 이름만 바꾸는 한 함수를 넣었다 — 난수 순서는 그대로. 비서실 대사는 `MM.ciOfficeLine`(js/dialogue.js)이 고른다 |
| `js/talk.js` · `js/talk-temp.js` · `js/talk-vol01.js` · `js/talk-pilot.js` · `js/ui-q.js` (8.6.18) | 대화 그래프 엔진이 `MM.advance` · `MM.ciAnswer` · `MM.ciSetFreq` · `UI.render` · `UI.advance`를 감싼다(대사 엔진 다음 순서). `talk-temp.js`는 Claude 임시 대사 — GPT 공식 대화 원고는 `docs/content/conv-volNN.md`로 넣고 `node tools/content/conv-build.cjs`가 `js/talk-volNN.js` · `index.html` · `CONV_INDEX.md`를 만든다(손으로 고치지 않음). 다른 엔진이 대화를 받으려면 [CX_INTEGRATION](CX_INTEGRATION.md)의 등록 함수만 부른다 — talk.js를 고치지 않는다. 메신저 단추가 오른쪽 아래에 있어 `body.has-mg`일 때 `#toasts`를 왼쪽으로 80px 옮긴다 |
| `content/conv-volNN` 원고 브랜치 (8.6.21) | GPT 대화 원고 전용. 원고 영역(`docs/content/conv-volNN.md` · `.json` · `-manifest.json`)만 바꾼다 — 그 밖의 파일을 바꾸면 인수 스크립트와 Actions `conv-content`가 멈춘다. 인수는 대화 세션이 `tools/content/conv-intake.sh`로 |
| `gpt/ci-content-factory` GPT 콘텐츠 공장 (2026-12-06) | GPT만 쓴다(원고 · manifest · READY `docs/content/factory/volNN.ready.json`). 다른 세션은 이 브랜치에 쓰지도, main에 통째로 병합하지도 않는다. 대화 세션이 `tools/content/factory-intake.cjs`로 READY 원고만 최신 main 위 `content/conv-volNN-…` 브랜치에 얹어 Actions `conv-content`로 검사한 뒤 인수하고, main에 영수증 `docs/content/factory/<이름>.receipt.json`을 남긴다. `content/**` 브랜치 · `docs/content/factory/*.receipt.json`은 대화 세션 전용 |
| `js/academy3.js` · `js/ui-ac3.js` (8.6.17) | ACADEMY III. 1 · 2차(`js/academy.js` · `js/ui-o.js`)를 고치지 않고 `MM.advance` · `MM.acAudit` · `UI.views.academy.render`를 감싼다. 화면 파일 이름은 `ui-q.js`가 이미 LIVE MESSENGER라 `ui-ac3.js` |
| `js/store.js` `MM.sbOwnerCap(G)` (8.6.17) | 사장 한 사람의 업무 감당량(기본 1). CAREER 세션이 체력 · 능력치로 정하면 이 함수만 덮어쓴다 — 시간 엔진을 따로 만들지 않는다 |
| `js/talk.js` · `js/talk-temp.js` · `js/talk-vol01.js` · `js/talk-pilot.js` · `js/ui-q.js` (8.6.14) | 대화 그래프 엔진이 `MM.advance` · `MM.ciAnswer` · `MM.ciSetFreq` · `UI.render` · `UI.advance`를 감싼다(대사 엔진 다음 순서). `talk-temp.js`는 Claude 임시 대사 — GPT 공식 대화 원고는 별도 팩(`js/talk-volNN.js`, 생성 파일 — `tools/content/conv-compile-volNN.cjs`로 다시 만든다)으로 넣는다. 메신저 단추가 오른쪽 아래에 있어 `body.has-mg`일 때 `#toasts`를 왼쪽으로 80px 옮긴다 |
| `js/appt.js` · `js/appt-text.js` · `js/ui-appt.js` (8.6.24, 일정 세션) | `MM.advance` · `MM.icAction`을 감싼다 — index.html에서 대화 엔진 뒤(맨 끝)에 둔다. `js/ui-office.js`의 탭 목록 한 줄(`appt` · `vip` → `UI.apptView` · `UI.vipView`)과 `tests/dialogue.test.js`의 불변 비교 한 줄(`P.appt` · `P.icev` 제외)을 이 세션이 고쳤다. 관계 수치는 `P.dlg.x.rel`을 같은 모양으로 읽고 더한다 — 그 구조를 바꾸면 `js/appt.js` `relBump`도 본다. 8.6.32: `js/ui-q.js` 2줄(일정 응답 단추 글 `later` · `proxy`, `ap.due` 카드 제목)을 이 세션이 고쳤다. 내가 여는 행사는 `MM.facVenues` · `MM.FAC_USES`(INNER CIRCLE)를 읽기만 한다 — 쓰임새 키를 바꾸면 `MM.AP_TXT.hostKinds`의 `uses`도 본다. 공통 인물(H1)이 main에 오면 `MM.hfId` · `MM.hfRelAdd` · `MM.hfRemember`를 부른다(지금은 없으면 건너뜀). 사건 종류 `ap.*`는 `MM.IC_EV_KINDS`에 실행 중에 덧붙인다 ([appointments-vip-1](appointments-vip-1.md)) |
| `js/ci-volNN.js` · `docs/content/CI_INDEX.*` | 자동 생성 — 손으로 고치지 말고 `tools/content/ci-parse.js` · `ci-index.js`를 다시 돌린다. 원고 원문(`docs/content/dialogue-volNN.md`)은 고치지 않는다 |
| `js/ptax.js` · `js/threat.js` (8.6.31) | 개인 세제 · 위험 엔진. `MM.advance` · `MM.newGame` · `MM.wealth`를 감싸고(`js/wealth.js` 뒤에 불러온다), `lxSell` · `lxSellHome` · `holdSell` · `acDonate` · `acFound`를 감싼다. 다른 엔진의 기록(거래 · 소득 · 정산 · 폐업 목록)을 읽기만 한다 — 그 기록의 모양을 바꾸면 `tools/qa/tax/t200.js`를 같이 돌린다. 인터페이스는 [TAX_RISK_API](TAX_RISK_API.md) |
| `js/ptax2.js` · `js/threat2.js` · `js/pr-talk.js` (8.6.38) | 세제 II · 위험 II · 대사 발동. `ptax2`는 `ptax` 바로 뒤, `threat2`는 `threat` 바로 뒤, `pr-talk`는 대사 엔진(`talk-pilot.js`) 뒤에 불러온다. `MM.maStakeSell` · `MM.sellLife` · `MM.riskRespond` · `MM.taxAudit` · `MM.riskAudit`를 감싼다. 다른 엔진은 `MM.PTAX.scans/hooks` · `MM.RISK.hooks` · `MM.RISK_AFTER` · `MM.RISK_FX`에 더한다 — 파일을 고치지 않는다 |
| `js/people-econ.js` (8.6.37) | HUMAN FACTOR 세션. 개인 장부 `P.hf.p[id].ac` · 근황 · 재산 이력. 다른 엔진의 장부는 읽기만 한다(연봉 값). **성격 모델의 정본은 `MM.hfTraits(G, key)`** — 새 성격 체계를 따로 만들지 않는다(QA_HANDOFF 0장). 다른 화면에서 인물 프로필로 가려면 `MM.UI.hfOpen(key)`. 메신저 대화 머리 `.mg-top b`의 클릭을 `js/ui-hf.js`가 듣는다(메신저 파일은 고치지 않음 — 마크업이 바뀌면 이 연결만 꺼진다) |
| `js/people.js` · `js/people-text.js` · `js/ui-hf.js` (8.6.36) | HUMAN FACTOR 전담 세션(`claude/human-factor-h1`). 공통 인물 등록소 `P.hf`는 `js/people.js`만 쓴다 — 다른 세션은 [human-factor-h1](human-factor-h1.md) 7장의 함수(`MM.hfId` · `MM.hfView` · `MM.hfRelAdd` · `MM.hfRemember` · `MM.hfRegister` · `MM.hfLink`)로 읽고 요청한다. 다른 엔진을 고치지 않고 읽기만 하며 `MM.advance`를 맨 바깥에서 감싼다(**index.html에서 모든 엔진 뒤, `icons.js` 앞** — 새 엔진은 `people-text.js` 앞에 넣는다). 대화 엔진에는 등록 함수만 부른다: 키 종류 `person` 추가, `tl` 재등록(숫자 ID 비교 · 교수 포함), 발동 `hf_*` 7종. 인물 키를 새로 만드는 세션은 `rv:` · `of:` · `fo:` · `tl:` · `person:` 중 하나를 쓰고 새 접두어를 만들지 않는다. 메뉴 `people`은 `js/ui-core.js` `NAV` 끝에 한 줄 |
| `js/ui-link.js` · `link.css` (8.6.39, 거래 · 리서치 동선 세션) | 공통 종목 연결 `UI.lk`. `UI.nav` · `UI.act.pick/go/research/openNews/order` · `V.market/research/portfolio/news.render`를 감싼다(index.html에서 `ui-c.js` 바로 뒤). `js/ui-a.js` 주문 패널 2줄 · `js/ui-b.js` 리서치 머리 1곳 · 포트폴리오 보유 표 끝 열을 이 세션이 고쳤다(`UI.lk` 없으면 원래대로). 주문창 마크업 · `S.v.mk` 필드 이름을 바꾸면 `FIELDS`를 같이 본다. 다른 화면에서 종목으로 이을 때는 `UI.lk.openTrade` · `openResearch`를 부른다. 고정 id `#lk-*`는 튜토리얼이 쓴다 ([trade-research-link](trade-research-link.md)) |
| `js/learn.js` · `js/learn-text.js` · `js/ui-learn.js` · `learn.css` (8.6.40, 튜토리얼 세션 `claude/learn-onboarding`) | 배움터. `ui-learn.js`는 **`onboard.js` 뒤(맨 끝)** 에 둔다 — `UI.render` · `UI.header` · `UI.welcome` · `UI.hook.ticket` · `UI.act.pick` · `onbStart` · `onbMore` · 시작 화면 · RESEARCH render를 감싸고, 옛 가이드 `MM.ONB_QUESTS` · `MM.NAV_UNLOCK`(research · portfolio)을 감싼다. 저장 키 `P.tut`. RESEARCH 개요 맨 위에 `#ln-brief`를 넣는다. 다른 세션은 강조 대상으로 고정 id를 쓰면 된다(지금 `#lk-buy` · `#lk-sell` · `#tk-qty` · `#tk-go` · `#alist`). 새 학습 모듈은 `MM.learnRegister` — [learn-onboarding](learn-onboarding.md) |
| `js/supply.js` · `js/solo-ec.js` · `js/ui-ec.js` (8.7.0, V8.7-1) | 공통 공급망. 재고 로트(`MM.lot*`) · 계약 기록(`MM.pcMake` · `MM.scOffer`)은 업종 공통 — 다른 업종은 함수를 불러 쓰고 고치지 않는다. 계약을 깨는 변경은 [supply-chain-interface](specs/supply-chain-interface.md)에 먼저 적는다. 커머스 기록은 `ec.v` 2 |
| `js/notify.js` · `js/dec-later.js` · `js/ui-notify.js` · `js/money.js` (8.7.1, 알림 · 결정 세션 `claude/notify-decision`) | **알림 전달 계층**: 엔진은 사건을 지금처럼 `res.out` · `P.alerts` · `P.dlg.inbox`에 남기고, 등급(`MM.NTF_LV` CRITICAL · IMPORTANT · NORMAL · SOCIAL · DIGEST) · 묶음 · 알림함 `P.ntf`은 `notify.js`만 쓴다. 다른 엔진이 등급을 정하려면 out 항목에 `lv`를 넣는다(파일을 고치지 않는다). NPC 세션은 `MM.ntfNpcLevel(G, item)` 하나만 정의. **결정 미루기**: `dec-later.js`가 `MM.advance`를 감싸(people-text.js 앞) 긴급이 아닌 카드를 `P.dq`로 옮기고 기한이 지나면 `MM.decide(def)` — drama · board는 고치지 않음. 새 결정 카드 종류를 만들면 `dec-later.js`의 `MK`(시장) 또는 카드 `urg`(회사)에 등급 · 기한을 정한다. 화면: `UI.deliver`(ui-core `UI.advance` 1줄) · `UI.decision` 재정의 · `UI.header` · `UI.views.home.render` 감싸기. **금액 표시는 `MM.money` / `UI.F.money` · `F.axE`를 쓴다** — 새 그래프에 `toFixed(1)+'억'`을 쓰지 않는다 ([notify-decision](notify-decision.md)) |
| `js/npc-react.js` · 반복 억제(`js/talk.js` · `js/dialogue.js`) (8.7.2, NPC 세션) | 플레이어 행동 → NPC 반응. 다른 엔진 장부(`P.lx.hist` · `P.lx.home` · `P.biz.cos` · `P.sb.brands` · `P.ac` · `P.fo`)를 하루 끝에 **읽기만** 한다 — 그 장부 모양을 바꾸면 `tests/npc-react.test.js`를 같이 돌린다. 행동 기록은 `MM.npcActs(G)`(읽기 전용), 발동 이름 `act_*`(`MM.NPC_ACTS`). **반복 억제는 talk.js · dialogue.js에서만**(QA_HANDOFF B) — 다른 세션은 메시지를 직접 만들지 말고 `MM.cxEmit` · `MM.ciSay`만 부른다. 알림 등급은 `MM.ntfNpcLevel`(알림 세션 `js/notify.js`가 부름). `index.html`에서 `js/pr-talk.js` 바로 뒤 |
| `js/growth.js` · `js/ui-growth.js` (8.7.3, 성장 시스템 세션) | 통합 성장. `MM.advance` · `MM.addXP` · `MM.grant` · `MM.newGame`을 감싼다(index.html에서 `people-text.js` 바로 앞 — 모든 경제 엔진 뒤). 다른 엔진의 상태를 **읽기만** 한다: `P.sb.brands`(hist · own · fr · corp) · `P.biz.cos`(fin · listed · execs · pats · par · hold · dead · sold) · `P.ma.hist` · `P.fo` · `P.office`(`MM.ofLevel`) · `P.ac`(rep · papers · alumni · given) · `MM.world(P).tal/tech` · `P.dlg.x.rel` · `P.appt.rec` · `P.lx`(items · sets · fac). 이 모양을 바꾸면 `node tools/qa/growth/gx-sim.js` · `gx-compat.js`를 같이 돌린다. 저장 키 `P.gx`만 쓰고 저장 형식 번호는 건드리지 않는다. 화면은 `UI.views.career.render` · `UI.header`를 감싼다(상단 `.xpbar .row span` 글자). 다른 세션은 경험치를 직접 `MM.addXP`로 주지 말고 `MM.gxAward(G, 분야, n, 출처)`를 쓴다(출처마다 연 상한). 상세 [growth-system](growth-system.md) |
| `js/ui-mobile.js` · `mobile.css` (8.7.4, 모바일 · 시작 화면 세션) | 폰(760px 이하) 셸. `UI.header` · `UI.nav` · `UI.closeModal` · `UI.views.start.render`를 감싼다 — **index.html 맨 끝(onboard.js 뒤)** 에 둔다. `#top` 안의 단추는 지우지 않고 CSS로 숨기며 1년 · 장기만 복제(`.m-cl`)한다 — 상단 단추를 바꾸는 세션은 `data-act` 이름을 유지한다. 아래 바(`#mbar`)는 `UI.isOpen`(가이드 잠금)을 읽는다. 시작 화면 소개는 onboard.js의 `.onb-logo` + `.t2` 줄을 바꿔 끼운다 — 가이드 세션이 그 마크업을 바꾸면 `tools/qa/mobile/m01.js`를 돌린다. 떠 있는 요소(메신저 단추 · 토스트 · 가이드 카드)의 폰 위치는 `body.m-bar` 규칙으로 덮는다 |
| `js/cx-profile.js` · `js/cx-profile-text.js` · `js/ui-cxprof.js` (8.7.8, NPC 대화 세션) | 인물 발견(CHARACTER PROFILE & DISCOVERY). `MM.cxOpen` · `MM.cxReply` · `MM.hfView` · `UI.views.people.render`를 감싸고 `MM.hfHook.view`에 붙는다 — talk.js · people.js · ui-hf.js는 고치지 않음. index.html에서 엔진 둘은 `people-econ.js` 바로 뒤(hfHook이 생긴 다음 — `MM.advance`는 감싸지 않으므로 HUMAN FACTOR의 「people-text 앞」 규칙과 충돌하지 않음), 화면은 `ui-hf.js` 바로 뒤. 저장 `P.dlg.pf`. 프로필 열 마크업(`</div></div>` 끝)이 바뀌면 `tools/qa/ci/cxp-ui.cjs`를 돌린다. VOL.01 원고 R3는 Claude가 직접 썼다 — [CONV_PRODUCTION](content/CONV_PRODUCTION.md) |
| `README.md` · `docs/BACKLOG.md` · `docs/ROADMAP.md` · `CHANGELOG.md` | 한 줄씩 덧붙이는 문서라 충돌이 잦다 — 양쪽 줄을 모두 살린다 |

## 3. 빌드 식별자

- `js/build.js`의 `MM.BUILD.id` = `버전+날짜순번` (예: `8.5.1+20261205a`). 배포할 때마다 바꾼다.
- 화면 아래 푸터와 진단 보고(설정 › 진단 보고)에 나온다.
- **같은 id는 같은 기능**이어야 한다. main · Pages · 아티팩트 중 하나라도 파일이 다르면 id가 달라야 한다.
- `MM.BUILD.has`에 그 빌드가 가진 기능 묶음을 적는다.

## 4. 배포 스크립트 (`tools/deploy.sh`)

하는 일: 커밋 안 한 변경 확인 → 모든 JS 문법 검사 → `index.html`이 가리키는 파일 존재 확인 → 원격 main을 받아 내 커밋이 그 뒤에 이어지는지 확인 → main 푸시 → gh-pages 푸시 → 원격 해시를 다시 조회해 로컬과 비교.
어느 단계든 실패하면 `DEPLOY FAILED: 이유`를 찍고 0이 아닌 값으로 끝난다.

임시 원격으로 확인한 결과 (2026-12-05):

| 상황 | 결과 |
|---|---|
| 정상 | `DEPLOY OK`, 종료값 0 |
| 다른 세션이 먼저 main에 올림 | `DEPLOY FAILED`, 종료값 1, 원격 main은 그대로 (덮어쓰지 않음) |
| 받아서 합친 뒤 | `DEPLOY OK`, 양쪽 파일 모두 원격에 있음 |
| 커밋 안 한 변경 | `DEPLOY FAILED`, 종료값 1 |
| JS 문법 오류 | `DEPLOY FAILED`, 종료값 1 |

스크립트가 하지 못하는 것: Pages가 실제로 새 파일을 내보내는지(1~2분 뒤 `…/js/build.js`를 열어 id 확인), 아티팩트 게시(세션이 따로 한다).

## 5. 열려 있던 PR #1 ~ #3

2026-12-05에 세 건 모두 검토 뒤 병합했다. 충돌과 고친 내용은 [PR_REVIEW_2026-12-05](PR_REVIEW_2026-12-05.md).

## 6. 배포 환경 구분 (2026-12-05 창립자 결정)

| 곳 | 리소스 | 성격 |
|---|---|---|
| GitHub Pages | 글꼴 · 차트를 `vendor/`에 넣은 로컬 묶음 | **완전한 오프라인 배포본** |
| 아티팩트 | `vendor/` 없이 CDN 대체 경로 | 미리보기 — 오프라인 배포본이 아니다. `docs/BUILDS.md`에 △로 적는다 |
| iOS · PC 앱 (예정) | 글꼴 · 차트 · 그 밖의 필수 리소스 모두 로컬 묶음 | CDN 대체를 쓰지 않는다 |

## 7. Airtable 기록 규칙 (2026-12-05 창립자 지시)

- 선택형 필드(상태 · 우선순위 · 분류 · 단계 · 담당)는 **이미 있는 선택지의 정확한 이름**만 쓴다. `typecast`로 새 선택지를 만들지 않는다. 쓰기 전에 `get_table_schema`로 이름을 확인한다.
- 우선순위 필드에 잘못 생긴 빈 선택지 「P0」는 쓰지 않고 그대로 둔다 (올바른 이름은 「P0 출시 필수」).
- 「증거·결과」는 덮어쓰지 않고 날짜 줄을 덧붙인다. 완료하지 않은 업무를 완료로 바꾸지 않는다.

## 8. 시험 파일 번호 (2026-12-05)

새 시험 파일을 만들기 전에 모든 원격 브랜치의 `tools/qa`·`tests`를 확인한다: `for b in $(git branch -r | grep -v HEAD); do git ls-tree -r --name-only $b -- tools/qa tests; done | sort -u`.
세션별로 쓰는 구간: **t170~t179 INNER CIRCLE**. t170~t179를 다 써서(2026-12-06) 다음 INNER CIRCLE 시험은 **tic01~tic99**(`tools/qa/fable/tic01.js` …)를 쓴다. 다른 세션 파일은 고치지 않고, 같은 이름이 있으면 새 번호를 쓴다.
세션별로 쓰는 구간: **t170~t179 INNER CIRCLE** · **`tools/qa/appt/t-appt-N.js` · `p-appt-N.js` 일정 세션(APPOINTMENTS & VIP ACCESS)**. 다른 세션 파일은 고치지 않고, 같은 이름이 있으면 새 번호를 쓴다. **`tools/qa/hf/th<N>.js` · `uih<N>.js` · `tests/people.test.js` · `tests/people-econ.test.js` HUMAN FACTOR 세션**.
개인 세제 · 위험 세션의 시험은 **t200~t219**(`tools/qa/tax/`)를 쓴다.
성장 시스템 세션의 시험은 **`tools/qa/growth/gx-*.js`**를 쓴다. 배움터(튜토리얼) 세션은 **`tools/qa/learn/tl-*.js` · `tests/learn.test.js`**.

**작업 폴더에 심볼릭 링크를 만들지 않는다.** 다른 작업 폴더(worktree)에서 시험하려고 `node_modules`를 링크로 걸면 `git add -A`에 딸려 들어간다(`.gitignore`의 `node_modules/`는 폴더만 막았다 — 8.6.38에서 `node_modules`로 고침). 저장소에 링크가 있으면 **Pages 빌드가 실패하고 화면은 조용히 이전 빌드에 머문다**(2026-12-06, 8.6.38 배포 때 실제로 일어남). 배포 뒤에는 브랜치 해시만 보지 말고 Pages의 `build.js` id를 다시 조회한다.


## 9. 공통 엔진 소유 (INNER CIRCLE VIII, 2026-12-06)

상세: [WORLD_FOUNDATION](WORLD_FOUNDATION.md). 공통 인물 = HUMAN FACTOR · 위협 · 세제 = 개인 세제 · 위협 세션(사람 · 시설은 INNER CIRCLE) · 일정 · 면담 = APPOINTMENTS · 대화 = NPC EXPERIENCE · 저택 시설 = INNER CIRCLE. **제안(합의 전):** 공통 계약 = INNER CIRCLE(H1 main 병합 뒤 시작) · 건강 · 생활 = 신규 전담 세션 · 이동 · 공간 = APPOINTMENTS. 다른 엔진은 자기 계약 · 인물 · 시설을 공통 엔진에 어댑터로 등록하고, 같은 데이터를 두 곳에 저장하지 않는다.
