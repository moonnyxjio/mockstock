# ROADMAP — 버전별 개발 로드맵

기준: [COMMERCIAL RELEASE MASTER PLAN V3.0 PART II](specs/commercial-release-master-plan.md) (21~44장). 미완료 항목의 세부는 [BACKLOG](BACKLOG.md).
버전 번호는 완료율이 아니다. 실제 진행은 Airtable 「MARKET MASTERS — RELEASE」의 업무 상태로 본다.

## 1. 실제 배포 이력 (git 기록 기준)

| 실제 태그 | 커밋 | 내용 | MASTER PLAN 버전명 | 릴리스 |
|---|---|---|---|---|
| V1~V6 | 0d0b693 ~ cdfc709 | 투자 시뮬레이션, 창업, 상장, 이사회, 실패 경로, 인재 발굴 | THE INVESTOR · V7.0~7.3.1 | — |
| V7.5 | a6cfe24, 2777160 | 연구소·기술 트리·특허 | (V7.3.1–7.5 BUSINESS REALISM) | — |
| V7.6 | 2777160, 73a52ad | 인수합병·그룹·지주회사 | HOLDINGS | — |
| V7.7 | 1b8c7a2 | 연결 결산·자동경영 | THE CHAIRMAN | — |
| V7.7.1 | e62d9d2 | 경영진 효과·고유 특성 | GENIUS EFFECT | — |
| V7.8 | 77ff8d0 | 가계부·주거·쇼핑 | THE GOOD LIFE | B |
| V7.9 | 2a4c7cb | 상장사 엑시트·유동성·진단 | IPO EXIT & CAPITALISM FIX | A 1차 |
| V8.0 | 5c0ac07 | 상품 300·중고·컬렉션 22·투자 부동산 | PRIVATE WEALTH | B · C |
| V8.1 | e0bb11f | 점포 9업종·프랜차이즈·스타트업 카드 | BUSINESS WORLD | C · UI1 |
| V8.2 | 20ad05d | 기업 분석 머리말·디자인 시스템·점포 20업종 | THE ART OF CAPITALISM | C · UI1 완료 |
| V8.3 | 32a8db8 | 경영 계약·주총 재신임·이사회 승인·프리셋 4종 | CORPORATE GOVERNANCE | A 2차 |
| V8.4 | f133473 | 상권 6곳·법인 전환·투자 유치 / UI2 일부 | LOCAL CAPITALISM | C · UI2 |
| (번호 없음) | 81c691c | INNER CIRCLE 1차 — 비서실·명령 8종 | V9.4 일부 선행 | — |
| V8.5 | 81c18c9 | 인재 도감·대학 설립·졸업생, UI2 일부(LIFE 머리말·영수증) | **계획상 V8.8·V8.9 일부** (계획의 V8.5 FROM STORE TO EMPIRE와 다름 — 실제 이력 우선) | D 1차 · UI2 |
| (번호 없음) | 2026-12-05 T1 커밋 | T1 저장 안전 1차(압축·예비 칸·손상 복구), QA 도구 | TECH T1 일부 | — |
| 8.5.1 | 빌드 `8.5.1+20261205a` | 통합: 빌드 식별자, 비서실 검토·수정, 배포 스크립트, main·Pages·아티팩트 일치 | (통합 작업) | — |
| 8.5.2 | 빌드 `8.5.2+20261205b` | ACADEMY 2차: 교수·연구·논문·특허·기술 이전·순위·장부·자동 운영 | V8.9 선행 | D 2차 |
| 8.5.3 | 빌드 `8.5.3+20261205c` | PR #1~#3 병합: 오프라인 포함·저장 형식 버전·온보딩·오늘의 시드 | TECH T1 · T4 일부, MM-R56 | — |
| 8.5.4 | 빌드 `8.5.4+20261205d` | 점포 법인 지분 재매입, 단일 장부 경로 시험 | V8.6 1단계 (IPO 전) | C |
| 8.6.0 | 빌드 `8.6.0+20261205h` | FROM STORE TO EMPIRE: 점포 법인 → 회사 객체 → 상장 · MARKET 거래 · 배당 · 주주총회 · 지주회사 편입 · 경영권 매각 (기존 회사 엔진 재사용) | V8.6 | C |
| 8.6.24 | 빌드 `8.6.24+20261206i` | APPOINTMENTS & VIP ACCESS A1~A3: PRIVATE OFFICE의 일정 달력 · 면담 · VIP 접근 (기존 라이벌 · 인재, 공통 인물 ID 전) | V9.4 일부 선행 | — |
| 8.6.34 | 빌드 `8.6.34+20261206t` | ACADEMY IV-1 KNOWLEDGE, CAPITAL & POWER: 특허 기술 정보 · 상장사 제안 · 협상 · 상용화 · 선행 연구 · 이사장 영향력(기존 사회적 지위에 연결) · 대학 뉴스 | V8.9 THE ACADEMY 일부 | D |
| 8.6.31 | 빌드 `8.6.31+20261206q` | TAX & THREAT FOUNDATION: 개인 세제(연간 정산 · 세무 자문 조회) · 개인 위험 사건 10종(징후 · 예방 · 대응) · TAX & SECURITY 화면. 기존 저장은 꺼진 채 유지 | V9.4 · V8.8 선행 기반 (지시 2026-12-05d) | — |
| 8.6.32 | 빌드 `8.6.32+20261206r` | APPOINTMENTS & VIP ACCESS III — SOCIAL CAPITAL: 내가 여는 행사(저택 시설 · 손님끼리의 일) · 정기 약속 · 메신저 미루기/대리 · 투자 설명회 주장과 인상 | V9.4 일부 선행 | — |
| 8.6.38 | 빌드 `8.6.38+20261206x` | TAX & THREAT II: 세제 II(소수 지분 · 취득원가 대장 · 납부 계획 · 상속·증여 계약) · 위험 II(조건 확장 · 실제 인물 · 조사 · 후속 영향 · 비용 대비 효과) · 처리할 일 단추. [personal-tax-2](personal-tax-2.md) · [threat-2](threat-2.md) |
| 8.6.39 | 빌드 `8.6.39+20261206y` | CONNECTED INVESTMENT: 주문창 「종목 핵심 정보」 카드 · 리서치 매수/매도/조건 주문 · 종목별 주문 초안 보존 · 돌아가기 막대. [trade-research-link](trade-research-link.md) | 베타테스터 P0 (UI RELEASE 계열) | — |
| 8.6.40 | 빌드 `8.6.40+20261206z` | INVESTMENT ONBOARDING: 시작 세 갈래(처음이에요 · 주식은 알아요 · 바로 시작) · 체험형 첫 투자 12단계 · 도움말(?) 재실행 · 초보자 판단 도우미(RESEARCH) · 학습 모듈 구조. [learn-onboarding](learn-onboarding.md) | 02 교육 · 첫 30분 (RELEASE_SCOPE 12 일부) | — |
| 8.7.1 | 빌드 `8.7.1+20261206a` | ALERTS & DECISIONS: 알림 등급 5단계 · 묶음 · 알림 센터 · 브리핑 · 비서실 분류, 결정의 순간 나중에 · 무시 · 위임 · 기한(긴급만 멈춤), 금액 단위 자동 전환 — [notify-decision](notify-decision.md) |
| 8.7.2 | 빌드 `8.7.2+20261206c` | NPC REACTIONS (PRE-LAUNCH F · H-06 · H-08): 플레이어 행동 12종 → SEASON 1 공식 대사로 실제 인물 반응(`js/npc-react.js`), 자동 연락 반복 억제(1년 · 5회 · 같은 화자 5거래일 · 침묵 허용), 「중요」 규칙, 단체방 화자 이름 — [npc-react-f](npc-react-f.md) | PRE-LAUNCH EXPERIENCE OVERHAUL F | 출시 전 품질 |
| 8.7.4 | 빌드 `8.7.4+20261206e` | MOBILE SHELL & IDENTITY: 폰 상단 한 줄 고정 바(53px) · 아래쪽 이동 바 · 전체 메뉴 시트 · 안전 영역, 시작 화면 THE ULTIMATE CAPITALISM SIMULATOR · 걸을 수 있는 길 7가지. [mobile-shell-identity](mobile-shell-identity.md) | 출시 전 경험 개선 B · C (K-05 · K-06) |
| 8.7.6 | 빌드 `8.7.6+20261206g` | DECISIONS FIX: 회사 결정 카드가 미룬 결정으로 숨어 선택 창이 안 열리던 버그 수정 · 토스트 누르면 결정 창 · 사업 화면 기다리는 경영 결정 줄 |

