# LICENSE AUDIT — 라이선스 관리대장

상업적 출시를 위한 외부 리소스 조사 기록. 새 라이브러리·글꼴·이미지를 넣을 때마다 이 표와 [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md), `licenses/`, `js/notices.js`를 함께 고친다.

조사일 2026-12-05 · 대상 커밋: V8.0 이후. **이 문서는 법률 자문이 아니다.** 출시 전 전문가 검토가 필요한 항목은 따로 표시했다.

## 1. 조사 방법

- `index.html`, `styles.css`, `js/*.js` 전체에서 외부 주소와 불러오는 파일을 검색했다.
- 차트 라이브러리는 npm에서 **실제 쓰는 버전(5.0.8)** 의 배포 패키지를 받아 `LICENSE`, `README`, 배포 파일 머리말을 읽었다. `NOTICE`는 패키지에 없어서 GitHub의 `v5.0.8` 태그에서 받았다.
- 아이콘은 `js/icons.js`의 92개 도형을 `lucide-static 0.469.0`의 SVG와 하나씩 비교했다 — 92개 모두 도형 값이 같다.
- 글꼴 라이선스는 Google Fonts 저장소(`google/fonts`)의 각 글꼴 폴더 `OFL.txt`를 받았다.

## 2. 게임과 함께 배포되거나 실행 중 불러오는 외부 리소스

| 리소스 | 버전 | 출처 | 저작권자 | 라이선스 | 상업 이용 | 의무 | 상태 |
|---|---|---|---|---|---|---|---|
| TradingView Lightweight Charts™ | 5.0.8 | `vendor/lightweight-charts/` (npm 배포 파일 원본) | TradingView, Inc. | Apache-2.0 | 가능 | LICENSE·NOTICE 보존, NOTICE 고지문과 tradingview.com 링크를 사용자 화면에 표시 | **이행** — 화면 맨 아래, 크레딧, 라이선스 화면 |
| fancy-canvas | 2.1.0 | 차트 배포 파일에 포함 | TradingView, Inc | MIT | 가능 | 저작권·허락 고지 보존 | 이행 |
| tslib (일부) | 차트 5.0.8에 포함된 부분 | 차트 배포 파일에 포함 | Microsoft Corporation | 0BSD | 가능 | 없음 | 원문 보존 |
| Lucide | 0.469.0 (도형 대조로 확인) | `js/icons.js`에 92개 도형 수록 | Lucide Contributors · Cole Bemis | ISC · Feather 유래분 MIT | 가능 | 저작권·허락 고지 보존 | 이행 |
| IBM Plex Mono | v20 (@fontsource/ibm-plex-mono 5.3.0) | `vendor/fonts/` | IBM Corp. | OFL-1.1 | 가능 | 글꼴 파일을 함께 배포하면 고지·원문 동봉. 글꼴만 따로 판매 금지 | 원문 보존 · 버전 고정 |
| Noto Sans KR | v40 가변 (@fontsource-variable/noto-sans-kr 5.3.1) | `vendor/fonts/` | Adobe | OFL-1.1 | 가능 | 위와 같음 | 원문 보존 · 버전 고정 |
| Saira Semi Condensed | v15 (@fontsource/saira-semi-condensed 5.3.0) | `vendor/fonts/` | The Saira Project Authors | OFL-1.1 | 가능 | 위와 같음 | 원문 보존 · 버전 고정 |

「상업 이용 가능」은 각 라이선스 원문을 읽고 적은 것이다. 라이선스 해석이 걸린 최종 판단은 출시 전 검토 대상이다.

## 3. 자체 제작물 (외부 라이선스와 구분)

| 대상 | 위치 | 비고 |
|---|---|---|
| 게임 코드 | `js/*.js`, `index.html`, `styles.css` | © 2026 Evelyn. 저장소에 공개 라이선스 파일 없음 = 별도 허락을 준 적 없음 |
| 상품·집·건물 그림 107종 | `js/art.js` | 코드로 그린 벡터. 외부 이미지·실제 제품 디자인 없음 |
| 가상 기업·브랜드·인물 이름, 뉴스·설명 문구 | `js/data.js`, `js/life.js` 등 | 지어낸 것 |
| NPC 대사 원고 | `docs/content/` | 별도 창작 원고. 게임에는 아직 들어가지 않음 |

## 4. 출처 불명확 · 확인 필요 (출시 전 처리)

| 항목 | 문제 | 필요한 조치 |
|---|---|---|
| 가상 브랜드·기업 이름 | 실제 등록 상표와 겹치는지 **조사하지 않았다** (상품 브랜드 39개, 상장 기업·라이벌·인재 이름) | 출시 국가별 상표 검색, 겹치면 교체 |
| AI가 만든 코드·그림·문구 | 코드와 그림 대부분을 AI(Claude)가 작성했다. AI 생성물의 저작권 보호 범위는 나라마다 다르고 확정되지 않은 부분이 있다 | 「All rights reserved」 표기와 권리 주장 범위에 대한 법률 검토 |
| 이용약관 | 없음 | 법률 검토 뒤 작성. 지금은 화면에 넣지 않았다 |
| 개인정보 처리방침 | 크레딧 창에 사실 안내만 있음 | 스토어 제출용 정식 문서 필요 |

상업 이용이 제한된 리소스는 이번 조사에서 발견되지 않았다. 다만 위 「조사하지 않았다」 항목은 적합 판정을 내리지 않은 상태다.

## 5. 배포하지 않는 개발 도구

Playwright, Google Chrome, Node.js, Python — 시험에만 쓰고 게임에 포함하지 않는다.

## 6. 모바일 앱 패키징 때 할 일

- `licenses/` 폴더와 `js/notices.js`를 앱에 포함 (Third-Party Licenses 화면이 오프라인에서도 열려야 한다)
- 차트 라이브러리 파일을 앱 안에 넣을 때 파일 머리말의 저작권 주석을 지우지 않는다
- 글꼴 파일을 넣으면 각 OFL 원문을 함께 넣는다
- NOTICE 고지문과 tradingview.com 링크가 앱 화면에서 보이는지 다시 확인

## 7. 갱신 절차

1. 새 리소스를 넣기 전에 라이선스 원문을 받아 `licenses/`에 저장
2. 이 문서 2번 표와 `THIRD_PARTY_NOTICES.md`에 추가
3. `js/notices.js`를 원문에서 다시 생성
4. 출처·버전을 확인하지 못한 리소스는 4번 표에 올리고 출시 전까지 교체하거나 확인
