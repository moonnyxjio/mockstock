# CAPITALISM & IDIOTS 2차 — PRIVATE OFFICE 연동 · MESSAGES 스레드 · VOL.09–11 (8.6.3)

1차 문서: [ci-engine-1](ci-engine-1.md). 권별 현황: [CI_INDEX](content/CI_INDEX.md).

## 1. 네 가지 완료 기준

| 기준 | 상태 |
|---|---|
| ① 원고 보존 | VOL.01–11 11권 — 업로드 원본과 바이트 동일 |
| ② 정적 검증 | 11권 — 인벤토리 수량 일치, 형식 경고 0, ID·동일 문장 중복 0, ID 빈 번호 0. 누계 3,079 · 314 · 78 · 133 · 6,495 = 창립자 집계와 같음 |
| ③ 엔진 연동 | 독립 대사 142줄(VOL.01 56 · VOL.02 33 · VOL.03 28 · VOL.08 25), 사건 5, 서사 1, 단체 1. VOL.04–07 · 09–11은 화자(연인·가족·학생·경쟁사 CEO 등)나 기능이 없어 비활성 |
| ④ 플레이테스트 | 미실시 |

## 2. PRIVATE OFFICE (VOL.03 · VOL.08)

비서실 엔진(`js/office.js`, INNER CIRCLE 세션 담당)은 이미 업무 단계(assign → research → nego → wait → exec → done / fail / cancel), 직원 능력에 따른 조사 정확도(`(1 − sk/100)` 오차), 신뢰·만족도, 연봉 인상, 외부 이직 제안, 사직, 은퇴를 계산한다. 대사 엔진은 **그 상태를 읽기만** 하고 계산을 바꾸지 않는다.

| 상태 변화 | 트리거 | 화자 |
|---|---|---|
| 첫 직원 / 이후 직원 고용 | `office.first_hire` · `office.onboarding` | 새 직원 |
| 명령 접수 | `office.command_received` (+ `scout_command`, `duplicate_command`) | 담당자 |
| 결재 대기 | `office.approval_pending` — office.js가 `MM.ciOfficeLine(G, s, 'wait')`로 요청 | 담당자 |
| 완료 (회장 반려 제외) | `office.task_completed` (+ 스카우트 완료 · 예산 이내 · 조기 완료) | 담당자 |
| 실패 | `office.task_failed` (+ 예산 · 결재 기한 초과) | 담당자 |
| 처리 한도 초과 | `office.queue_overflow` | 그 직원 |
| 월간 보고 | `office.executive_brief` · `office.daily_brief` — `MM.ciOfficeLine(G, s, 'report')` | 보고자 |
| 연봉 인상 | `office.salary_review` (`raise_approved`) | 그 직원 |
| 이직 제안 · 사직서 | `office.retention_review` · `office.staff_departure` (`own_external_offer`) | 그 직원 |
| 정년 은퇴 예고 | `office.staff_departure` (`own_retirement_notice`) | 그 직원 |
| 퇴사 예정 · 실제 퇴사 | `office.handover` · `office.staff_departure` | 남는 동료 |

- 퇴사하면 office.js가 직원을 명단에서 지워 권한이 없어진다. 대화 쪽은 `P.dlg.alumni`에 인물 ID · 이름 · 역할 · 입사일 · 퇴사일을 남겨 지난 대화가 그대로 남는다.
- 원고 대사가 맞지 않으면 `ciOfficeLine`이 null을 돌려주고, office.js는 자기 임시 대사(`tmpLines`)를 쓴다.
- 끈 대사 32줄(1차 16 + 2차 비서실 16, 이유 포함)은 `js/dialogue.js`의 `OFF` 표와 CI_INDEX에 있다 — 예: 인수인계 기능이 없어 「인계했습니다」 문장, 우선순위 설정 기능이 없어 「모두 최상으로 설정하셨습니다」.
- VOL.08이 요구한 「SSS급 직원의 처리량·정확도·협상 성과 차이」와 업무별 증빙은 대사가 아니라 비서실 엔진 기능이다. 현재 엔진은 정확도 차이를 계산하지만 처리량은 역할별 고정값이다 — INNER CIRCLE 백로그에 넘겼다.

## 3. 인물 식별

- 화자는 이름이 아니라 키로 찾는다: `rv:value`(라이벌), `of:OF3`(비서실), `tl:T12`(인재). 스레드도 키별이다.
- RISK = 라이벌 `risk`, 게임 이름 「정다은」. 원고 VOL.01 보이스 바이블 표의 「정다운」은 원고 쪽 표기라 원문은 고치지 않는다.
- 비서실 후보 이름 생성(`js/office.js`의 `uniqName`)이 라이벌 이름을 만들지 않는다 — 20시드 × 12달 후보 전수 확인 0건.

## 4. MESSAGES

- 보낸 사람별 스레드 · 분류(전체 / 업무 보고 / 라이벌 / 사건·서사 / 단체 / 중요) · 읽음 표시(`P.dlg.rd`).
- 대화함 200개 상한 — 꽉 차면 중요하지 않은 오래된 대화부터 지우고 사건 · 서사 · 단체 대화 · 중요 트리거는 남긴다.
- 일상 대사 하루 상한을 시장·라이벌과 비서실 채널로 나눠 각 3줄. 같은 날 여러 명을 고용해도 입사 대사는 하나.
- 반복 규칙은 원고 지침 그대로(같은 화자 180거래일 · 최대 2번 · 최근 20개 회피). 그래서 한 스레드 안에 같은 대사가 2년쯤 뒤 한 번 더 나올 수 있다.

## 5. 시험

- `npm test` 23건 — 원고 해시 · 인벤토리 · 중복 · 연속성, 경제 엔진 불변, 대량 주문 사건, 비공개 사건, 저장 결정성, 반복 규칙, 비서실 연동, 인물 키 식별.
- `tools/qa/ci/t-ci-exit.js` — 창업 → 상장 → 실제 블록딜(10%, 할인 12%) → 실제 경영권 매각까지 진행, 그 사건의 대사와 엑시트 장부 감사 0.
- `tests/smoke.js` — 현재 첫 화면(`onbStart`), 저장 키(`UI.BAK` · `UI.RESCUE`), 깨진 저장 자동 복구 설계에 맞게 고쳐 전부 통과.
- 다른 세션의 시험 t160 · t170 · t171 · t172 · t180 · t185 · t188 · t189 통과.
- 브라우저 1280 · 390px: MESSAGES 스레드 · 답장 · 모바일 목록 ↔ 스레드, 콘솔 오류 0, 가로 넘침 없음. 실제 기기 시험은 아님.

## 6. VOL.12 (8.6.5)

- 보존 · 정적 검증 완료. 누계 3,279 · 338 · 84 · 143 · 6,955 = 원고 집계와 같음. 다음 원고 ID: D3280 · E339 · A85 · G144.
- 연동 0줄: `nonsense.*` 25종은 친목 모임(모임 ID · 참여자 · 동의 · 가상 직함 · 놀이 토큰 · 기념품) 상태가 있어야 참이 된다. 원고 지침대로 모임 데이터는 실제 기업·자산 장부와 분리해 새로 만들어야 하며, 그 모듈이 생길 때까지 비활성.