**번호 충돌:** 실제 V8.5 태그가 대학·인재 도감으로 먼저 쓰였다. 계획의 「FROM STORE TO EMPIRE」는 다음 빈 번호로 배포한다. 이미 배포된 번호는 바꾸지 않는다(21장).

### 번호 재배정 (2026-12-05)

실제 V8.5가 대학·인재 도감으로 쓰였으므로 계획의 8.x 이름을 다음과 같이 다시 붙인다. V9.0 이후는 그대로다.

| 번호 | 이름 | 비고 |
|---|---|---|
| V8.6 | FROM STORE TO EMPIRE | 계획의 V8.5 |
| V8.7 | INDUSTRIAL REVOLUTION | 계획의 V8.6 |
| V8.8 | THE PRICE OF POWER | 계획의 V8.7 |
| V8.9 | GENIUS COLLECTION + THE ACADEMY | 계획의 V8.8 · V8.9를 합침 (실제 V8.5가 둘의 1차를 이미 담았다) |

사업 밸런스 창립자 결정(2026-12-05): 푸드트럭에 없는 경영 기능(메뉴 · 단골 · 원재료 · 마케팅)은 V8.7 · V8.8 백로그, HARDCORE 극소자본 경로는 기존 사업 확장 백로그, 개점 계획 세 갈래 예상은 지금 범위 — [BACKLOG](BACKLOG.md) 「사업 밸런스 미결 업무」 BAL-1~3. 개발 순서는 그대로: UI RELEASE 2 잔여 → ACADEMY III → INNER CIRCLE 잔여 → 대사 엔진 확장 → V8.7.

