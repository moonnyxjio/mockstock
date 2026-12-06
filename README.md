# MARKET MASTERS

**THE ULTIMATE CAPITALISM SIMULATOR** — 가상의 금융시장과 실물경제에서 투자하고, 가게를 열고, 회사를 키우고, 그 결과를 감당하는 경제 · 경영 · 투자 · 인생 시뮬레이션 게임입니다.

- 플레이: https://moonnyxjio.github.io/mockstock/
- 서버 없이 브라우저에서만 동작하며, 진행 상황은 브라우저에 자동 저장됩니다.
- 등장하는 기업·가격·뉴스는 모두 시드에서 생성한 가상 데이터입니다. 실제 금융시장과 무관하며 투자 조언이 아닙니다.

## 구조

| 파일 | 역할 |
| --- | --- |
| `index.html`, `styles.css` | 화면 틀과 스타일 |
| `js/data.js` | 기업·자산·이벤트·캠페인 데이터 |
| `js/engine.js` | 시장 엔진 (경제, 가격, 이벤트, 라이벌) |
| `js/ledger.js` | 거래 장부 (주문, 체결, 배당, 감사) |
| `js/analytics.js` | 지표·성과 계산 |
| `js/game.js` | 리서치, 성장, 커리어, 자동투자, 저장 |
| `js/drama.js` | 라이벌 동향·승부, 결정의 순간, 루머와 제보 |
| `js/biz.js` | 기업 경영 (창업, 제품 개발, 시장 경쟁, 재무, 투자 유치, 상장) |
| `js/world.js` | 라이벌의 독립 창업·경영, 경제인 프로필, 경제 연대기 |
| `js/talent.js` | 고유 인재: 능력치·잠재력·성향, 발굴과 조사, 협상, 성장, CEO 위임 |
| `js/tech.js` | 연구시설, 기술 트리, 연구 프로젝트, 특허와 기술료 |
| `js/deal.js` | 인수합병(실사·협상·차입 인수·공개매수·사업부 인수·합병), 그룹·지주회사·자회사, 분사·합작 |
| `js/group.js` | 연결 결산, 조직도, 계열사 대여, 자동 배당, 그룹 자본배분, 승인 대기열, 회장 비서실 보고 |
| `js/exit.js` | 상장사 지분·경영권 거래(블록딜·경영권 매각·공개매수), 경영권 상실, 인수 자금, 창업자 연대기, 진단 보고 |
| `js/life.js` | 개인 생활: 가계부, 생활 수준, 주거(월세·전세·매매·담보대출), 쇼핑 상품·한정판·경매·컬렉션, 개인 자산 평가 |
| `js/estate.js` | 부동산 투자: 10개 유형·5개 지역, 임대료·공실·자본환원율, 담보대출, 대수선 |
| `js/academy.js` | ACADEMY: 인재 도감, 대학(기금 · 학과 · 장학 · 졸업생) |
| `js/gov.js` | 지배구조: 주주총회 재신임, 이사회 승인, 경영 계약 |
| `js/store.js` | 점포 사업 20개 업종(흥행 업종 3종 포함), 상권 6곳, 법인 전환·투자 유치, 프랜차이즈: 업종 경쟁, 운영 수준·브랜드·유행, 가맹 모집·폐점, 사고 |
| `js/art.js` | 상품·집·건물 벡터 일러스트 (코드로 그림, 외부 이미지 없음) |
| `js/board.js` | 경영 결정 카드, 기업 뉴스, 결정 이후 경과 추적, 기업 지표, 부문별 순위 |
| `js/office.js`, `js/office-text.js` | PRIVATE OFFICE: 개인 수행 조직 채용·급여, 명령 8종(실제 구매·경매·부동산·조사 연결), 위임 결재, 월간 보고, 이직·퇴사 |
| `js/ptax.js` | 개인 세제: 소득 분류(근로 · 사업 · 임대 · 기타 / 금융투자 · 지분 · 부동산 양도 / 배당 · 이자), 연간 정산 · 납부 · 가산금, 세무 자문 조회 6종 |
| `js/ptax2.js` | 세제 II: 소수 지분 · 구 개인 자산 · 소득 알림 계약, 취득원가 대장, 납부 계획 · 미리 내기 · 자금 마련, 상속 · 증여 연결 계약 |
| `js/threat2.js` | 위험 II: 조건 확장, 실제 인물 연결, 조사, 후속 영향, 비용 대비 효과 |
| `js/pr-talk.js` | 세제 · 위험 사건 → 대사 엔진 발동(문장 없음) |
| `js/threat.js` | 개인 위험 · 사건 10종: 노출도 · 징후 · 예방 계약 · 대응 · 장부 반영, 경호 인터페이스 |
| `js/people-econ.js` | THE HUMAN FACTOR H2-A: 인물마다 개인 장부(월급 · 세금 · 생활비 · 투자 · 빚 · 파산 · 재기), 근황, 재산 이력, 공개 범위 ([설명](docs/human-factor-h2a.md)) |
| `js/people.js`, `js/people-text.js` | THE HUMAN FACTOR H1: 공통 인물 등록소 — 라이벌 · 인재 · 비서실 · 운용 책임자를 한 인물 ID로, 인생 기록 · 성격 · 관계 · 기억 · 재산 참조, 옛 저장 이전 ([설명](docs/human-factor-h1.md)) |
| `js/ui-*.js`, `js/icons.js` | 12개 메뉴 화면 |

