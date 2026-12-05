# 빌드 기록

빌드 식별자(`MM.BUILD.id`)마다 어느 커밋이고 어디에 올라가 있는지 적는다. 규칙은 [PARALLEL_DEV](PARALLEL_DEV.md).

| 빌드 id | 커밋 | main | Pages | 아티팩트 | 들어 있는 것 |
|---|---|---|---|---|---|
| (식별자 없음) | `81c18c9` | ○ | ○ | △ 비서실 빠짐 | V8.5 + 비서실. 아티팩트에는 비서실 파일이 없었다 |
| (식별자 없음) | `85932a3` | ○ | × | × | 위 + T1 저장 압축. Pages와 아티팩트에는 올라가지 않았다 |
| `8.5.1+20261205a` | `b6ec521` (+ 이 표를 고친 기록 커밋) | ○ | ○ | ○ | V8.5 + 비서실(스카우트 필터 수정) + T1 저장 압축 + 빌드 식별자. 세 곳의 JS · CSS · index.html이 같다 |
| `8.5.2+20261205b` | `bb38f53` (+ 기록 커밋) | ○ | ○ | ○ | 위 + ACADEMY 2차(교수·연구·특허·기술 이전·순위·장부·자동 운영). 아티팩트에는 `build.js` · `academy.js` · `ui-o.js` 3개를 올렸고 나머지는 8.5.1과 같다 |
| `8.5.3+20261205c` | `c5026c8` (+ 기록 커밋) | ○ | ○ | △ vendor 묶음 없음 | 위 + PR #1~#3(오프라인 포함 · 저장 형식 번호 · 온보딩 · 오늘의 시드). 아티팩트는 JS · CSS · index.html이 같고, 글꼴·차트 파일(vendor/)만 올리지 않아 CDN 대체 경로로 받는다 |
| `8.5.4+20261205d` | `2bc48b9` (+ 기록 커밋) | ○ | ○ 오프라인 배포본 | △ 미리보기(CDN 대체) | 위 + 점포 법인 지분 재매입, 단일 장부 경로 시험. V8.6의 1단계 — IPO는 아직 없다 |
| `8.5.5+20261205e` | `fdbea54` (+ 기록·시험 커밋) | ○ | ○ 오프라인 배포본 (Pages에서 id 확인) | △ 미리보기(CDN 대체) · JS 4개 갱신 | 위 + INNER CIRCLE 2차(학술 고문·법률고문·집사, 교수 영입·특허 기술 이전·지배구조 점검), 인수 대상 조사 npc 포함 |
| `8.5.6+20261205f` | `b9168c1` (+ 기록 커밋) | ○ | ○ 오프라인 배포본 | △ 미리보기(CDN 대체) · `build.js` · `ui-d.js` · `ui-l.js` · `styles.css` 4개 갱신, 나머지는 8.5.5와 같음(해시 확인) | 위 + BUSINESS 사업 경로 화면(점포 → 기업 순서, 단계별 필요 자금). 엔진·저장 변경 없음 |
| `8.5.7+20261205g` | `7280903` | ○ | ○ 오프라인 배포본 | △ 미리보기(CDN 대체) · `build.js` · `store.js` 2개 갱신 | 위 + 소자본 점포 업종 3개(푸드트럭 · 무인 매장 · 배달 전문점), 업종별 본부 조직비 배수 |
| `8.6.0+20261205h` | `7ee1204` (+ 기록 커밋) | ○ | ○ 오프라인 배포본 (Pages에서 id 확인) | △ 미리보기(CDN 대체) · JS 15개 갱신(`biz` `board` `build` `deal` `group` `store` `talent` `tech` `world` `ui-a` `ui-d` `ui-e` `ui-f` `ui-h` `ui-l`), 나머지는 8.5.7과 같음(해시 확인) | 8.5.7 + V8.6 FROM STORE TO EMPIRE: 점포 법인 → 회사 객체 → 상장 · 배당 · 주주총회 · 지주회사 편입 · 경영권 매각. 저장 형식 그대로(2). 8.5.7(`7280903`)의 줄은 그 세션의 브랜치 `claude/startup-loan`에 있다 |
| `8.6.1+20261205i` | `c7dfa8d` (+ 기록 커밋) | ○ | ○ 오프라인 배포본 (Pages에서 mansion.js 확인) | △ 미리보기(CDN 대체) · 7개 파일 갱신 | 8.6.0 + INNER CIRCLE 3차 저택 시설 슬롯 `P.lx.fac`, 비서실 임시 대사 분리 |
| `8.6.3+20261205k` | `37a1b7c` | ○ | ○ 오프라인 배포본 (main = gh-pages = 37a1b7c 재조회 확인, 몇 분 뒤 8.6.4가 그 위에 배포됨) | — 이 세션은 아티팩트를 게시하지 않음 (8.6.4 기록에 같은 파일 포함) | 8.6.2 + CAPITALISM & IDIOTS 1·2차: 원고 VOL.01–11 보존 · 대사 엔진(트리거 31종 · 연동 대사 142줄 · 사건 5 · 서사 1 · 단체 1) · PRIVATE OFFICE 연동 · MESSAGES 스레드 · 비서실 후보 이름의 라이벌 이름 충돌 방지 · smoke 시험 갱신 |
| `8.6.4+20261205l` | `55d68ab` (+ 기록 커밋) | ○ | ○ 오프라인 배포본 (Pages에서 id 확인) | △ 미리보기(CDN 대체) · 21개 파일 갱신(`build` `store` `office` `ci-vol01~11` `dialogue` `ui-core` `ui-l` `ui-p` `onboard` · `onboard.css` · `index.html` — 8.6.3 CI 파일이 아티팩트에 빠져 있어 함께 올림, 나머지는 해시 일치 확인) | 8.6.3 + 개점 계획(운전자금 경고) · 시작 화면 「다른 방식으로 시작」 카드 · 대출 단일 장부 단계별 시험 · 난이도 비교 |
| `8.6.5+20261205m` | `0fc782f` (+ 기록 커밋) | ○ | ○ 오프라인 배포본 (Pages 배포 작업 성공, gh-pages에 family.js 확인) | △ 미리보기(CDN 대체) · 6개 파일 갱신 | 8.6.4 + INNER CIRCLE 4차 FAMILY OFFICE, 연구실 경험치 조정 |
| `8.6.6+20261205n` | 8.6.5 FAMILY OFFICE(`0fc782f`) 위 기록 커밋 | ○ | ○ 오프라인 배포본 (main = gh-pages 재조회 확인) | 아래 「아티팩트」 항목 참고 | 8.6.5 + CAPITALISM & IDIOTS VOL.12 원고 보존 · 정적 검증(SEASON 1 동결: 3,279 · 338 · 84 · 143 · 6,955), `nonsense.*` 비활성, 사업 밸런스 결정 BAL-1~3 기록(구현은 점포·대출 세션) |
| `8.6.7+20261205o` | `48a4e71` | ○ | ○ 오프라인 배포본 | △ 미리보기(CDN 대체) · `build` `store` `ui-d` `ui-e` `ui-l` 5개 갱신 | 8.6.6 + 점포 · 점포 법인 가치평가(업종 · 성과 배수 1.2 ~ 6배, 차입 위험 할인). 저장 형식 그대로 |
| `8.6.7+20261205o` | `48a4e71` (위 줄과 같은 빌드 — 기록 중복) | ○ | ○ 오프라인 배포본 | △ 미리보기(CDN 대체) · `build` `store` `ui-d` `ui-e` `ui-l` 5개 갱신 | 8.6.6 + 점포 · 점포 법인 가치평가(업종 · 성과 배수 1.2 ~ 6배, 차입 위험 할인). 저장 형식 그대로 |
| `8.6.8+20261205p` | `a954253` (+ 기록 커밋) | ○ | ○ 오프라인 배포본 (Pages 배포 성공, gh-pages에 wealth.js 확인) | △ 미리보기(CDN 대체) · 10개 파일 갱신(ENGINE 3 포함) | 8.6.7 + ENGINE 3(PR #5) + INNER CIRCLE 5차 PRIVATE WEALTH |
| `8.6.9+20261205q` | `cab68f1` | ○ | ○ 오프라인 배포본 | △ 미리보기(CDN 대체) · `build` `estate` `ui-j` `game` + PR #5의 `engine` `ui-c` `ui-core` | 8.6.8 + 부동산 건물별 이력 · 상세 창, 70년 넘는 저장 불러오기 수정, PR #5 시장 엔진 3. 주의: PR #5는 식별자를 바꾸지 않고 main에 합쳐져, 그사이 main의 8.6.7은 Pages의 8.6.7과 파일이 달랐다 |
| `8.6.10+20261205r` | `e24b4fd` (+ 기록 커밋) | ○ | ○ 오프라인 배포본 (Pages에서 id 재조회 확인) | △ 미리보기(CDN 대체) · 7개 파일 갱신(`build` `estate` `store` `ui-j` `ui-l` `ui-office` · `styles.css`), 나머지 해시 일치 | 8.6.9 + BAL-1(경영 선택 · 단골) · BAL-2(극소자본 1인 업종 7종) · BAL-3(개점 계획 세 갈래) · 저택 배치도 · 건물 상세에 투자원금 |
| `8.6.11+20261205s` | `cd2f722` (+ 기록 커밋) | ○ | ○ 오프라인 배포본 | △ 미리보기(CDN 대체) · `build` `ui-j` `styles.css` 3개 갱신, 나머지 해시 일치 확인 | 8.6.10 + 컬렉션 전시실 · 경매 결과 연출 · LIFE 주거의 저택 시설 요약. 엔진 · 저장 그대로 |
| `8.6.12+20261205t` | `d5efffe` (+ 기록 커밋) | ○ | ○ 오프라인 배포본 (Pages 배포 성공, gh-pages build.js id 재조회 확인) | △ 미리보기(CDN 대체) · `build` `family` `wealth` `ui-office` 4개 갱신(버전 1796478792-0180), 나머지 해시 일치 확인 | 8.6.11 + INNER CIRCLE 6차: 책임자 연봉 등급 · 계약 · 위약금 · 비용 전/후 수익 · 메신저 연동 계약 `MM.icAction` |
| `8.6.13+20261205u` | `0db319a` (+ 기록 커밋) | ○ | ○ 오프라인 배포본 (Pages build.js id 재조회 확인) | △ 미리보기(CDN 대체) · `build` `life` `ui-j` `ui-n` `styles.css` 5파일 게시, 나머지 해시 동일 (artifact version 1796479398-9203) | 위 + 호가 경매장 · MY COLLECTION · 사면 바뀌는 것 · BAL 검증 2. 시험 `tgood` · `tbal2` |
| `8.6.14+20261205v` | 8.6.13 LIVE AUCTION 위 커밋 | ○ | ○ 오프라인 배포본 (main = gh-pages 재조회 · Pages build.js id 확인) | △ 미리보기(CDN 대체) · `index.html` `build.js` `talk.js` `talk-temp.js` `talk-vol01.js` `talk-pilot.js` `ui-p.js` `ui-q.js` 추가·갱신 | 8.6.13 + NPC EXPERIENCE 2.0(LIVE MESSENGER · 먼저 연락 · 다중 턴 · 기억 · 관계 · 단체 대화 끼어들기 · 「무슨 일?」) + GPT 공식 대화 VOL.01 64개 활성(14개 비활성 보존) · G05 프로토타입 |
| `8.6.15+20261205w` | `369f32c` (+ 기록 커밋) | ○ | ○ 오프라인 배포본 (Pages 배포 성공, gh-pages build.js id 재조회 확인) | △ 미리보기(CDN 대체) · `index.html` `build` `talk` `talk-fo-temp`(신규) `ui-q` 5개 갱신(버전 1796482173-8ed9), 나머지 해시 일치 확인 | 8.6.14 + 패밀리오피스 운용 책임자 메신저 연결(P.icev → 대화, 답장 = MM.icAction), 임시 대사 |
| `8.6.16+20261205x` | `915b64a` (+ 기록 커밋) | ○ | ○ 오프라인 배포본 (Pages 배포 성공, gh-pages build.js id 재조회 확인) | △ 미리보기(CDN 대체) · `build` `mansion` `life` `ui-office` `ui-j` 5개 갱신(버전 1796482544-992c) | 8.6.15 + 저택 시설 극장 · 수영장, 시설 잔존가치 |
| `8.6.17+20261206a` | `d5bdb4b` (+ 기록 커밋) | ○ | ○ 오프라인 배포본 (Pages build.js id 재조회 확인) | △ 미리보기(CDN 대체) · index · build · life · store · ui-l · ui-o · academy3(신규) · ui-ac3(신규) 8파일 게시 (artifact version 1796483148-d148) | 위 + ACADEMY III · 1인 사업 사장 업무량 · 카페 모방 경쟁 · 전략 묶음 · 경매 응찰자 예산. 시험 `tacad3` · `tbal2` [E][F] |
| `8.6.18+20261206c` | 8.6.17 ACADEMY III 위 커밋 | ○ | ○ 오프라인 배포본 (main = gh-pages 재조회 · Pages build.js id 확인) | △ 미리보기(CDN 대체) · `index.html` `build.js` `talk.js` `talk-vol01.js` `ui-q.js` 갱신 | 8.6.17 + NPC EXPERIENCE 2.1: 공식 VOL.01 78개 전부 활성 · 원고 자동 통합(conv-build) · 다른 엔진 연결 계약 · 급등 감지 · 나머지 라이벌 일상 연락 · 패밀리오피스 결재(CIO MESSENGER 설계 통합 + 대화 없는 결재 카드) |
| `8.6.19+20261206d` | `95a21aa` (+ 기록 커밋) | ○ | ○ 오프라인 배포본 (Pages build.js id 재조회 확인) | △ 미리보기(CDN 대체) · build · life · ui-j 3파일 게시, 나머지 해시 동일 (artifact version 1796483654-16bc) | 위 + 경매 「관심이 적은 판」 · 「유찰 재출품」. 시험 `tgood` [3c] |
| `8.6.21+20261206f` | 8.6.20 위 커밋 | ○ | ○ 오프라인 배포본 (main = gh-pages 재조회 · Pages build.js id 확인) | △ 미리보기(CDN 대체) · `build.js` `talk.js` 갱신 | 8.6.20 + CONTENT OPS: 원고 인수 절차(conv-intake · Actions conv-content) · 원고 상태 기록 · 저장 호환(retired · 대화 닫기) · 규모 측정 |