- 한 이름의 완료 기준을 다 채우기 전의 부분 배포는 **8.5.x** 처럼 점 번호를 쓰고, 어느 계획에 속하는지 적는다.
- 같은 번호가 다른 기능을 가리키지 않도록 실제 식별은 빌드 id로 한다 ([BUILDS](BUILDS.md)).

### 옛 계획 번호와의 충돌 (Airtable 01-0x)

Airtable의 계획 번호 01-06~01-10은 이전 계획의 버전명이다. 업무 ID는 그대로 두고 대응만 기록한다.

| Airtable | 옛 이름 | 실제/새 위치 |
|---|---|---|
| 01-05 | V8.0 CAPITALISM | 실제 V8.0은 PRIVATE WEALTH. 경제 통합은 V8.5~V8.7 |
| 01-06 | V8.1 PRIVATE WEALTH | 실제 V7.8 + V8.0에서 구현 |
| 01-07 | V8.2 THE ACADEMY | V8.9 THE ACADEMY |
| 01-08 | V8.3 THE BANKER | V9.7 THE BANKER |
| 01-09 | V8.4 THE FUTURE | V9.0 LIVING WORLD(기술혁신) · V9.6 |
| 01-10 | V8.5 THE LEGACY | V9.8 THE LEGACY |

## 2. 릴리스 A~F ↔ 새 버전

| LIVING CAPITALISM 릴리스 | 새 버전 |
|---|---|
| A — CAPITALISM FIX | V7.9 · V8.3 완료, 남은 것 → V8.7 THE PRICE OF POWER |
| B — THE GOOD LIFE | V7.8 · V8.0 완료 |
| C — BUSINESS WORLD | V8.1 · V8.2 · V8.4 완료, 남은 것 → V8.5 FROM STORE TO EMPIRE · V8.6 INDUSTRIAL REVOLUTION |
| D — HUMAN CAPITAL | V8.8 GENIUS COLLECTION · V8.9 THE ACADEMY |
| E — THE LEGACY | V9.8 |
| F — LIVING CAPITALISM | V9.0 · V9.1 · V9.5 · V8.7 일부(라이벌 지주회사 등) |

## 3. 앞으로의 버전 (계획 — 미구현)

