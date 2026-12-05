# MOBILE APP — iOS 앱 전환 기술 조사

작성 2026-12-05 · 상용화 전담 세션 · 기준 main `31c8798` (8.6.14)
**상태: 조사만. Capacitor 설치·Xcode 빌드·실기기 시험은 하지 않았다** — Mac·Xcode·Apple 계정이 필요하다 (Airtable 04-01 · 04-02).
저장 시스템 구현은 기술 안정화 세션 담당. 이 문서는 요구사항만 넘긴다. Android는 후속(04-08).

## 1. 지금 웹앱 구조 (코드 실측)

| 항목 | 값 |
|---|---|
| 형태 | 빌드 도구 없는 정적 페이지. `index.html` + `js/` 68개(3.2MB) + `styles.css` · `onboard.css` + `vendor/`(글꼴·차트 4.1MB) |
| 외부 접속 | 없음. `vendor/` 실패 시에만 CDN으로 대체(`onerror`) |
| 저장 | `localStorage` (js/ui-core.js · savecodec.js · daily.js · ui-c.js). 40년 저장 ≈ 5MB, 압축 약 3.3배 |
| 백그라운드 저장 | `pagehide` · `visibilitychange(hidden)`에서 저장 (ui-core.js 134행) |
| 화면 | `<meta viewport width=device-width, initial-scale=1>` — `viewport-fit=cover` 없음, `env(safe-area-inset-*)` 사용 없음 |
| 조작 | 클릭 기반. 터치 전용 처리 없음. 390px 폭 가로 넘침 검사만 함 |
| 파일 내보내기 | 진단 보고를 `<a download>`로 내려받음(ui-k.js 38행), 저장은 텍스트 복사 |

## 2. Capacitor 적용 가능성

**가능하다.** 정적 파일을 그대로 앱 안에 넣는 구조라 웹 코드는 거의 그대로 쓴다.

