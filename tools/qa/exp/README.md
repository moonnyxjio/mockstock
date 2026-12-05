# QA 게임 경험 시험 (독립 QA 세션)

게임 코드를 바꾸지 않는다. 결과 해석은 [docs/QA_GAME_EXPERIENCE.md](../../../docs/QA_GAME_EXPERIENCE.md). 개발 세션은 합격 기준 확인에 그대로 쓴다.

| 파일 | 내용 | 실행 |
|---|---|---|
| `qa-sim.js` | 플레이어 유형 A~H 3년 시뮬, 유형별 저장 생성(`$OUT/<유형>.save`) | `OPEN=0 node qa-sim.js A 36 5` (`OPEN=0`이면 메뉴 전체 개방 없이) |
| `qa-react.js` | 활동(연봉 인상·해고·요트·저택·창업·대학·장학금·패밀리오피스·점포) 뒤 30거래일 NPC 반응을 대조군과 비교 | `node qa-react.js` |
| `qa-rep.js` | 방치 플레이 N년 반복 측정 — 전체·인물별·상황별·연속 노출 | `node qa-rep.js 30` |
| `qa-long.js` | 1·5·10·30·50·100년 순자산·반복률·저장 크기·1년 진행 시간 | `node qa-long.js 9 100` |
| `qa-office.js` | 비서실 LV 달성 개월 수(최적 정책, 시드 5개) | `node qa-office.js` |
| `qa-notif.js` | 저장을 열고 「1년」 버튼으로 1년 진행 — 멈춤·결정 창·토스트 수 | `PLAYWRIGHT=… node qa-notif.js A D` |
| `qa-browser.js` | 폭 360~1280 시작 경로·유형별 화면 검사 | `PLAYWRIGHT=… node qa-browser.js` |

`OUT` 환경변수로 출력 폴더를 정한다(기본: 임시 폴더). 브라우저 시험은 화면 폭 흉내이지 실기기 시험이 아니다.
