# MASTER SPEC — 명세 목록

게임 개발 명세와 상용화 명세를 따로 관리한다. 구현 상태는 [BACKLOG](BACKLOG.md)에 적는다.

## 게임 개발

| 명세 | 요지 | 상태 |
|---|---|---|
| [LIVING CAPITALISM](specs/living-capitalism.md) | 전체 구조와 릴리스 A~F 순서 | 진행 중 (A·B 1차 완료) |
| [THE PRICE OF POWER](specs/price-of-power.md) | 사업 위험, 소유권·경영권, 법률·평판 | A에서 일부 구현 |
| [ANTI-BOREDOM](specs/anti-boredom.md) | 성공해도 사라지지 않는 전략적 깊이, 예고되는 위기 | 백로그 |
| [THE HUMAN FACTOR](specs/human-factor.md) | 자율 NPC, 다차원 인간관계, 연애·가족·세대교체 (H1~H7) | 백로그 |
| [CAPITALISM & IDIOTS](specs/capitalism-and-idiots.md) | 블랙코미디 대사 엔진, 콘텐츠 데이터 분리 | 백로그 · [대사 원고 VOL.01–07](content/CI_INDEX.md) |
| [THE POWER GAME](specs/power-game.md) | 다차원 권력 지표, 정부·정책, 기관 (W1~W8) | 백로그 |
| [THE INNER CIRCLE](specs/inner-circle.md) | 개인 비서실, 명령 센터, 저택 시설, VIP | 백로그 |
| [APPOINTMENTS & VIP ACCESS](specs/appointments-vip.md) | 회장 개인 일정 · 면담 · VIP 접근 · 초청 · 의전 (A1~A7). INNER CIRCLE 11장의 두 화면을 구체화 | A1~A3 구현 (8.6.24, [appointments-vip-1](appointments-vip-1.md)) · 2차 지시([원문](specs/appointments-vip-2-directive.md)) 일부 구현 (8.6.24, [appointments-vip-2](appointments-vip-2.md)) · 3차 지시 SOCIAL CAPITAL([원문](specs/appointments-vip-3-directive.md)) 일부 구현 (8.6.32, [appointments-vip-3](appointments-vip-3.md)) · A4~A7 백로그 |
| [THE ART OF CAPITALISM](specs/visual-experience-2.md) | VISUAL EXPERIENCE 2.0 — 콘텐츠별 화면 재설계, UI RELEASE 1~6 | UI RELEASE 1 완료 (V8.0 그림·쇼핑·부동산, V8.1 점포·스타트업, V8.2 기업 분석·[디자인 시스템](DESIGN_SYSTEM.md)) · 2 일부(V8.5 LIFE 머리말·영수증) · 3~6 백로그 |

## 상용화

| 명세 | 상태 |
|---|---|
| [COMMERCIAL RELEASE](COMMERCIAL_RELEASE.md) · [MASTER PLAN 원문](specs/commercial-release-master-plan.md) · [ROADMAP](ROADMAP.md) | V2.0(00~20장)·V3.0 PART II(21~44장) 원문 보존, 장별 업무 대조 완료. 구현은 장별 상태 참고. 범위 동결안·수익화 비교·iOS 조사: [RELEASE_SCOPE](RELEASE_SCOPE.md) · [MONETIZATION](MONETIZATION.md) · [MOBILE_APP](MOBILE_APP.md) (초안) |
| [LICENSE AUDIT](LICENSE_AUDIT.md) · [THIRD-PARTY NOTICES](../THIRD_PARTY_NOTICES.md) | 외부 리소스 전수 조사 1차 완료, 원문 보존, 게임 안 고지 화면 |

## 공통 원칙

- 현재 진행 중인 개발을 중단하지 않고 단계적으로 넣는다.
- 장식용 수치·가짜 버튼을 만들지 않는다. 구현되지 않은 기능은 표시하지 않는다.
- 성공한 플레이어를 벌주는 난이도 보정, 근거 없는 자산 삭제, 무작위 파산은 하지 않는다.
- 기존 저장 파일과 호환되게 한다.
- 실제 테스트하지 않은 것을 완료로 적지 않는다.
