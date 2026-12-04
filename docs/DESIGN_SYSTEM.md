# 공통 디자인 시스템

화면이 늘어도 한 게임처럼 보이도록 지키는 규칙. 새 화면은 여기 있는 부품을 먼저 쓰고, 없을 때만 새로 만든다.

## 1. 색 · 글꼴 (styles.css `:root`)

| 이름 | 값 | 쓰임 |
|---|---|---|
| `--bg` `--p1` `--p2` `--p3` | #0a0b10 → #1c2030 | 바탕 → 패널 → 카드 → 눌린 면 |
| `--line` `--line2` | #222739 · #313852 | 테두리 · 강조 테두리 |
| `--t1` `--t2` `--t3` | #e8eaf2 · #9aa1b8 · #5f6781 | 본문 · 보조 · 흐린 글 |
| `--acc` | #8f7bff | 강조(누를 수 있는 것). 화면별 테마가 이 값만 바꾼다 |
| `--gold` `--em` `--warn` | #f2b84b · #2fd3a0 · #f2a73b | 성취 · 좋은 상태 · 주의 |
| `--up` `--dn` | #f04f5f · #4d8dff | 가격 상승(빨강) · 하락(파랑). **가격 등락에만 쓴다** |
| `--fb` `--fm` `--fd` | Noto Sans KR · IBM Plex Mono · Saira Semi Condensed | 본문 · 숫자 · 제목 |

금액처럼 "오르내림"이 아닌 숫자에는 빨강·파랑을 쓰지 않는다. 적자는 `--warn`, 순현금 같은 좋은 상태는 `--em`.

## 2. 화면별 테마

`UI.themeOf()`가 화면 성격을 정하고 `#view[data-th]`에 적는다. 바뀌는 것은 강조색 하나뿐이고 틀·글꼴·간격은 같다.

| 테마 | 화면 | 강조색 |
|---|---|---|
| `term` | HOME · MARKET · RESEARCH · NEWS · PORTFOLIO · WEALTH | #8f7bff |
| `corp` | BUSINESS (기업 경영) | #6aa9ff |
| `store` | BUSINESS › 점포 · 프랜차이즈 | #3fcf8e |
| `vc` | WEALTH › 스타트업 투자 | #a48bff |
| `lux` | LIFE · SHOPPING | #e3bd63 |
| `rank` | CAREER · LEAGUE | #f2a73b |
| `acad` | ACADEMY | #5cc8d8 |

새 화면을 만들면 `UI.themeOf`에 한 줄을 더한다. 테마를 새로 만들 때는 styles.css의 `#view[data-th=…]`에 강조색만 적는다.

## 3. 부품

| 부품 | 호출 | 쓰임 |
|---|---|---|
| 패널 | `UI.panel(제목, 본문, {right, sub, np})` | 모든 내용 묶음 |
| 수치 | `UI.stat(…)` · `.kv` | 이름–값 한 줄 |
| 칩 | `.chip` (`.up` `.gold`) | 분류·상태 표시 |
| 버튼 | `.btn` (`.pri` `.sm`) | `data-act`로 동작 연결 |
| 창 | `UI.modal` · `UI.confirm` · `UI.toast` | 확인·알림 |
| 아이콘 | `UI.ic(이름)` | Lucide 부분집합(icons.js)만 사용 |
| 회사 표식 | `UI.logo(종목)` · `UI.mark(이름)` | 상장사 · 이름만 있는 회사 |
| 기업 머리말 | `UI.coHero(종목)` | 기업 분석 화면 맨 위 |
| 거주지 머리말 | `UI.lxHero()` | LIFE 가계부 탭 맨 위 |
| 영수증 | ui-n.js `receipt` | 구매 직후 |
| 그림 | `MM.lxArt(상품)` · `MM.lxHomeArt(종류)` | 상품 · 건물 |

## 4. 지킬 것

- 화면의 숫자는 모두 엔진에서 온 값이어야 한다. 꾸미기용 숫자·눌러도 일이 없는 버튼은 만들지 않는다.
- 엔진에 없는 기능은 화면에 있는 것처럼 그리지 않는다.
- 폭 390px에서 옆으로 넘치지 않아야 한다. 긴 글은 `.kv`가 아니라 문단으로 쓴다.
- 새 글꼴·아이콘 묶음·그림 파일을 들이면 `docs/LICENSE_AUDIT.md`를 고친다.
- CSS 클래스 이름은 화면 머리글자를 붙인다 (`gx-` 쇼핑, `sb-` 점포, `vc-` 스타트업, `ch-` 기업 머리말). `.top`처럼 틀이 쓰는 이름과 겹치지 않게 한다.
