# THIRD-PARTY NOTICES

MARKET MASTERS가 쓰는 외부 라이브러리·글꼴과 그 라이선스. 원문은 [`licenses/`](licenses/)에 받은 그대로 보존한다.
게임 안에서는 설정 › 크레딧 · 라이선스, 또는 화면 맨 아래 「Third-Party Licenses」에서 같은 내용을 볼 수 있다.

MARKET MASTERS 자체의 코드·문구·상품 그림·가상 브랜드는 이 목록에 포함되지 않는다 (© 2026 Evelyn).

| 구성 요소 | 버전 | 저작권자 | 라이선스 | 쓰는 곳 | 원문 |
|---|---|---|---|---|---|
| [TradingView Lightweight Charts™](https://github.com/tradingview/lightweight-charts) | 5.0.8 (`vendor/lightweight-charts/`에 원본 그대로) | TradingView, Inc. | Apache License 2.0 | 모든 가격 차트 | [lightweight-charts-5.0.8-LICENSE.txt](licenses/lightweight-charts-5.0.8-LICENSE.txt) · [lightweight-charts-5.0.8-NOTICE.txt](licenses/lightweight-charts-5.0.8-NOTICE.txt) |
| [fancy-canvas](https://github.com/tradingview/fancy-canvas) | 2.1.0 | TradingView, Inc | MIT | Lightweight Charts에 포함된 종속 라이브러리 | [fancy-canvas-2.1.0-LICENSE.txt](licenses/fancy-canvas-2.1.0-LICENSE.txt) |
| [tslib (일부)](https://github.com/Microsoft/tslib) | Lightweight Charts 5.0.8에 포함된 부분 | Microsoft Corporation | BSD Zero Clause (0BSD) | Lightweight Charts에 포함 | [tslib-LICENSE.txt](licenses/tslib-LICENSE.txt) |
| [Lucide](https://github.com/lucide-icons/lucide) | 0.469.0 (lucide-static) | Lucide Contributors · Cole Bemis (Feather 유래 부분) | ISC · Feather 유래 부분은 MIT | 아이콘 92개의 도형 데이터 | [lucide-0.469.0-LICENSE.txt](licenses/lucide-0.469.0-LICENSE.txt) · [feather-LICENSE.txt](licenses/feather-LICENSE.txt) |
| [IBM Plex Mono](https://github.com/google/fonts/tree/main/ofl/ibmplexmono) | v20 · npm @fontsource/ibm-plex-mono 5.3.0 (`vendor/fonts/`) | IBM Corp. | SIL Open Font License 1.1 | 숫자·코드 글꼴 | [OFL-IBMPlexMono.txt](licenses/OFL-IBMPlexMono.txt) |
| [Noto Sans KR](https://github.com/google/fonts/tree/main/ofl/notosanskr) | v40 가변 · npm @fontsource-variable/noto-sans-kr 5.3.1 (`vendor/fonts/`) | Adobe | SIL Open Font License 1.1 | 본문 글꼴 | [OFL-NotoSansKR.txt](licenses/OFL-NotoSansKR.txt) |
| [Saira Semi Condensed](https://github.com/google/fonts/tree/main/ofl/sairasemicondensed) | v15 · npm @fontsource/saira-semi-condensed 5.3.0 (`vendor/fonts/`) | The Saira Project Authors | SIL Open Font License 1.1 | 제목 글꼴 | [OFL-SairaSemiCondensed.txt](licenses/OFL-SairaSemiCondensed.txt) |

## 필수 고지

**TradingView Lightweight Charts™** — NOTICE 파일 원문:

```
TradingView Lightweight Charts™
Copyright (с) 2025 TradingView, Inc. https://www.tradingview.com/
```

배포 패키지의 README는 NOTICE의 고지문과 <https://www.tradingview.com/> 링크를 사용자가 볼 수 있는 화면에 넣도록 요구한다. 게임 화면 맨 아래와 크레딧 창에 넣었다.

**Lucide** — ISC. 일부 아이콘은 Feather(MIT, Cole Bemis)에서 유래했다. 두 라이선스 원문을 모두 보존한다.

**글꼴** — SIL Open Font License 1.1. 글꼴 파일을 `vendor/fonts/`에 함께 넣어 배포하므로 저작권 고지와 라이선스 원문(`licenses/OFL-*.txt`)을 같이 둔다. 파일은 수정하지 않았고 이름도 바꾸지 않았다(OFL의 예약 글꼴 이름 조항).

## 배포하지 않는 개발 도구

Playwright, Google Chrome, Node.js는 개발 중 시험에만 쓰며 게임과 함께 배포하지 않는다.