| 버전 | 이름 | 핵심 완료 기준 | Airtable |
|---|---|---|---|
| V8.5→다음 번호 | FROM STORE TO EMPIRE | 카페 1호점 → 직영 → 가맹 → 법인 → 투자 → IPO → 지분 매각 전 경로 작동, 자산 중복 0 | MM-R12·13, MM-R57 |
| V8.6 | INDUSTRIAL REVOLUTION | 원자재 가격 → 원가 → 가격 → 실적 → 주가 연결 | MM-R14 |
| V8.7 | THE PRICE OF POWER | 위험 원인을 장부·시장·판단·사건으로 설명, 매각 기업의 독립 역사 | MM-R06, MM-R15, MM-R17·18 |
| V8.8 | GENIUS COLLECTION | 공통 인물 ID, 중복 생성 0, 미영입 인재의 독립 성장 | MM-R20·21 |
| V8.9 | THE ACADEMY | 장학생 → 연구자 → 창업 → 시장 경쟁 | MM-R22·23, 01-07 |
| V9.0 | THE LIVING WORLD | 10~200년 신규 기업·인재·기술 지속 발생 | MM-R16·17·19 |
| V9.1 | THE HUMAN FACTOR | 관계·기억 유지, NPC 독립 목표 (8.6.36: H1 공통 인물 등록소 · 관계 지표 · 기억 · PEOPLE 화면 — [human-factor-h1](human-factor-h1.md). V8.8의 「공통 인물 ID, 중복 생성 0」도 이 빌드에서 충족. 8.6.37: H2-A 개인 경제 · 확장 성격 · 근황 — [human-factor-h2a](human-factor-h2a.md). 상위 명세 [THE HUMAN NETWORK](specs/human-network.md). 남음: H2 잔여(대출 · 독립 의사결정 · 학생 · 노동시장 · 창업) ~ H5) | MM-R24 |
| V9.2 | CAPITALISM & IDIOTS | 대사와 세계 상태 일치, 외부 AI 없이 작동 (8.6.3: 원고 11권 보존 · 대사 엔진 · 트리거 31종 · PRIVATE OFFICE 연동 · MESSAGES 스레드 · 8.6.6: 시즌 1 원고 12권 동결 · 8.6.14 NPC EXPERIENCE 2.0: LIVE MESSENGER · 먼저 연락 · 다중 턴 · 기억 · 관계 · 단체 대화 끼어들기 + GPT 공식 대화 VOL.01 · 8.6.18: 78개 전부 · 패밀리오피스 결재 · 원고 자동 통합 · 연결 계약) | MM-R35~42 |
| V9.3 | LOVE & CAPITAL | 배우자 독립 자산, 모듈 끄기 가능 | MM-R25·26 |
| V9.4 | THE INNER CIRCLE | 비서가 실제 엔진으로 업무 수행 (1차 완료 · 2차 8.5.5: 학술 고문·법률고문·집사 · 3차 8.6.1: 저택 시설 슬롯 · 4차 8.6.5: 패밀리오피스 · 5차 8.6.8: 비상장·부동산 위임 · 6차 8.6.12: 책임자 연봉 등급 · 계약 · 메신저 연동 계약 · 7차 8.6.23: 공개 정보 판단 · 분할 체결 · 시설 검증) | MM-R27~30 |
| V9.4 | THE INNER CIRCLE | 비서가 실제 엔진으로 업무 수행 (1차 완료 · 2차 8.5.5: 학술 고문·법률고문·집사 · 3차 8.6.1: 저택 시설 슬롯 · 4차 8.6.5: 패밀리오피스 · 5차 8.6.8: 비상장·부동산 위임 · 6차 8.6.12: 책임자 연봉 등급 · 계약 · 메신저 연동 계약 · APPOINTMENTS & VIP ACCESS A1~A3 8.6.24: 일정 달력 · 면담 요청/수락/거절/연기/대리 · VIP 접근 판정) | MM-R27~30 |
| V9.5 | THE POWER GAME | 순자산 1위 ≠ 모든 권력 1위 | MM-R31·32 |
| V9.6 | GLOBAL EMPIRE | 국가별 조건 반영, 환율 연결회계 | MM-R34, 01-04 |
| V9.7 | THE BANKER | 고객 자산 분리, 무제한 자금 생성 불가 | 01-08 |
| V9.8 | THE LEGACY | 세대교체 후 세계 존속 | MM-R33, 01-10 |
| V9.9 | THE COMPLETE WORLD | 시스템 간 순환 작동, 200년 시뮬레이션 | MM-R55 |
| V10.0 | GOLD MASTER | 출시 필수 업무 완료 + 창립자 승인 | 09-06 |

## 4. 병렬 트랙

- UI RELEASE 1(완료) → 2(진행) → 3 → 4 → 5 → 6: MM-R43~48
- TECH T1 저장(03-02~06) · T2 다국어(05) · T3 성능(03-09·10) · T4 모바일(04) · T5 상용 기반(06) · T6 출시 안전(07)
- 상용 출시 트랙(2026-12-05~, 상용화 전담 세션): 1차 범위 동결안 · 출시 후 업데이트 U1~U7 · M1 멀티플레이 · P0 21건 — [RELEASE_SCOPE](RELEASE_SCOPE.md), 수익화 [MONETIZATION](MONETIZATION.md), iOS [MOBILE_APP](MOBILE_APP.md). 버전 번호와 별개로 관리한다

- **성장 시스템**(2026-12-06, PRE-LAUNCH D · E): 8.7.3 GROWTH I — 분야 숙련도 8 · 성과 기록 30 · 칭호 · 목표 · 해금 안내. 8.7.5 GROWTH I.1 — R-03 도구 10년 재측정으로 경험치 편중(REL-05) 보정. 다음: BACKLOG GX-1~7.

## 5. 의존 순서 (41장)

V8.5 → V8.6 → V8.7 / V8.8 → V8.9 / V9.0 → V9.1 → V9.2 / V9.3 → V9.4 → V9.5 / V9.6 → V9.7 / V9.8 → V9.9 → V10.0.
V8.8 공통 인물 엔진은 Release D 승인에 따라 경제 모듈과 병렬로 진행할 수 있다.