공식 문서 확인 (2026-12-05):
- 현재 문서판(v9): iOS 16 이상 지원, Xcode 27.0 이상 필요 — [capacitorjs.com/docs/ios](https://capacitorjs.com/docs/ios)
- v8: Xcode 26.0 이상, Swift Package Manager 기본 — [v8 환경 설정](https://capacitorjs.com/docs/v8/getting-started/environment-setup)
- iOS 빌드에는 macOS가 필요하다 — 같은 문서

설정할 때 정할 것: 쓸 Capacitor 주 버전(v9 권장 — 착수 시점 최신 안정판 확인), 최소 iOS 버전, `webDir`(지금 저장소 루트 → 배포용 폴더로 복사하는 스크립트 필요, `docs/`·`tests/`·`tools/`는 앱에 넣지 않음).

## 3. 항목별 검토

| 항목 | 지금 | 필요한 일 | 업무 | 검증 가능 여부 |
|---|---|---|---|---|
| **오프라인 리소스** | `vendor/` 내장 완료 | 앱 번들에서는 CDN 대체 경로 제거(심사·오프라인 일관성) | 04-04 | 이 환경에서 가능 |
| **저장 연결** ⚠ | localStorage | **iOS 웹뷰의 localStorage·IndexedDB는 기기 공간이 부족하면 OS가 회수할 수 있어 「일시적」으로 봐야 한다**고 Capacitor 공식 문서가 명시. 작은 값은 Preferences, 큰 데이터는 SQLite 권장 — [Storage 가이드](https://capacitorjs.com/docs/guides/storage). 저장이 수 MB라 Filesystem 또는 SQLite 계층 필요 | 03-02 · 04-04 (기술 안정화 세션) | 실기기 필요 |
| 화면 안전 영역 | 미대응 | `viewport-fit=cover` + 상단 바·하단 메신저 단추·토스트에 `env(safe-area-inset-*)` | 04-03 | 시뮬레이터·실기기 |
| 모바일 키보드 | 확인 안 함 | 주문 수량·이름 입력 시 키보드가 입력칸·모달을 가리는지 | 04-03 | 실기기 |
| 터치 조작 | 클릭만 | 누름 영역 44pt 이상, 이중 탭 확대 방지, 길게 눌러 텍스트 선택 차단, 차트 손가락 이동 | 04-03 | 실기기 |
| 세로·가로 | 390px 세로만 검사 | 1차는 세로 고정 권장(내 의견), iPad 지원 여부 결정 | 04-03 | 시뮬레이터 |
| 장시간 성능 | 데스크톱 측정만 | 장기 진행(1년·장기 버튼) 중 메인 스레드 멈춤, 메모리, 발열 — 필요 시 Web Worker(03-10) | 03-10 · 04-05 | **실기기만** |
| 백그라운드 전환 | `pagehide`·`visibilitychange` 저장 있음 | 앱 생명주기 이벤트(`@capacitor/app`)로 저장, 저장 끝나기 전 종료돼도 원본 보존 | 04-04 | 실기기 |
| 저장 파일 내보내기 | `<a download>` · 복사 | 웹뷰에서는 `<a download>`가 기대대로 동작하지 않을 수 있어 공유 시트(Share)·Filesystem으로 교체, 가져오기는 파일 선택 | 03-05 | 실기기 |
| TestFlight | 없음 | 아래 4장 | 09-04 | 창립자 계정 필요 |

## 4. TestFlight까지 절차

1. 창립자: Apple Developer Program 가입(08-03 — **별도 승인**), App Store Connect 앱 등록(08-04)
2. Claude: Capacitor 프로젝트·배포용 폴더 스크립트·네이티브 저장 연결(04-01, 저장은 기술 안정화 세션)
3. Mac에서 Xcode 빌드·서명(04-02 — 창립자 Mac 또는 클라우드 빌드 서비스. 외부 서비스 가입은 별도 승인)
4. 연령 등급 질문지 응답. Apple은 2026-01-31까지 새 질문지 응답을 요구했고, 응답 전에는 업데이트 제출이 막힌다 — [Apple 공지](https://developer.apple.com/support/upcoming-requirements/requirement-20260131a). 새 앱은 처음 등록할 때 응답
5. 내부 TestFlight → 외부 TestFlight(외부 테스터는 베타 심사를 거침) → 09-03~05

## 5. 심사·등급 위험

- **App Review 4.2 최소 기능**: 앱은 「다시 포장한 웹사이트」 이상이어야 한다 — [Guidelines 4.2](https://developer.apple.com/app-store/review/guidelines/#minimum-functionality). 웹뷰 앱이 반복 거절된 사례가 Apple 개발자 포럼에 여럿 있다. 이 게임은 웹사이트 포장이 아니라 앱 안에 들어 있는 게임이므로 위험이 작다고 보지만(내 추정), 같은 게임을 웹에서 무료로 공개하면 차별점 질문을 받을 수 있다. 대응: 앱 번들 안에서 완전 오프라인, 네이티브 저장·공유, 브라우저 흔적(주소 이동·외부 링크 기본 동작) 제거. → 결정 D(RELEASE_SCOPE)
- **한국 등급**: Apple은 게임물관리위원회 지정 자체등급분류사업자이고, 한국 App Store 게임은 질문지 답변으로 지역 등급(전체·12·15·19)을 받는다 — [Apple 한국 연령 등급 공지](https://developer.apple.com/kr/news/?id=oj3r9pvw). 2026년 10월부터 「빈도가 낮은 욕설·노골적 유머」 등은 한국에서 12+로 간다(같은 공지) — CAPITALISM & IDIOTS 블랙코미디 대사가 해당될 수 있다.
- **웹판 등급**: 스토어 밖(GitHub Pages)에서 일반 공개하는 판은 스토어 자체등급분류의 범위가 아니다. 출시 뒤에도 웹판을 공개할지와 그때 등급분류가 필요한지는 07-08에서 전문가 확인 (법률 판단 아님 — 확인 대상으로만 기록).

## 6. 이 환경에서 지금 할 수 있는 것 / 없는 것

| 지금 가능 (Linux) | Mac·실기기 필요 |
|---|---|
| 배포용 폴더 복사 스크립트, CDN 대체 제거판 | `npx cap add ios` 이후 Xcode 빌드 |
| 안전 영역 CSS, 터치 영역 정리, 세로 고정 | 시뮬레이터·실기기 화면 |
| Playwright로 WebKit 모바일 화면 흉내 시험 (실기기 대체 아님) | 발열·메모리·백그라운드 종료 |
| 기능 스위치, 상품 목록 | TestFlight 업로드 |