차트는 TradingView Lightweight Charts, 아이콘은 Lucide를 사용합니다. 차트 라이브러리와 글꼴은 `vendor/`에 들어 있어 인터넷 없이도 동작합니다.

테스트: `npm test` (저장 형식·이전, 오프라인 전제 단위 테스트, 의존성 없음) · `npm run smoke` (외부 접속을 막은 브라우저 스모크 테스트, Playwright 필요: `npm i && npx playwright install chromium`)

문서: [개인 세제 설계](docs/personal-tax-design.md) · [위험 · 사건 설계](docs/threat-design.md) · [세제 · 위험 인터페이스](docs/TAX_RISK_API.md) · [병렬 개발 · 배포 규칙](docs/PARALLEL_DEV.md) · [빌드 기록](docs/BUILDS.md) · [로드맵](docs/ROADMAP.md) · [INNER CIRCLE 1차 · 비서실](docs/inner-circle-1.md) · [2차](docs/inner-circle-2.md) · [3차 저택 시설](docs/inner-circle-3.md) · [4차 패밀리오피스](docs/inner-circle-4.md) · [5차 비상장·부동산 위임](docs/inner-circle-5.md) · [6차 책임자 연봉 · 메신저 연동](docs/inner-circle-6.md) · [INNER CIRCLE 사건 기록](docs/IC_EVENTS.md) · [7차 검증 · 대규모 운용](docs/inner-circle-7.md) · [CIO 대사 집필 자료](docs/content/cio/README.md) · [8차 WORLD FOUNDATION](docs/inner-circle-8.md) · [공통 엔진 소유](docs/WORLD_FOUNDATION.md) · [외부 라이선스 고지](THIRD_PARTY_NOTICES.md) · [라이선스 관리대장](docs/LICENSE_AUDIT.md) · [명세 목록](docs/MASTER_SPEC.md) · [백로그](docs/BACKLOG.md) · [상용화 준비](docs/COMMERCIAL_RELEASE.md) · [8.5.2 ACADEMY 2차](docs/academy-2-v8.5.2.md) · [V8.5 인재 도감 · 대학 · UI RELEASE 2 일부](docs/academy-v8.5.md) · [V8.4 상권 · 법인 전환](docs/business-world-v8.4.md) · [V8.3 지배구조 · 경영 계약 · 프리셋](docs/governance-v8.3.md) · [V8.2 UI RELEASE 1 · 업종 확대](docs/ui-release-1-v8.2.md) · [디자인 시스템](docs/DESIGN_SYSTEM.md) · [V8.1 BUSINESS WORLD 1차](docs/business-world-v8.1.md) · [V8.0 THE GOOD LIFE 2차](docs/good-life-v8.0.md) · [V7.9 CAPITALISM FIX](docs/capitalism-fix-v7.9.md) · [V7.8 THE MEANING OF WEALTH](docs/meaning-of-wealth-v7.8.md) · [백로그](docs/BACKLOG.md) · [V7.7.1 인재의 값어치](docs/genius-v7.7.1.md) · [V7.7 그룹 결산과 자동경영](docs/autopilot-v7.7.md) · [V7.6 인수합병과 그룹](docs/takeover-v7.6.md) · [V7.5 연구와 특허](docs/inventor-v7.5.md) · [V7.4 인재 시스템](docs/talent-v7.4.md) · [V7.3.1 밸런스 보고](docs/balance-v7.3.1.md) · [역방향 시장 연결 설계](docs/reverse-link-design.md)
