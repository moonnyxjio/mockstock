/* MARKET MASTERS — 개인 생활 · 주거 · 쇼핑 · 개인 자산.
   금융투자·기업 장부와 따로 관리한다. 돈은 투자 계좌 현금에서 나가고 들어오며(입출금으로 처리해 투자 수익률을 흐리지 않는다),
   산 물건은 「되팔 수 있는 값」으로만 순자산에 잡힌다 — 사는 순간 순자산이 늘어나는 일은 없다.
   보증금은 비용이 아니라 돌려받을 자산, 월세·관리비·유지비·이자는 비용, 집을 사는 것은 현금이 부동산으로 바뀌는 것이다.
   모든 브랜드와 상품은 이 게임 안의 가상 브랜드다. 비싼 물건을 샀다고 투자 수익률이 오르지 않는다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = Math.round, KO = 'ko-KR';
  const big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : s + rnd(a / 1e4).toLocaleString(KO) + '만'; };
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const ok = (msg, x) => Object.assign({ ok: true, msg }, x || {}), no = msg => ({ ok: false, msg }), yrs = (M, d) => Math.max(0, (M.day - d) / 252);

  /* ═════════ 생활 수준 ═════════ 월 지출(시작 시점 물가). 가장 낮은 단계는 월급으로 이미 충당되고 있다 */
  MM.LX_LEVELS = [
    { k: 'thrift', ko: '검소', m: 182e4, f: [0.46, 0.12, 0.12, 0.3], sat: 0, d: '집밥과 대중교통. 월급 안에서 산다' },
    { k: 'normal', ko: '보통', m: 320e4, f: [0.4, 0.13, 0.17, 0.3], sat: 8, d: '외식과 취미를 가끔 즐긴다' },
    { k: 'comfy', ko: '여유', m: 700e4, f: [0.33, 0.14, 0.23, 0.3], sat: 15, d: '좋은 식당, 여행, 문화생활' },
    { k: 'upper', ko: '상류', m: 2500e4, f: [0.25, 0.15, 0.3, 0.3], sat: 22, d: '전담 기사와 가사 도우미, 회원제 클럽' },
    { k: 'elite', ko: '최상류', m: 10000e4, f: [0.2, 0.15, 0.35, 0.3], sat: 28, d: '개인 셰프와 비서진, 원하는 것을 원하는 때에' }
  ];
  /* ═════════ 주거 ═════════ 값은 시작 시점 기준이고 주택 가격 지수를 따라 움직인다. rent [보증금, 월세] · js 전세보증금 · buy 매매가 · fee 월 관리비 */
  MM.LX_HOMES = [
    { k: 'studio', ko: '원룸', area: 23, loc: '대학가 골목', rent: [1000e4, 60e4], fee: 8e4, sat: 2, d: '침대와 책상이 전부인 첫 집' },
    { k: 'offi', ko: '오피스텔', area: 33, loc: '역세권', rent: [2000e4, 95e4], fee: 15e4, sat: 5, d: '지하철역 3분, 혼자 살기 편한 새 건물' },
    { k: 'apt', ko: '아파트', area: 84, loc: '도심 주거지', rent: [5000e4, 180e4], js: 4.5e8, buy: 9e8, fee: 28e4, sat: 10, d: '방 셋, 학군과 공원을 낀 단지' },
    { k: 'mix', ko: '고급 주상복합', area: 165, loc: '도심 한복판', rent: [2e8, 650e4], js: 14e8, buy: 28e8, fee: 90e4, sat: 15, d: '컨시어지와 스카이라운지가 있는 타워' },
    { k: 'luxapt', ko: '고급 아파트', area: 198, loc: '강변', js: 22e8, buy: 45e8, fee: 110e4, sat: 17, d: '강이 내려다보이는 대단지 최고층' },
    { k: 'town', ko: '타운하우스', area: 264, loc: '교외 숲', buy: 32e8, fee: 80e4, sat: 16, d: '마당과 차고가 딸린 3층 단독' },
    { k: 'villa', ko: '고급 빌라', area: 297, loc: '언덕 위 저택가', buy: 85e8, fee: 250e4, sat: 20, d: '세대 수가 적어 드러나지 않는 집' },
    { k: 'pent', ko: '펜트하우스', area: 330, loc: '초고층 꼭대기', rent: [5e8, 2200e4], buy: 120e8, fee: 350e4, sat: 22, d: '도시 전체가 창밖에 놓인다' },
    { k: 'mansion', ko: '대저택', area: 990, loc: '사유지', buy: 250e8, fee: 900e4, sat: 26, d: '정원, 별채, 수영장, 그리고 관리인' },
    { k: 'abroad', ko: '해외 저택', area: 1200, loc: '지중해 연안', buy: 420e8, fee: 1500e4, sat: 27, d: '절벽 위 테라스에서 바다로 이어지는 계단' },
    { k: 'castle', ko: '유럽 고성', area: 4800, loc: '루아르 계곡', buy: 900e8, fee: 4000e4, sat: 29, stock: 3, d: '16세기 성과 포도밭. 세상에 몇 채 나오지 않는다' },
    { k: 'island', ko: '개인 섬', area: 320000, loc: '남태평양', buy: 2500e8, fee: 9000e4, sat: 30, stock: 1, d: '활주로와 선착장을 갖춘 섬 하나. 단 한 곳' }
  ];
  const HOME = k => MM.LX_HOMES.find(h => h.k === k), LV = i => MM.LX_LEVELS[clamp(i | 0, 0, 4)];

  /* ═════════ 상품 ═════════ 분류|브랜드|이름|값(만원)|등급 1~5|한정 수량(0=상시)|출시(게임 시작 뒤 개월)|컬렉션|표시(a=경매 전용)
     ※ 상품 번호(sku)는 줄 순서로 매겨져 저장 파일에 남는다. 새 상품은 반드시 맨 끝에 덧붙이고, 있던 줄은 지우거나 순서를 바꾸지 않는다.
     kind: use 쓰면 사라지는 소비·경험 · dep 해마다 값이 떨어지는 물건 · col 값이 오르내리는 수집품 */
  MM.LX_CATS = {
    fashion: { ko: '패션', kind: 'dep', r0: 0.35, dr: 0.3, ic: 'user', fn: '옷차림' }, bag: { ko: '가방', kind: 'dep', r0: 0.65, dr: 0.07, ic: 'briefcase-business', fn: '옷차림 · 되팔기 쉬움' }, shoes: { ko: '신발', kind: 'dep', r0: 0.35, dr: 0.3, ic: 'user', fn: '옷차림' },
    watch: { ko: '시계', kind: 'col', g: 0.02, up: 0.003, ic: 'clock', fn: '수집 가치' }, jewel: { ko: '주얼리', kind: 'col', g: 0.02, up: 0.003, ic: 'gem', fn: '수집 가치' },
    car: { ko: '자동차', kind: 'dep', r0: 0.82, dr: 0.14, up: 0.03, ic: 'car', fn: '이동 수단' }, super: { ko: '슈퍼카', kind: 'dep', r0: 0.85, dr: 0.07, up: 0.04, ic: 'car', fn: '이동 수단 · 소장' }, ev: { ko: '전기자동차', kind: 'dep', r0: 0.8, dr: 0.17, up: 0.02, ic: 'zap', fn: '이동 수단' },
    furn: { ko: '가구', kind: 'dep', r0: 0.5, dr: 0.12, ic: 'house', fn: '집 꾸미기' }, interior: { ko: '인테리어', kind: 'use', ic: 'palette', fn: '집 꾸미기(되팔 수 없음)' }, tech: { ko: '컴퓨터·전자기기', kind: 'dep', r0: 0.6, dr: 0.3, ic: 'activity', fn: '작업 · 여가' }, hobby: { ko: '취미용품', kind: 'dep', r0: 0.6, dr: 0.12, ic: 'target', fn: '여가' },
    book: { ko: '희귀 도서', kind: 'col', g: 0.025, ic: 'book-open', fn: '수집 가치' }, art: { ko: '미술품', kind: 'col', g: 0.03, w: 0.18, up: 0.004, ic: 'palette', fn: '수집 가치' }, antique: { ko: '골동품', kind: 'col', g: 0.025, w: 0.14, up: 0.003, ic: 'landmark', fn: '수집 가치' }, collect: { ko: '수집품', kind: 'col', g: 0.02, w: 0.14, ic: 'star', fn: '수집 가치' },
    jet: { ko: '전용기', kind: 'dep', r0: 0.88, dr: 0.06, up: 0.08, ic: 'plane', fn: '이동 수단' }, heli: { ko: '헬리콥터', kind: 'dep', r0: 0.85, dr: 0.07, up: 0.07, ic: 'plane', fn: '이동 수단' }, yacht: { ko: '요트', kind: 'dep', r0: 0.85, dr: 0.08, up: 0.09, ic: 'mountain', fn: '여가 · 이동' }, trip: { ko: '여행·문화 경험', kind: 'use', ic: 'map-pin', fn: '경험(되팔 수 없음)' }
  };
  MM.LX_GRADES = ['', '일반', '프리미엄', '럭셔리', '하이엔드', '마스터피스'];
  MM.LX_SETS = { wardrobe: { ko: '사계절 옷장', d: 'MAISON LUNE 네 벌' }, trio: { ko: '세 개의 시간', d: 'AURELIAN 컴플리케이션 3종' }, gems: { ko: '네 가지 빛', d: 'STELLA NOVA 보석 4종' }, garage: { ko: '꿈의 차고', d: '슈퍼카 세 대' }, study: { ko: '서재의 완성', d: '희귀 도서 다섯 권' }, dawn: { ko: '새벽 연작', d: '윤서하 「새벽」 연작 네 점' }, fleet: { ko: '하늘과 바다', d: '전용기 · 헬리콥터 · 요트' }, world: { ko: '일곱 번의 여행', d: '경험 일곱 가지' }, relic: { ko: '오래된 것들', d: '골동품 네 점' }, cards: { ko: '초판의 기억', d: '수집품 네 점' }, runway: { ko: '런웨이', d: 'VERRE 드레스 세 벌' }, steps: { ko: '네 걸음', d: 'KORU 스니커즈 네 켤레' }, chrono: { ko: '한림의 시간', d: 'HANRIM 시계 3종' }, bloom: { ko: '개화', d: 'LUMIERE DOR 보석 3종' }, ev3: { ko: '조용한 차고', d: 'VOLTIS 전기차 세 대' }, salon: { ko: '살롱', d: 'CASA MIRA 가구 네 점' }, studio: { ko: '작업실', d: '크리에이터 장비 3종' }, maestro: { ko: '마에스트로', d: 'ARIA 현악기 3종' }, masters: { ko: '두 거장', d: '클라라 뮌츠 · 한서준 네 점' }, royal: { ko: '왕실의 방', d: '왕실 골동품 3종' }, legend: { ko: '전설의 순간', d: '스포츠 · 우표 네 점' }, voyage: { ko: '다섯 번의 원정', d: '경험 다섯 가지' } };
  const RAW = `fashion|MAISON LUNE|리넨 셔츠|18|1|0|0|
fashion|MAISON LUNE|캐시미어 코트|420|3|0|0|wardrobe
fashion|MAISON LUNE|실크 슬립 드레스|260|3|0|0|wardrobe
fashion|MAISON LUNE|트위드 재킷|340|3|0|0|wardrobe
fashion|MAISON LUNE|이브닝 가운|880|4|0|6|wardrobe
fashion|ATELIER HAN|데님 셋업|45|1|0|0|
fashion|ATELIER HAN|맞춤 슈트|650|3|0|0|
fashion|ATELIER HAN|비스포크 턱시도|1800|4|0|0|
fashion|NORD AND CO|울 니트|28|1|0|0|
fashion|NORD AND CO|다운 파카|160|2|0|0|
fashion|NORD AND CO|시어링 무스탕|720|3|0|12|
fashion|ATELIER HAN|명장 자수 한복|4200|5|12|18|
bag|VALMORE|캔버스 토트|35|1|0|0|
bag|VALMORE|가죽 숄더백|380|2|0|0|
bag|VALMORE|클래식 플랩백|1250|3|0|0|
bag|VALMORE|악어가죽 톱핸들|9800|4|0|0|
bag|VALMORE|첫 번째 아틀리에 백 (복각)|32000|5|20|9|
bag|SERIN|미니 버킷백|210|2|0|0|
bag|SERIN|여행용 트렁크|1600|3|0|0|
bag|SERIN|장인 서류 가방|740|3|0|0|
bag|SERIN|다이아 잠금쇠 클러치|18500|5|15|24|
shoes|PASSO|러닝화|16|1|0|0|
shoes|PASSO|가죽 로퍼|95|2|0|0|
shoes|PASSO|수제 옥스퍼드|320|3|0|0|
shoes|PASSO|비스포크 부츠|1100|4|0|0|
shoes|KORU|캔버스 스니커즈|12|1|0|0|
shoes|KORU|한정판 하이톱|180|3|500|3|
shoes|KORU|디자이너 협업 스니커즈|640|4|120|15|
shoes|PASSO|새틴 이브닝 힐|260|3|0|0|
watch|HANRIM|데일리 오토매틱|85|1|0|0|
watch|HANRIM|다이버 300|320|2|0|0|
watch|HANRIM|문페이즈|1400|3|0|0|
watch|MERIDIAN WERK|크로노그래프|2600|3|0|0|
watch|MERIDIAN WERK|월드타이머|6800|4|0|0|
watch|MERIDIAN WERK|스켈레톤 투르비용|28000|4|80|6|
watch|AURELIAN|퍼페추얼 캘린더|52000|5|40|0|trio
watch|AURELIAN|미닛 리피터|98000|5|25|12|trio
watch|AURELIAN|그랜드 컴플리케이션|240000|5|8|24|trio
watch|AURELIAN|창립자의 회중시계 (1 of 1)|650000|5|1|30||a
jewel|STELLA NOVA|진주 귀걸이|120|2|0|0|
jewel|STELLA NOVA|다이아 솔리테어 반지|1500|3|0|0|
jewel|STELLA NOVA|사파이어 목걸이|8600|4|0|0|gems
jewel|STELLA NOVA|에메랄드 브로치|14000|4|0|0|gems
jewel|STELLA NOVA|루비 팔찌|22000|4|0|6|gems
jewel|STELLA NOVA|10캐럿 다이아 리비에르|160000|5|10|18|gems
jewel|LUMIERE DOR|금 체인|240|2|0|0|
jewel|LUMIERE DOR|커플 밴드|380|2|0|0|
jewel|LUMIERE DOR|티아라 「오로라」|480000|5|1|36||a
car|DAON MOTORS|시티 해치백|2400|1|0|0|
car|DAON MOTORS|패밀리 세단|4200|1|0|0|
car|DAON MOTORS|7인승 SUV|6800|2|0|0|
car|DAON MOTORS|플래그십 세단|14500|3|0|0|
car|HANRA|스포츠 쿠페|9800|3|0|0|
car|HANRA|오프로더|12500|3|0|0|
car|HANRA|쇼퍼 리무진|38000|4|0|0|
car|HANRA|클래식 로드스터 (복원)|26000|4|60|10|
super|FALCONE|V8 베를리네타|42000|4|0|0|garage
super|FALCONE|V12 그란투리스모|68000|4|0|0|garage
super|FALCONE|트랙 전용 한정판|185000|5|30|12|garage
super|AETHERA|미드십 스파이더|51000|4|0|0|
super|AETHERA|하이퍼카 「제로」|420000|5|12|24|
super|AETHERA|원오프 코치빌드|900000|5|1|40||a
ev|VOLTIS|컴팩트 EV|3900|1|0|0|
ev|VOLTIS|롱레인지 세단|7600|2|0|0|
ev|VOLTIS|퍼포먼스 SUV|13500|3|0|6|
ev|NEONA|도심형 2인승|2200|1|0|0|
ev|NEONA|전기 그랜드투어러|24000|4|0|12|
ev|NEONA|전기 하이퍼카|210000|5|20|30|
furn|OAK AND STONE|원목 식탁|240|2|0|0|
furn|OAK AND STONE|가죽 소파|680|2|0|0|
furn|OAK AND STONE|월넛 서재 세트|2400|3|0|0|
furn|CASA MIRA|디자이너 라운지 체어|950|3|0|0|
furn|CASA MIRA|대리석 다이닝|3800|4|0|0|
furn|CASA MIRA|수제 캐노피 침대|6200|4|0|8|
furn|CASA MIRA|그랜드 피아노|19000|5|0|0|
interior|STUDIO DAM|조명 교체|150|1|0|0|
interior|STUDIO DAM|주방 리모델링|3500|2|0|0|
interior|STUDIO DAM|집 전체 리노베이션|18000|3|0|0|
interior|STUDIO DAM|홈 시네마|9500|3|0|0|
interior|STUDIO DAM|와인 셀러|14000|4|0|6|
interior|STUDIO DAM|실내 수영장|65000|4|0|12|
interior|STUDIO DAM|조경가의 정원|42000|4|0|12|
tech|NOVAEL|노트북|220|1|0|0|
tech|NOVAEL|워크스테이션|1200|2|0|0|
tech|NOVAEL|8K 월 디스플레이|4800|3|0|6|
tech|QBIT LABS|스마트폰|160|1|0|0|
tech|QBIT LABS|홈 서버 랙|3600|3|0|0|
tech|QBIT LABS|개인 연산 클러스터|48000|4|0|18|
tech|NOVAEL|하이엔드 오디오|12000|4|0|0|
hobby|LUMEN|미러리스 카메라|380|2|0|0|
hobby|LUMEN|중형 포맷 카메라|6500|4|0|0|
hobby|ARIA|어쿠스틱 기타|140|1|0|0|
hobby|ARIA|명장 바이올린|38000|5|0|0|
hobby|GREENLINE|골프 풀세트|480|2|0|0|
hobby|GREENLINE|골프 회원권|45000|4|0|0|
hobby|VELO|로드 바이크|900|2|0|0|
hobby|VELO|카본 타임트라이얼|2800|3|0|9|
hobby|ARIA|천체 망원경과 돔|16000|4|0|15|
book|고서점 다솔|초판본 시집|450|3|0|0|study
book|고서점 다솔|작가 서명 초판 소설|1800|3|0|0|study
book|고서점 다솔|16세기 항해 지도첩|26000|4|0|0|study
book|고서점 다솔|채색 필사본|95000|5|6|12|study
book|고서점 다솔|과학자의 육필 노트|340000|5|2|24|study
book|고서점 다솔|금속활자 인쇄본 낱장|780000|5|1|36||a
art|갤러리 온|신진 작가 드로잉|300|2|0|0|
art|갤러리 온|중견 작가 유화|4200|3|0|0|
art|갤러리 온|윤서하 「새벽 I」|18000|4|0|0|dawn
art|갤러리 온|윤서하 「새벽 II」|21000|4|0|6|dawn
art|갤러리 온|윤서하 「새벽 III」|26000|4|0|12|dawn
art|갤러리 온|윤서하 「새벽 IV」|34000|4|0|18|dawn
art|갤러리 온|마르코 벨리 조각 「숨」|120000|5|0|0|
art|갤러리 온|거장의 추상 대작|560000|5|3|18|
art|갤러리 온|한서준 「무제 (청)」|1400000|5|1|30||a
art|갤러리 온|르네상스 공방 제단화|3200000|5|1|48||a
antique|동방고미술|조선 목가구 반닫이|2600|3|0|0|relic
antique|동방고미술|청화백자 항아리|48000|4|0|0|relic
antique|동방고미술|고려 청자 매병|260000|5|4|10|relic
antique|동방고미술|18세기 자동인형 시계|88000|5|6|20|relic
antique|동방고미술|청동 의기|420000|5|1|28||a
collect|민트 컬렉터스|초판 트레이딩 카드|90|2|0|0|cards
collect|민트 컬렉터스|서명 야구공|650|3|0|0|cards
collect|민트 컬렉터스|초대 우승 메달|9500|4|0|8|cards
collect|민트 컬렉터스|희귀 우표 블록|38000|5|5|16|cards
collect|민트 컬렉터스|빈티지 와인 버티컬|7200|4|0|0|
collect|민트 컬렉터스|운석 조각|2400|3|0|0|
collect|민트 컬렉터스|달 탐사 비행 기록판|260000|5|1|32||a
jet|SKYLARK|경량 제트 L4|450000|4|0|0|
jet|SKYLARK|중형 제트 M7|1100000|4|0|0|fleet
jet|SKYLARK|장거리 제트 G12|3200000|5|0|12|
jet|SKYLARK|와이드바디 전용기|9500000|5|4|30|
heli|ROTORIS|단발 헬리콥터 R2|180000|3|0|0|
heli|ROTORIS|쌍발 VIP 헬리콥터 R6|620000|4|0|0|fleet
heli|ROTORIS|틸트로터 T9|1900000|5|6|24|
yacht|MARELUNA|데이 크루저 12m|42000|3|0|0|
yacht|MARELUNA|세일링 요트 24m|260000|4|0|0|
yacht|MARELUNA|모터 요트 40m|1400000|4|0|0|fleet
yacht|MARELUNA|슈퍼요트 70m|6800000|5|0|12|
yacht|MARELUNA|메가요트 「루나」 110m|21000000|5|2|36|
trip|원더루트|제주 일주일|180|1|0|0|
trip|원더루트|유럽 미술관 순례|1400|2|0|0|world
trip|원더루트|오로라 원정|2600|3|0|0|world
trip|원더루트|사파리와 열기구|4800|3|0|0|world
trip|원더루트|남극 크루즈|9500|4|0|0|world
trip|원더루트|오페라 시즌 전관 박스석|6200|4|0|0|world
trip|원더루트|세계 일주 프라이빗 투어|38000|4|0|6|world
trip|원더루트|심해 잠수정 탐사|72000|5|0|12|world
trip|원더루트|준궤도 우주 비행|280000|5|0|36|
trip|원더루트|미쉐린급 셰프 초청 만찬|900|2|0|0|
trip|원더루트|단독 대관 콘서트|45000|4|0|9|
fashion|VERRE|실크 블라우스|58|2|0|0|
fashion|VERRE|플리츠 드레스|190|2|0|0|runway
fashion|VERRE|오트쿠튀르 이브닝 드레스|2600|4|0|8|runway
fashion|VERRE|런웨이 피날레 가운|7800|5|8|20|runway
fashion|NORD AND CO|트렌치 코트|240|2|0|0|
fashion|NORD AND CO|캐시미어 니트|88|2|0|0|
fashion|ATELIER HAN|더블 블레이저|480|3|0|0|
fashion|ATELIER HAN|벨벳 턱시도 재킷|1200|4|0|10|
fashion|MAISON LUNE|레이스 드레스|540|3|0|4|
fashion|MAISON LUNE|밍크 트리밍 코트|3200|4|0|14|
fashion|KORU|후드 셋업|32|1|0|0|
fashion|KORU|아티스트 협업 재킷|380|3|300|9|
bag|ORSO|나일론 쇼퍼|22|1|0|0|
bag|ORSO|가죽 호보백|160|2|0|0|
bag|ORSO|위빙 토트|690|3|0|0|
bag|SERIN|이브닝 클러치|420|3|0|0|
bag|SERIN|캐리어 세트|2400|3|0|6|
bag|VALMORE|미니 플랩백|880|3|0|0|
bag|VALMORE|타조가죽 버킷백|5600|4|0|10|
bag|VALMORE|장인 100주년 트렁크|14000|5|30|16|
bag|ORSO|브리프 케이스|540|3|0|0|
shoes|KORU|슬립온 스니커즈|9|1|0|0|steps
shoes|KORU|레트로 러너|24|1|0|0|steps
shoes|KORU|시그니처 하이톱|58|2|0|0|steps
shoes|KORU|우주인 하이톱 한정판|2400|5|50|12|steps
shoes|PASSO|스웨이드 더비|140|2|0|0|
shoes|PASSO|첼시 부츠|210|2|0|0|
shoes|PASSO|크리스털 펌프스|890|4|0|8|
shoes|PASSO|몽크 스트랩|380|3|0|0|
watch|HANRIM|필드 워치|48|1|0|0|
watch|HANRIM|크로노 마스터|680|2|0|0|chrono
watch|HANRIM|월드타이머 GMT|1900|3|0|0|chrono
watch|HANRIM|문페이즈 그랜드|4200|4|0|6|chrono
watch|MERIDIAN WERK|다이버 프로 600|1300|3|0|0|
watch|MERIDIAN WERK|스켈레톤 오픈하트|9800|4|0|0|
watch|MERIDIAN WERK|퍼페추얼 플래티넘|36000|5|60|14|
watch|AURELIAN|크로노그래프 라트라팡테|74000|5|30|8|
watch|AURELIAN|투르비용 사파이어|180000|5|12|20|
watch|AURELIAN|왕실 회중시계 (복원)|420000|5|1|26||a
jewel|LUMIERE DOR|진주 목걸이|360|2|0|0|
jewel|LUMIERE DOR|다이아 귀걸이|980|3|0|0|bloom
jewel|LUMIERE DOR|에메랄드 반지|4600|4|0|0|bloom
jewel|LUMIERE DOR|루비 브로치 「개화」|12000|4|0|6|bloom
jewel|STELLA NOVA|사파이어 귀걸이|2800|3|0|0|
jewel|STELLA NOVA|다이아 뱅글 팔찌|6400|4|0|0|
jewel|STELLA NOVA|에메랄드 리비에르 목걸이|58000|5|14|12|
jewel|STELLA NOVA|20캐럿 다이아 반지|320000|5|3|22|
jewel|STELLA NOVA|왕관 티아라 「여명」|900000|5|1|44||a
car|DAON MOTORS|컴팩트 SUV|3400|1|0|0|
car|DAON MOTORS|스포츠 세단|7800|2|0|0|
car|DAON MOTORS|럭셔리 SUV|16500|3|0|4|
car|HANRA|그랜드투어러 쿠페|21000|4|0|0|
car|HANRA|방탄 리무진|62000|5|0|10|
car|HANRA|헤리티지 로드스터|34000|4|80|14|
car|BRIGA|픽업 SUV|5600|2|0|0|
car|BRIGA|캠핑 SUV 에디션|8200|2|0|6|
super|FALCONE|V8 스파이더|47000|4|0|0|
super|FALCONE|창립 80주년 하이퍼카|520000|5|8|28|
super|AETHERA|트랙 데이 쿠페|78000|4|0|6|
super|AETHERA|하이퍼카 「제로 R」|640000|5|6|34|
super|VANTIS|그란투리스모 스포츠|36000|4|0|0|
ev|VOLTIS|시티 해치백 EV|2900|1|0|0|ev3
ev|VOLTIS|7인승 SUV EV|9400|2|0|0|ev3
ev|VOLTIS|플래그십 세단 EV|17000|3|0|8|ev3
ev|NEONA|전기 쿠페|11000|3|0|0|
ev|NEONA|전기 리무진|46000|4|0|16|
furn|OAK AND STONE|원목 침대|420|2|0|0|
furn|OAK AND STONE|북유럽 체어|130|1|0|0|
furn|OAK AND STONE|6인 식탁 세트|560|2|0|0|
furn|CASA MIRA|모듈 소파|1800|3|0|0|salon
furn|CASA MIRA|거장의 라운지 체어|4200|4|0|0|salon
furn|CASA MIRA|대리석 콘솔 테이블|2900|4|0|0|salon
furn|CASA MIRA|콘서트 그랜드 피아노|42000|5|0|10|salon
furn|OAK AND STONE|장인의 서재 책장|8800|4|0|6|
interior|STUDIO DAM|스마트 조명 시스템|1200|2|0|0|
interior|STUDIO DAM|셰프 주방|12000|3|0|0|
interior|STUDIO DAM|돌비 홈 시네마|28000|4|0|8|
interior|STUDIO DAM|인피니티 수영장|120000|5|0|16|
interior|STUDIO DAM|일본식 정원|30000|4|0|4|
interior|STUDIO DAM|지하 와인 저장고|36000|4|0|12|
tech|QBIT LABS|폴더블 스마트폰|240|2|0|0|
tech|QBIT LABS|AI 워크스테이션|3800|3|0|0|studio
tech|NOVAEL|크리에이터 노트북|480|2|0|0|studio
tech|NOVAEL|레퍼런스 디스플레이|9600|4|0|0|studio
tech|NOVAEL|레퍼런스 스피커|32000|5|0|10|
tech|QBIT LABS|엣지 서버|1600|2|0|0|
tech|QBIT LABS|양자 연산 클러스터|260000|5|0|40|
tech|NOVAEL|마이크로 LED 디스플레이|22000|4|0|14|
hobby|LUMEN|필름 카메라 (복각)|1200|3|200|6|
hobby|LUMEN|시네마 카메라|14000|4|0|0|
hobby|ARIA|일렉트릭 기타|260|2|0|0|maestro
hobby|ARIA|명장 수제 기타|4800|4|0|0|maestro
hobby|ARIA|18세기 크레모나 바이올린|680000|5|2|18|maestro
hobby|ARIA|명장 첼로|52000|5|0|8|
hobby|GREENLINE|골프 투어 풀세트|1400|3|0|0|
hobby|VELO|그래블 바이크|420|2|0|0|
hobby|ARIA|반사 망원경|900|2|0|0|
book|고서점 다솔|작가 서명본 시집|120|2|0|0|
book|고서점 다솔|초판 동화 전집|3600|3|0|0|
book|고서점 다솔|대항해 시대 세계 지도|62000|5|8|6|
book|고서점 다솔|수도원 채색 필사본|180000|5|3|16|
book|고서점 다솔|천문학자의 관측 노트|48000|4|0|4|
book|고서점 다솔|첫 인쇄본 사전|9800|4|0|0|
book|고서점 다솔|왕실 의궤 낱장|520000|5|1|38||a
art|갤러리 온|신진 작가 판화|120|1|0|0|
art|갤러리 온|청년 작가 유화|900|2|0|0|
art|갤러리 온|이도현 「정원」|8400|3|0|0|
art|갤러리 온|이도현 「정원 II」|12000|4|0|8|
art|갤러리 온|마르코 벨리 조각 「걸음」|64000|5|0|6|
art|갤러리 온|클라라 뮌츠 「빛의 방」|46000|4|0|0|masters
art|갤러리 온|클라라 뮌츠 「물의 방」|52000|4|0|10|masters
art|갤러리 온|한서준 「무제 (적)」|380000|5|2|14|masters
art|갤러리 온|한서준 「무제 (황)」|420000|5|2|22|masters
art|갤러리 온|거장의 청색 시대 초상|2400000|5|1|34||a
art|갤러리 온|인상파 연못 습작|5800000|5|1|52||a
art|갤러리 온|윤서하 대형 조각 「새벽의 문」|150000|5|4|26|
antique|동방고미술|분청사기 항아리|6800|3|0|0|
antique|동방고미술|나전칠기 반닫이|14000|4|0|0|royal
antique|동방고미술|왕실 청화백자 항아리|180000|5|5|8|royal
antique|동방고미술|왕실 자동인형 시계|240000|5|3|18|royal
antique|동방고미술|고려 청자 주전자 매병|120000|5|6|4|
antique|동방고미술|청동 거울 의기|32000|4|0|0|
antique|동방고미술|달항아리|88000|5|10|12|
antique|동방고미술|황금 장식 청동 의기|980000|5|1|46||a
collect|민트 컬렉터스|루키 트레이딩 카드|340|2|0|0|legend
collect|민트 컬렉터스|결승전 서명 야구공|4200|3|0|0|legend
collect|민트 컬렉터스|올림픽 금메달|68000|5|4|10|legend
collect|민트 컬렉터스|세계 최초 우표|420000|5|1|30|legend|a
collect|민트 컬렉터스|싱글몰트 위스키 50년|26000|4|0|0|
collect|민트 컬렉터스|철운석 대형 표본|18000|4|0|6|
collect|민트 컬렉터스|초판 홀로그램 카드|9800|4|40|8|
collect|민트 컬렉터스|초대 대회 우승 트로피 메달|34000|4|0|14|
collect|민트 컬렉터스|화성 탐사 기록판|180000|5|2|36|
collect|민트 컬렉터스|빈티지 와인 100년 컬렉션|52000|5|12|18|
jet|SKYLARK|초경량 제트 L2|280000|3|0|0|
jet|SKYLARK|장거리 제트 G14 플래그십|4800000|5|6|24|
heli|ROTORIS|쌍발 헬리콥터 R4|380000|4|0|0|
heli|ROTORIS|VIP 헬리콥터 R8 로열|980000|5|10|18|
yacht|MARELUNA|스포츠 크루저 18m|98000|3|0|0|
yacht|MARELUNA|세일링 슈퍼요트 50m|2400000|5|0|14|
yacht|MARELUNA|익스플로러 슈퍼요트 85m|9800000|5|3|28|
trip|원더루트|온천 료칸 주말|120|1|0|0|
trip|원더루트|미쉐린 다이닝 투어|2200|3|0|0|voyage
trip|원더루트|사파리 프라이빗 캠프|7800|4|0|0|voyage
trip|원더루트|오로라 유리 돔 호텔|3400|3|0|0|voyage
trip|원더루트|남극점 원정|26000|5|0|10|voyage
trip|원더루트|오페라 개막 갈라|9800|4|0|6|voyage
trip|원더루트|전세 콘서트 홀 공연|88000|5|0|16|
trip|원더루트|세계 일주 전용기 투어|160000|5|0|20|
trip|원더루트|우주 정거장 체류|1200000|5|0|48|
trip|원더루트|심해 잠수정 난파선 탐사|98000|5|0|18|`;
  const CAT = RAW.split('\n').map((l, i) => { const [cat, brand, name, pr, gr, st, la, set, fl] = l.split('|'), C = MM.LX_CATS[cat]; return { sku: 'x' + (i + 1), cat, brand, name, price: +pr * 1e4, grade: +gr, stock: +st, launch: +la, set: set || '', auc: fl === 'a', kind: (+st > 0 && C.kind === 'dep' && +gr >= 4) ? 'col' : C.kind }; });
  const SKU = {}; CAT.forEach(x => (SKU[x.sku] = x)); MM.LX_ITEMS = CAT; MM.lxItem = k => SKU[k];
  MM.lxDesc = x => { const C = MM.LX_CATS[x.cat]; return `${x.brand}의 ${C.ko}. ${x.kind === 'use' ? '쓰고 나면 남는 것은 기억뿐입니다 — 되팔 수 없습니다' : x.kind === 'col' ? `수집품입니다 — 사자마자 ${x.auc ? '경매 수수료' : '거래 비용'}만큼 값이 빠지고, 그 뒤로는 해마다 오르내립니다` : `쓰는 물건입니다 — 사는 순간 되팔 값이 정가의 ${rnd((C.r0 || 0.8) * 100)}%가 되고 해마다 ${rnd((C.dr || 0.1) * 100)}%씩 떨어집니다`}.${x.stock ? ` 세상에 ${x.stock.toLocaleString(KO)}${x.stock === 1 ? '점뿐' : '점 한정'}입니다.` : ''}`; };

  /* ═════════ 상태 ═════════ */
  const lx = P => P.lx, mon = G => Math.floor((G.M.day - G.P.startDay) / 21), hf = G => G.M.macro.hpi / G.P.lx.h0;
  MM.lxStart = function (G) { const { M, P } = G; if (P.lx) return no('이미 시작했습니다.'); P.lx = { on: 1, d0: M.day, h0: M.macro.hpi, cpi: 1, lvl: 0, home: { k: 'studio', mode: 'start', dep: 0, d: M.day }, props: [], items: [], debt: 0, wish: [], cart: [], hist: [], recv: [], led: [], sold: {}, sets: {}, seq: 0, auc: null, find: null, sat: 0, miss: 0 }; P.lx.sat = sat(G);
    return ok('개인 생활을 시작합니다 — 지금은 원룸에서 검소하게 삽니다(월급으로 충당). 과거 생활비는 물리지 않습니다'); };
  /* 값 매기기 */
  const propVal = (G, p) => p.price * (G.M.macro.hpi / p.hpi0) + (MM.facResid ? MM.facResid(G, p.id) : 0);   // 저택 시설 잔존가치 (js/mansion.js, 시설 없으면 0)
  function itemVal(G, it) { const x = SKU[it.sku], C = MM.LX_CATS[x.cat], y = yrs(G.M, it.d); if (x.kind === 'use') return 0;
    if (x.kind === 'col') return it.price * (x.auc ? 0.88 : 0.9) * Math.pow(1 + (C.g || 0.02) + 0.005 * (x.grade - 3) + (x.stock ? 0.005 : 0), y) * (y < 0.5 ? 1 : 1 + (C.w || 0.1) * Math.sin((h32(G.M.seed, it.id, x.sku) % 7) + Math.floor(y * 2) * 1.3));   // 물가를 조금 웃도는 정도로 오르고, 반년마다 시세가 ±10~18% 흔들린다. 금융투자보다 나은 수익원이 되지 않게 잡았다
    return it.price * Math.max(0.08, (C.r0 || 0.8) * Math.pow(1 - (C.dr || 0.1), y)); }
  MM.lxItemVal = itemVal; MM.lxPropVal = propVal;
  function totals(G) { const L = G.P.lx; let props = 0, items = 0, cost = 0; for (const p of L.props) { props += propVal(G, p); cost += p.price; } for (const it of L.items) { items += itemVal(G, it); cost += it.paid || it.price; } const dep = (L.home ? L.home.dep || 0 : 0), recv = L.recv.reduce((s, r) => s + r.amt, 0); return { props, items, dep, recv, cost: cost + dep, assets: props + items + dep + recv, debt: L.debt }; }
  MM.lxTotals = totals;
  /* 순자산: 되팔 수 있는 값과 돌려받을 보증금만 더하고 개인 대출을 뺀다 */
  const w0 = MM.wealth; MM.wealth = function (P, M) { const w = w0(P, M); if (P.lx) { const t = totals({ P, M }); w.lx = t.assets; w.lxDebt = t.debt; w.life += t.assets - t.debt; w.total += t.assets - t.debt; } return w; };

  /* ═════════ 가계부 ═════════ 지금 조건으로 한 달에 드는 돈 */
  function budget(G) { const { M, P } = G, L = P.lx, lv = LV(L.lvl), c = L.cpi, h = hf(G), H = L.home ? HOME(L.home.k) : null, r = { wage: 0, food: rnd(lv.m * lv.f[0] * c), move: rnd(lv.m * lv.f[1] * c), fun: rnd(lv.m * lv.f[2] * c), etc: rnd(lv.m * lv.f[3] * c), rent: 0, fee: 0, keep: 0, int: 0 };
    { const l0 = LV(0), h0 = MM.LX_HOMES[0]; r.wage = l0.f.reduce((s, f) => s + rnd(l0.m * f * c), 0) + rnd(h0.rent[1] * c) + rnd(h0.fee * c); }   // 월급 = 검소한 생활 + 원룸 월세. 기본 생활은 월급으로 정확히 충당된다
    if (H) { const m = L.home.mode; if (m === 'rent' || m === 'start') r.rent = rnd(H.rent[1] * (m === 'start' ? c : L.home.rk || h)); r.fee += rnd(H.fee * c); }
    for (const p of L.props) { const hp = HOME(p.k), live = L.home && L.home.pid === p.id; if (!live) r.fee += rnd(hp.fee * c * 0.5); r.keep += rnd((p.price * (G.M.macro.hpi / p.hpi0) * 0.004) / 12); }   /* 보유 비용은 집 시세 기준 (시설 잔존가치는 넣지 않는다) */
    for (const it of L.items) { const C = MM.LX_CATS[SKU[it.sku].cat]; if (C.up) r.keep += rnd((it.price * C.up) / 12); }
    if (MM.facKeep) { const f = MM.facKeep(G); r.fac = f.up; r.facSave = f.save; r.keep += f.up - f.save; }   // 저택 시설 유지비 − 전시품 관리비 절감 (js/mansion.js)
    r.biz = rnd((P.incomeLog || []).reduce((s, e) => s + (e.sym === 'CASH' && M.day - e.d < 252 && /배당$/.test(e.kind || '') ? e.net : 0), 0) / 12); r.exit = rnd(((P.ex && P.ex.log) || []).reduce((s, e) => s + (M.day - e.d < 252 && e.amt > 0 ? e.amt : 0), 0) + ((P.biz && P.biz.closed) || []).reduce((s, e) => s + (e.owner === 'me' && M.day - e.d < 252 && /^(매각|청산)$/.test(e.how) ? e.got || 0 : 0), 0)); r.rentInc = MM.reNet ? MM.reNet(G) : 0; r.sbInc = MM.sbNet ? MM.sbNet(G) : 0;
    r.int = rnd((L.debt * (M.macro.r + 2)) / 100 / 12); r.life = r.food + r.move + r.fun + r.etc; r.house = r.rent + r.fee; r.out = r.life + r.house + r.keep + r.int; r.net = r.out - r.wage; return r; }
  MM.lxBudget = budget;
  /* 만족도: 생활 수준 + 사는 집 + 가진 것(많을수록 덜 는다) + 완성한 컬렉션. 투자 수익과는 아무 상관이 없다 */
  function sat(G) { const L = G.P.lx, t = totals(G), H = L.home ? HOME(L.home.k) : null, n = Object.keys(L.sets).length, use = L.hist.filter(h => h.k === 'buy' && SKU[h.sku] && SKU[h.sku].kind === 'use' && G.M.day - h.d < 504).length; return clamp(rnd(20 + LV(L.lvl).sat + (H ? H.sat : 0) + Math.min(14, 3.5 * Math.log10(1 + (t.items + t.props) / 1e8)) + Math.min(6, n * 2) + Math.min(4, use) + (MM.facSat ? MM.facSat(G) : 0) - (G.P.arrears > 0 ? 10 : 0)), 0, 100); }   // facSat: 사는 집의 저택 시설 (js/mansion.js)
  MM.lxSatKo = s => (s >= 85 ? '부족한 것이 없는 삶' : s >= 70 ? '풍요로운 삶' : s >= 55 ? '넉넉한 삶' : s >= 40 ? '안정된 삶' : s >= 28 ? '소박한 삶' : '빠듯한 삶');
  const pay = (G, amt) => MM.flow(G.P, G.M, -amt), hist = (G, k, sku, amt, x) => { const L = G.P.lx; L.hist.push({ d: G.M.day, k, sku, amt: rnd(amt), x: x || '' }); if (L.hist.length > 240) L.hist.shift(); };
  MM.lxLevel = function (G, i) { const L = G.P.lx; if (!L) return no('개인 생활을 먼저 시작하세요.'); i = clamp(i | 0, 0, 4); if (i > L.lvl) { const o = L.lvl; L.lvl = i; const x = budget(G).net; L.lvl = o; if (x > 0 && MM.availCash(G.P, G.M) < x * 3) return no(`석 달 치 추가 생활비 ${big(x * 3)}원은 있어야 올릴 수 있습니다 (주문 가능 현금 ${big(MM.availCash(G.P, G.M))}원).`); } L.lvl = i; L.sat = sat(G); const b = budget(G); return ok(`생활 수준: ${LV(i).ko} — 월 지출 ${big(b.out)}원${b.net > 0 ? `, 월급을 넘는 ${big(b.net)}원이 투자 계좌에서 나갑니다` : ''}`); };

  /* ═════════ 주거 ═════════ */
  MM.lxHomeView = function (G) { const L = G.P.lx, h = hf(G), c = L.cpi; return MM.LX_HOMES.map(H => ({ H, rent: H.rent ? [rnd(H.rent[0] * h / 1e5) * 1e5, rnd(H.rent[1] * h / 1e4) * 1e4] : null, js: H.js ? rnd(H.js * h / 1e6) * 1e6 : null, buy: H.buy ? rnd(H.buy * h / 1e6) * 1e6 : null, fee: rnd(H.fee * c), left: H.stock ? H.stock - (L.sold['h:' + H.k] || 0) : null, own: L.props.filter(p => p.k === H.k).length, live: L.home && L.home.k === H.k ? L.home.mode : null })); };
  /* 살던 집을 비운다: 보증금은 돌려받는다. 전세는 가끔 집주인이 늦게 돌려준다(석 달) */
  function leave(G) { const { M, P } = G, L = P.lx, h = L.home; if (!h) return ''; let msg = ''; if (h.dep > 0) { const late = h.mode === 'js' && MM.rng(h32(M.seed, 'jsback', h.d, M.day)).chance(0.08); if (late) { L.recv.push({ amt: h.dep, due: M.day + 63, x: `${HOME(h.k).ko} 전세보증금` }); msg = ` 집주인이 보증금 ${big(h.dep)}원을 석 달 뒤에 돌려주겠다고 합니다.`; } else { pay(G, -h.dep); msg = ` 보증금 ${big(h.dep)}원을 돌려받았습니다.`; } } L.home = null; return msg; }
  MM.lxMove = function (G, k, mode) { const { M, P } = G, L = P.lx, V = L && MM.lxHomeView(G).find(v => v.H.k === k); if (!V) return no('집을 찾을 수 없습니다.'); const dep = mode === 'rent' ? V.rent && V.rent[0] : mode === 'js' ? V.js : null; if (dep == null) return no('그 방식으로는 구할 수 없는 집입니다.');
    const back = L.home && L.home.dep ? L.home.dep : 0; if (MM.availCash(P, M) + back < dep) return no(`보증금 ${big(dep)}원이 필요합니다 (주문 가능 현금 ${big(MM.availCash(P, M))}원${back ? ' + 돌려받을 보증금 ' + big(back) + '원' : ''}).`);
    if (mode === 'rent' && MM.availCash(P, M) + back - dep < (V.rent[1] + V.fee) * 3) return no(`보증금을 내고도 석 달 치 월세·관리비 ${big((V.rent[1] + V.fee) * 3)}원은 남아야 계약할 수 있습니다.`);
    const m = leave(G); pay(G, dep); L.home = { k, mode, dep, d: M.day, rk: hf(G) }; L.sat = sat(G); hist(G, 'home', 'h:' + k, dep, mode === 'rent' ? '월세 계약' : '전세 계약'); return ok(`${V.H.ko} ${mode === 'rent' ? `월세 계약 — 보증금 ${big(dep)}원, 월 ${big(V.rent[1])}원` : `전세 계약 — 보증금 ${big(dep)}원`}.${m}`); };
  MM.lxBuyHome = function (G, k, live) { const { M, P } = G, L = P.lx, V = L && MM.lxHomeView(G).find(v => v.H.k === k); if (!V || !V.buy) return no('살 수 없는 집입니다.'); if (V.left != null && V.left <= 0) return no('남은 매물이 없습니다.'); const fee = rnd(V.buy * 0.035), need = V.buy + fee; if (MM.availCash(P, M) < need) return no(`${big(need)}원이 필요합니다 (매매가 ${big(V.buy)}원 + 취득 비용 3.5%). 주문 가능 현금 ${big(MM.availCash(P, M))}원 — 먼저 주택담보대출을 받을 수 있습니다.`);
    pay(G, need); const p = { id: ++L.seq, k, price: V.buy, hpi0: M.macro.hpi, d: M.day }; L.props.push(p); if (V.H.stock) L.sold['h:' + k] = (L.sold['h:' + k] || 0) + 1; hist(G, 'home', 'h:' + k, need, '매매'); let m = ''; if (live) { m = leave(G); L.home = { k, mode: 'own', pid: p.id, dep: 0, d: M.day }; } L.sat = sat(G);
    return ok(`${V.H.ko} 매입 — ${big(V.buy)}원 + 취득 비용 ${big(fee)}원.${live ? ' 이사했습니다.' : ''}${m}`, { pid: p.id }); };
  MM.lxLive = function (G, pid) { const L = G.P.lx, p = L && L.props.find(x => x.id === +pid); if (!p) return no('집을 찾을 수 없습니다.'); const m = leave(G); L.home = { k: p.k, mode: 'own', pid: p.id, dep: 0, d: G.M.day }; L.sat = sat(G); return ok(`${HOME(p.k).ko}로 이사했습니다.${m}`); };
  MM.lxLoanLimit = G => rnd(G.P.lx.props.reduce((s, p) => s + propVal(G, p), 0) * 0.6);
  MM.lxSellHome = function (G, pid) { const { M, P } = G, L = P.lx, p = L && L.props.find(x => x.id === +pid); if (!p) return no('집을 찾을 수 없습니다.'); const v = rnd(propVal(G, p) * 0.98), lim = rnd((L.props.reduce((s, x) => s + (x === p ? 0 : propVal(G, x)), 0)) * 0.6), repay = Math.max(0, L.debt - lim);
    pay(G, -(v - repay)); L.debt -= repay; L.props = L.props.filter(x => x !== p); if (HOME(p.k).stock) L.sold['h:' + p.k] = Math.max(0, (L.sold['h:' + p.k] || 0) - 1); let m = ''; if (L.home && L.home.pid === p.id) { L.home = { k: 'studio', mode: 'start', dep: 0, d: M.day }; m = ' 살 집이 없어 원룸으로 옮겼습니다.'; } L.sat = sat(G); hist(G, 'sell', 'h:' + p.k, v, '매각');
    return ok(`${HOME(p.k).ko} 매각 — ${big(v)}원 (산 값 ${big(p.price)}원, 거래 비용 2%)${repay ? `, 담보대출 ${big(repay)}원 상환` : ''}.${m}`); };
  /* 주택담보대출: 가진 집 값의 60%까지. 이자는 달마다 생활비와 함께 나간다 */
  MM.lxLoan = function (G, amt) { const { M, P } = G, L = P.lx; amt = rnd(+amt); if (!L || !amt) return no('금액을 입력하세요.'); if (amt > 0) { const lim = MM.lxLoanLimit(G); if (L.debt + amt > lim) return no(`한도는 가진 집 값의 60%인 ${big(lim)}원입니다 (지금 ${big(L.debt)}원).`); L.debt += amt; pay(G, -amt); return ok(`주택담보대출 ${big(amt)}원 — 연 ${(M.macro.r + 2).toFixed(1)}%`); }
    const x = Math.min(-amt, L.debt); if (!(x > 0)) return no('갚을 대출이 없습니다.'); if (MM.availCash(P, M) < x) return no('주문 가능 현금이 부족합니다.'); pay(G, x); L.debt -= x; return ok(`대출 ${big(x)}원 상환`); };

  /* ═════════ 쇼핑 ═════════ */
  const avail = (G, x) => mon(G) >= x.launch, others = (G, x) => (x.auc ? 0 : Math.min(x.stock, Math.floor(x.stock * Math.max(0, mon(G) - x.launch) / (8 + h32(G.M.seed, 'sell', x.sku) % 17)))), left = (G, x) => (x.stock ? Math.max(0, x.stock - (G.P.lx.sold[x.sku] || 0) - others(G, x)) : null), priceOf = (G, x) => { const f = G.P.lx.find; return rnd(x.price * G.P.lx.cpi * (f && f.sku === x.sku && G.M.day <= f.until ? 1 - f.off : 1) / 1e4) * 1e4; };
  MM.lxShop = function (G) { const L = G.P.lx, m = mon(G); return CAT.filter(x => avail(G, x) && !x.auc).map(x => ({ x, price: priceOf(G, x), left: left(G, x), isNew: x.launch > 0 && m - x.launch < 6, own: L.items.filter(i => i.sku === x.sku).length, wish: L.wish.includes(x.sku), cart: L.cart.includes(x.sku), find: !!(L.find && L.find.sku === x.sku && G.M.day <= L.find.until) })); };
  /* 살 수 있는지: 지금 현금으로, 아니면 지금 모으는 속도로 몇 달 */
  MM.lxAfford = function (G, price) { const { M, P } = G, a = MM.availCash(P, M); if (a >= price) return { ok: true, t: '지금 살 수 있음' }; const s = (P.monthly || 0) + MM.fwdIncome(P, M) / 12 - Math.max(0, budget(G).net); if (!(s > 0)) return { ok: false, t: '지금 수입으로는 모을 수 없음' }; const n = Math.ceil((price - a) / s); return { ok: false, mon: n, t: n <= 240 ? `지금 속도로 ${n >= 24 ? '약 ' + (n / 12).toFixed(1) + '년' : n + '개월'}` : '지금 속도로는 20년 넘게' }; };
  function setCheck(G, out) { const L = G.P.lx; for (const k in MM.LX_SETS) { if (L.sets[k]) continue; const need = CAT.filter(x => x.set === k), has = need.every(x => x.kind === 'use' ? L.hist.some(h => h.k === 'buy' && h.sku === x.sku) : L.items.some(i => i.sku === x.sku)); if (need.length && has) { L.sets[k] = G.M.day; const m = `컬렉션 완성 — 「${MM.LX_SETS[k].ko}」 (${MM.LX_SETS[k].d})`; G.P.alerts = G.P.alerts.concat([{ d: G.M.day, t: 'gold', m }]).slice(-40); if (out) out.push(m); } } }
  function buy(G, x, price, how) { const { M, P } = G, L = P.lx; pay(G, price); if (x.stock) L.sold[x.sku] = (L.sold[x.sku] || 0) + 1; if (x.kind !== 'use') L.items.push(how ? { id: ++L.seq, sku: x.sku, d: M.day, price, how } : { id: ++L.seq, sku: x.sku, d: M.day, price });   /* how: 얻은 방법(경매 낙찰 등, 8.6.11) — 없으면 매장 구매 */ hist(G, 'buy', x.sku, price, how || ''); L.wish = L.wish.filter(s => s !== x.sku); L.cart = L.cart.filter(s => s !== x.sku); if (L.find && L.find.sku === x.sku) L.find = null; }
  MM.lxBuy = function (G, sku) { const { M, P } = G, L = P.lx, x = SKU[sku]; if (!L) return no('개인 생활을 먼저 시작하세요.'); if (!x || x.auc || !avail(G, x)) return no('살 수 없는 상품입니다.'); if (x.stock && left(G, x) <= 0) return no('한정 수량이 모두 팔렸습니다 — 경매에 나오기를 기다려야 합니다.'); const pr = priceOf(G, x); if (MM.availCash(P, M) < pr) return no(`주문 가능 현금이 부족합니다 (${big(pr)}원).`);
    buy(G, x, pr); const note = []; setCheck(G, note); L.sat = sat(G); const it = L.items[L.items.length - 1]; return ok(`${x.brand} ${x.name} 구매 — ${big(pr)}원${x.kind === 'use' ? '' : ` (지금 되팔면 ${big(itemVal(G, it))}원)`}${note.length ? ' · ' + note[0] : ''}`, { fx: x.grade >= 4 ? 1 : 0 }); };
  MM.lxSell = function (G, id) { const L = G.P.lx, it = L && L.items.find(i => i.id === +id); if (!it) return no('물건을 찾을 수 없습니다.'); const x = SKU[it.sku], v = rnd(itemVal(G, it)); pay(G, -v); L.items = L.items.filter(i => i !== it); if (x.stock) L.sold[x.sku] = Math.max(0, (L.sold[x.sku] || 0) - 1); hist(G, 'sell', x.sku, v); L.sat = sat(G); return ok(`${x.brand} ${x.name} 매각 — ${big(v)}원 (산 값 ${big(it.paid || it.price)}원)`); };
  MM.lxWish = function (G, sku) { const L = G.P.lx; if (!L || !SKU[sku]) return no('상품을 찾을 수 없습니다.'); const on = !L.wish.includes(sku); L.wish = on ? L.wish.concat(sku).slice(-40) : L.wish.filter(s => s !== sku); return ok(on ? '위시리스트에 담았습니다' : '위시리스트에서 뺐습니다'); };
  MM.lxCart = function (G, sku) { const L = G.P.lx; if (!L || !SKU[sku]) return no('상품을 찾을 수 없습니다.'); const on = !L.cart.includes(sku); L.cart = on ? L.cart.concat(sku).slice(-20) : L.cart.filter(s => s !== sku); return ok(on ? '장바구니에 담았습니다' : '장바구니에서 뺐습니다'); };
  MM.lxCheckout = function (G) { const { M, P } = G, L = P.lx, xs = L.cart.map(s => SKU[s]).filter(x => x && avail(G, x) && !x.auc && !(x.stock && left(G, x) <= 0)), sum = xs.reduce((s, x) => s + priceOf(G, x), 0); if (!xs.length) return no('장바구니가 비었습니다.'); if (MM.availCash(P, M) < sum) return no(`주문 가능 현금이 부족합니다 (합계 ${big(sum)}원).`);
    for (const x of xs) buy(G, x, priceOf(G, x)); const note = []; setCheck(G, note); L.sat = sat(G); return ok(`${xs.length}점 구매 — ${big(sum)}원${note.length ? ' · ' + note[0] : ''}`, { fx: xs.some(x => x.grade >= 4) ? 1 : 0 }); };
  /* 경매: 분기마다 세 점. 숨은 낙찰 기준가 이상을 부르면 부른 값에 산다. 한 점에 두 번까지 응찰 */
  function aucNew(G) { aucClose(G); const { M, P } = G, L = P.lx, q = Math.floor((M.day - L.d0) / 63), R = MM.rng(h32(M.seed, 'auc', q)), free = x => !(x.stock && (L.sold[x.sku] || 0) >= x.stock), take = a => a.splice(Math.floor(R.u() * a.length), 1)[0], lots = [];
    const uni = CAT.filter(x => x.auc && free(x)), gone = CAT.filter(x => !x.auc && x.stock && avail(G, x) && left(G, x) <= 0 && free(x)), rest = CAT.filter(x => !x.auc && !x.stock && avail(G, x) && x.kind === 'col' && x.grade >= 4);
    const add = (x, lo, hi, why) => lots.push({ sku: x.sku, est: rnd(x.price * L.cpi / 1e6) * 1e6, res: rnd(x.price * L.cpi * (lo + (hi - lo) * R.u()) / 1e6) * 1e6, n: 0, st: '', why });
    /* 유찰 재출품 (8.6.17, 창업자 결정 — 싸게 살 길): 지난 분기에 아무도 시작가를 부르지 않은 물건은 기준가를 낮춰 다시 나온다 */
    for (const r of (L.aucLog || []).filter(r => r.q === q - 1 && r.st === 'pass')) { const x = SKU[r.sku]; if (x && free(x) && lots.length < 2 && !lots.some(l => l.sku === x.sku)) add(x, 0.45, 0.75, '유찰 재출품'); }
    if (uni.length && R.chance(0.6)) add(take(uni), 0.95, 1.7, '세상에 단 한 점'); while (lots.length < 2 && gone.length) add(take(gone), 1.0, 1.6, '매진된 한정판'); while (lots.length < 3 && rest.length) add(take(rest), 0.75, 1.2, '소장가 출품'); L.auc = { q, lots }; }
  MM.lxBid = function (G, i, amt) { const { M, P } = G, L = P.lx, lot = L && L.auc && L.auc.lots[+i]; amt = rnd(+amt); if (!lot || lot.st) return no('응찰할 수 없는 경매입니다.'); if (lot.live) return no('호가 경매가 진행 중인 물건입니다 — 경매장에서 응찰하세요.'); if (!(amt > 0)) return no('응찰가를 입력하세요.'); if (lot.n >= 2) return no('이 경매에는 더 응찰할 수 없습니다.'); if (MM.availCash(P, M) < amt) return no('주문 가능 현금이 부족합니다.'); const x = SKU[lot.sku]; lot.n++;
    if (amt < lot.res) { if (lot.n >= 2) lot.st = 'lost'; return ok(`${x.name}: 더 높이 부른 사람이 있습니다${lot.n >= 2 ? ' — 낙찰받지 못했습니다' : ' (한 번 더 응찰할 수 있습니다)'}`, { st: 'reject' }); }
    buy(G, x, amt, '경매 낙찰'); lot.st = 'won'; const note = []; setCheck(G, note); L.sat = sat(G); return ok(`낙찰 — ${x.brand} ${x.name}, ${big(amt)}원`, { fx: 1 }); };

  /* ═════════ 호가 경매 (8.6.13 UI RELEASE 2) ═════════ 분기 경매의 같은 출품(L.auc.lots)에 올리는 공개 호가 경매. 낙찰은 기존 buy()로만 일어난다(대금 차감 · 소유 · 한정 수량 · 구매 기록이 한 곳).
     응찰하는 동안 돈을 묶어 두지 않는다 — 응찰할 때마다 주문 가능 현금이 그 값 이상인지만 보고, 낙찰되는 순간 한 번 낸다. 그래서 유찰 · 포기 · 패찰에 돌려줄 돈이 없고 이중 차감도 없다.
     경쟁자: 라이벌(M.rivals, 기존 인물)에서 두 명까지 + 익명 수집가. 각자 상한이 있고 가장 높은 상한이 이 출품의 숨은 기준가(lot.res, 예전 봉인 응찰과 같은 값)다. 상한은 화면에 나오지 않는다.
     공통 인물 ID(HUMAN FACTOR H1)가 생기면 bidders[].pid에 그 ID를 넣는다 — 지금은 라이벌 키(rk)만 둔다 */
  const ANON = ['익명 수집가 (전화 응찰)', '해외 재단 대리인', '갤러리 딜러', '서면 응찰자'];
  const tick = v => { const e = Math.pow(10, Math.max(4, Math.floor(Math.log10(Math.max(1, v * 0.05))))); return Math.max(1e5, Math.ceil((v * 0.05) / e) * e); };   /* 호가 단위: 현재가의 약 5%를 보기 좋은 수로 */
  function liveOf(G, i) { const L = G.P.lx, lot = L.auc.lots[i]; if (lot.live) return lot.live; const R = MM.rng(h32(G.M.seed, 'aucl', L.auc.q, i)), rv = (G.M.rivals || []).slice(), one = lot.why === '세상에 단 한 점', quiet = !one && R.chance(0.25), n = one ? 4 : quiet ? 1 + Math.floor(R.u() * 2) : 3, B = [];   /* quiet: 관심이 적은 판 — 응찰자가 적고 아무도 기준가까지 가지 않는다(싸게 살 수 있다) */
    /* 응찰자의 예산 (8.6.14): 라이벌은 실제 금융자산의 일부(수집 취향 10~30%)까지만 쓴다 — 자기 돈을 넘겨 부르지 않는다. 익명 응찰자는 기준가 수준의 예산.
       H1 연결 지점: pid(공통 인물 ID, 지금은 비어 있음) · bud(가용 예산) · taste(이 분야 취향 0~1) · comp(경쟁심 0~1). 소장품 · 컬렉션 상태는 H1 등록 뒤 */
    for (let k = 0; k < n; k++) { const r = k < 2 && rv.length ? rv.splice(Math.floor(R.u() * rv.length), 1)[0] : null, taste = 0.1 + 0.2 * R.u(), fin = r && MM.rivalFin ? Math.max(0, MM.rivalFin(G, r.k)) : Infinity; B.push({ name: r ? r.ko : ANON[k % ANON.length], rk: r ? r.k : '', pid: null, bud: r ? rnd(fin * taste / 1e5) * 1e5 : Infinity, taste: +taste.toFixed(2), comp: +(r ? 0.6 + 0.4 * R.u() : 0.5).toFixed(2), cap: 0, last: 0, out: 0 }); }
    const top = B.map((b, k) => k).filter(k => B[k].bud >= lot.res), tk = top.length ? top[Math.floor(R.u() * top.length)] : Math.floor(R.u() * n);   /* 기준가(lot.res)까지 낼 사람은 그 돈이 있는 사람 중에서 */
    B[tk].cap = quiet ? rnd(lot.res * (0.6 + 0.25 * R.u()) / 1e5) * 1e5 : lot.res; for (const b of B) { if (!b.cap) b.cap = rnd(lot.res * (0.5 + 0.42 * R.u()) / 1e5) * 1e5; b.cap = Math.min(b.cap, b.bud); if (b.bud === Infinity) delete b.bud; }
    const open = Math.max(1e5, Math.round(lot.est * 0.5 / tick(lot.est * 0.5)) * tick(lot.est * 0.5));
    lot.live = { open, cur: 0, lead: -2, quiet: quiet ? 1 : 0, bid: B, log: [{ d: G.M.day, w: '경매사', a: open, t: 'open' }], me: 0 }; npc(G, lot, open, -2); return lot.live; }
  /* 경쟁자 응답: 지금 값보다 한 호가 위를 낼 수 있는 사람 중 상한이 가장 높은 사람이 그 값을 부른다. 못 따라오는 사람은 손을 내린다 */
  function npc(G, lot, price, by) { const V = lot.live, need = by === -2 ? price : price + tick(price); for (const b of V.bid) if (!b.out && b.cap < need) { b.out = 1; V.log.push({ d: G.M.day, w: b.name, t: 'drop' }); }
    const c = V.bid.map((b, k) => ({ b, k })).filter(o => !o.b.out && o.k !== V.lead).sort((a, b) => b.b.cap - a.b.cap)[0]; if (!c) return false; V.cur = need; V.lead = c.k; c.b.last = need; V.log.push({ d: G.M.day, w: c.b.name, a: need, t: 'bid' }); return true; }
  MM.lxAucView = function (G, i) { const L = G.P.lx, lot = L && L.auc && L.auc.lots[+i]; if (!lot) return null; const x = SKU[lot.sku], V = lot.live; return { lot, x, live: V, open: V ? V.open : 0, cur: V ? V.cur : 0, lead: V ? (V.lead === -1 ? '나' : V.lead >= 0 ? V.bid[V.lead].name : '') : ''   /* lead: -2 아직 아무도 · -1 나 · 0~ 경쟁자 */, next: V ? (V.cur ? V.cur + tick(V.cur) : V.open) : 0, tick: V ? tick(V.cur || V.open) : 0, lo: rnd(lot.est * 0.8 / 1e6) * 1e6, hi: rnd(lot.est * 1.3 / 1e6) * 1e6, bidders: V ? V.bid.map(b => ({ name: b.name, rk: b.rk, out: !!b.out, last: b.last })) : [], log: V ? V.log : [] }; };
  MM.lxAucJoin = function (G, i) { const L = G.P.lx, lot = L && L.auc && L.auc.lots[+i]; if (!lot || lot.st) return no('참여할 수 없는 경매입니다.'); if (lot.n) return no('이미 봉인 응찰을 한 출품입니다.'); liveOf(G, +i); return ok('경매장에 들어왔습니다'); };
  MM.lxAucRaise = function (G, i, amt) { const { M, P } = G, L = P.lx, lot = L && L.auc && L.auc.lots[+i]; if (!lot || lot.st) return no('응찰할 수 없는 경매입니다.'); const V = liveOf(G, +i), x = SKU[lot.sku]; if (V.lead === -1) return no('지금 최고가는 내 응찰입니다.');
    const min = V.cur ? V.cur + tick(V.cur) : V.open; amt = Math.max(min, rnd(+amt || min)); if (MM.availCash(P, M) < amt) return no(`주문 가능 현금이 ${big(amt)}원보다 적습니다.`);
    V.cur = amt; V.lead = -1; V.me = amt; V.log.push({ d: M.day, w: '나', a: amt, t: 'bid' });
    if (npc(G, lot, amt, -1)) return ok(`${V.bid[V.lead].name}이(가) ${big(V.cur)}원을 불렀습니다`, { st: 'outbid' });
    buy(G, x, amt, '경매 낙찰'); lot.st = 'won'; V.log.push({ d: M.day, w: '경매사', a: amt, t: 'won' }); const note = []; setCheck(G, note); L.sat = sat(G); logRes(L, lot, '나', amt); return ok(`낙찰 — ${x.brand} ${x.name}, ${big(amt)}원`, { fx: 1, st: 'won' }); };
  MM.lxAucPass = function (G, i) { const L = G.P.lx, lot = L && L.auc && L.auc.lots[+i]; if (!lot || lot.st) return no('이미 끝난 경매입니다.'); const V = liveOf(G, +i); if (V.lead === -1) return no('최고가가 내 응찰이라 포기할 수 없습니다 — 다른 사람이 더 부르면 그때 내려놓으세요.'); settle(G, lot); return ok(lot.st === 'pass' ? '유찰 — 아무도 시작가를 부르지 않았습니다' : `${V.bid[V.lead].name}에게 ${big(V.cur)}원에 낙찰됐습니다`, { st: lot.st }); };
  /* 내가 손을 뗀 뒤(또는 분기가 끝나 문을 닫을 때): 남은 경쟁자끼리 두 번째로 높은 상한 + 한 호가까지 올라가고 끝난다 */
  function settle(G, lot) { const V = lot.live || null, L = G.P.lx; if (!V) { lot.st = lot.st || 'pass'; logRes(L, lot, '', 0); return; } const act = V.bid.map((b, k) => ({ b, k })).filter(o => !o.b.out).sort((a, b) => b.b.cap - a.b.cap);
    if (!act.length) { lot.st = 'pass'; V.log.push({ d: G.M.day, w: '경매사', t: 'pass' }); logRes(L, lot, '', 0); return; } const top = act[0], sec = act[1] ? act[1].b.cap : 0, end = Math.max(V.cur || V.open, Math.min(top.b.cap, sec ? sec + tick(sec) : V.cur || V.open));
    V.cur = end; V.lead = top.k; top.b.last = end; lot.st = 'lost'; V.log.push({ d: G.M.day, w: top.b.name, a: end, t: 'won' }); logRes(L, lot, top.b.name, end); }
  const logRes = (L, lot, who, amt) => { (L.aucLog || (L.aucLog = [])).push({ q: L.auc.q, sku: lot.sku, st: lot.st, who, amt, why: lot.why }); if (L.aucLog.length > 24) L.aucLog.shift(); };
  /* 분기가 바뀌면 아직 끝나지 않은 출품을 정리한다: 내가 최고가면 그 값에 낙찰, 아니면 경쟁자끼리 마무리, 아무도 안 불렀으면 유찰 */
  function aucClose(G) { const L = G.P.lx; if (!L.auc) return; for (const lot of L.auc.lots) { if (lot.st) continue; const V = lot.live, x = SKU[lot.sku];
      if (V && V.lead === -1 && MM.availCash(G.P, G.M) >= V.cur) { buy(G, x, V.cur, '경매 낙찰'); lot.st = 'won'; V.log.push({ d: G.M.day, w: '경매사', a: V.cur, t: 'won' }); logRes(L, lot, '나', V.cur); }
      else if (V && V.lead === -1) { V.bid.forEach(b => (b.out = 0)); V.lead = -2; settle(G, lot); }
      else if (V) settle(G, lot); else { const R = MM.rng(h32(G.M.seed, 'aucx', L.auc.q, lot.sku)); lot.st = R.chance(0.15) ? 'pass' : 'lost'; logRes(L, lot, lot.st === 'lost' ? ANON[Math.floor(R.u() * ANON.length)] : '', lot.st === 'lost' ? lot.res : 0); } } }

  /* ═════════ 중고 시장 ═════════ 달마다 여섯 점. 쓰던 물건은 감가된 값에 수수료를 얹어, 수집품은 지금 시세로 나온다. 매진된 한정판도 여기서 구할 수 있다 */
  function usedNew(G) { const { M, P } = G, L = P.lx, m = mon(G), R = MM.rng(h32(M.seed, 'used', m)), pool = CAT.filter(x => avail(G, x) && !x.auc && x.kind !== 'use' && !(x.stock && (L.sold[x.sku] || 0) >= x.stock)), lots = [];
    for (let i = 0; i < 6 && pool.length; i++) { const x = pool.splice(Math.floor(R.u() * pool.length), 1)[0], C = MM.LX_CATS[x.cat], list = rnd(x.price * L.cpi / 1e4) * 1e4, age = +(0.5 + R.u() * (x.kind === 'col' ? 12 : 6)).toFixed(1), d0 = M.day - rnd(age * 252);
      const base = x.kind === 'col' ? list * Math.pow(1 + (C.g || 0.02) + 0.005 * (x.grade - 3) + (x.stock ? 0.005 : 0), age) * (0.9 + 0.3 * R.u()) * (x.stock && left(G, x) <= 0 ? 1.25 : 1) : itemVal(G, { id: 0, sku: x.sku, d: d0, price: list }) * (1.06 + 0.14 * R.u());
      lots.push({ sku: x.sku, age, d0, list, price: Math.max(1e4, Math.ceil(base / 1e4) * 1e4), st: '' }); } L.used = { m, lots }; }
  MM.lxUsed = G => { const L = G.P.lx; if (!L) return []; if (!L.used || L.used.m !== mon(G)) usedNew(G); return L.used.lots.map((l, i) => ({ i, l, x: SKU[l.sku], after: SKU[l.sku].kind === 'col' ? l.price * 0.9 : itemVal(G, { id: 0, sku: l.sku, d: l.d0, price: l.list }) })); };
  MM.lxUsedBuy = function (G, i) { const { M, P } = G, L = P.lx; if (!L) return no('개인 생활을 먼저 시작하세요.'); MM.lxUsed(G); const l = L.used.lots[+i], x = l && SKU[l.sku]; if (!l || l.st) return no('이미 팔린 물건입니다.'); if (x.stock && (L.sold[x.sku] || 0) >= x.stock) return no('한정 수량을 이미 모두 가지고 있습니다.'); if (MM.availCash(P, M) < l.price) return no(`주문 가능 현금이 부족합니다 (${big(l.price)}원).`);
    pay(G, l.price); if (x.stock) L.sold[x.sku] = (L.sold[x.sku] || 0) + 1; const it = x.kind === 'col' ? { id: ++L.seq, sku: x.sku, d: M.day, price: l.price, used: 1 } : { id: ++L.seq, sku: x.sku, d: l.d0, price: l.list, paid: l.price, used: 1 }; L.items.push(it); hist(G, 'buy', x.sku, l.price, '중고'); l.st = 'sold'; L.wish = L.wish.filter(s => s !== x.sku); const note = []; setCheck(G, note); L.sat = sat(G);
    return ok(`${x.brand} ${x.name} 중고 구매 — ${big(l.price)}원 (지금 되팔면 ${big(itemVal(G, it))}원)${note.length ? ' · ' + note[0] : ''}`, { fx: x.grade >= 4 ? 1 : 0 }); };

  /* ═════════ 감사 ═════════ */
  MM.lxAudit = function (G) { const L = G.P.lx, e = []; if (!L) return e; if (L.debt < -1) e.push('개인 대출 음수'); if (L.home && L.home.dep < 0) e.push('보증금 음수'); if (L.home && L.home.mode === 'own' && !L.props.some(p => p.id === L.home.pid)) e.push('사는 집이 보유 목록에 없음'); for (const it of L.items) { const x = SKU[it.sku]; if (!x) { e.push('없는 상품 ' + it.sku); continue; } const v = itemVal(G, it); if (!(v >= 0) || !isFinite(v)) e.push('상품 평가액 오류 ' + it.sku); if (x.kind === 'use') e.push('소비재가 자산 목록에 있음 ' + it.sku); if (v > (it.paid || it.price) * 1.001 && yrs(G.M, it.d) < 0.01) e.push('사자마자 값이 산 값을 넘음 ' + it.sku); }
    if (L.auc) for (const lot of L.auc.lots) { const V = lot.live; if (!V) continue; if (V.cur && V.cur < V.open) e.push('경매 현재가가 시작가보다 낮음'); if (lot.st === 'won' && !L.hist.some(h => h.k === 'buy' && h.sku === lot.sku && h.x === '경매 낙찰')) e.push('낙찰 기록 없음 ' + lot.sku); } for (const k in L.sold) { const st = k.startsWith('h:') ? (HOME(k.slice(2)) || {}).stock : (SKU[k] || {}).stock; if (st && L.sold[k] > st) e.push('한정 수량 초과 ' + k); } if (L.debt > 0 && !L.props.length) e.push('집 없이 담보대출이 남음'); return e; };

  /* ═════════ 달마다 ═════════ 생활비·주거비·유지비·이자를 한 번에 정산한다. 손이 가지 않는다 */
  function month(G, out) { const { M, P } = G, L = P.lx, b = budget(G); let paid = 0;
    if (b.net > 0) { paid = Math.min(b.net, Math.max(0, P.cash)); if (paid > 0) pay(G, paid); const miss = b.net - paid; if (miss > 0) { P.arrears = (P.arrears || 0) + miss; L.miss++; out.push({ t: 'bad', k: 'life', pause: 1, m: `생활비 ${big(miss)}원을 내지 못했습니다 — 미납금이 정리될 때까지 매수 주문을 낼 수 없습니다${L.lvl > 0 ? '. 생활 수준을 「검소」로 낮췄습니다' : ''}` }); if (L.lvl > 0) L.lvl = 0; } else L.miss = 0; }
    else if (b.net < 0) pay(G, b.net);   // 집을 사서 월세가 안 나가면 그만큼 남는다
    L.led.push({ d: M.day, wage: b.wage, life: b.life, house: b.house, keep: b.keep, int: b.int, net: b.net }); if (L.led.length > 36) L.led.shift();
    L.cpi *= 1 + clamp(M.macro.pi, 0, 10) / 1200;
    for (const r of L.recv.slice()) if (M.day >= r.due) { pay(G, -r.amt); L.recv = L.recv.filter(x => x !== r); out.push({ t: 'ok', k: 'life', m: `${r.x} ${big(r.amt)}원을 돌려받았습니다` }); }
    if (!L.auc || Math.floor((M.day - L.d0) / 63) !== L.auc.q) aucNew(G);
    if (L.find && M.day > L.find.until) L.find = null;
    if (!L.find) { const R = MM.rng(h32(M.seed, 'find', mon(G))); if (R.chance(0.07)) { const pool = CAT.filter(x => avail(G, x) && !x.auc && x.kind === 'col' && !(x.stock && left(G, x) <= 0)); if (pool.length) { const x = pool[Math.floor(R.u() * pool.length)]; L.find = { sku: x.sku, off: +(0.1 + 0.15 * R.u()).toFixed(2), until: M.day + 42 }; out.push({ t: 'gold', k: 'life', m: `희귀 상품 발견 — ${x.brand} ${x.name}, 정가보다 ${rnd(L.find.off * 100)}% 싸게 두 달 동안` }); } } }
    for (const x of CAT) if (x.launch > 0 && mon(G) === x.launch && !x.auc && x.grade >= 4) { out.push({ t: '', k: 'life', m: `새 컬렉션 — ${x.brand} ${x.name} 출시` }); break; }
    L.sat = sat(G); }
  const fi0 = MM.fi; MM.fi = function (P, M) { const f = fi0(P, M); if (P.lx) { const x = Math.max(0, budget({ P, M }).net); f.lx = x; f.exp += x; f.ratio = f.inc / f.exp; f.runway = MM.netWorth(P, M) / f.exp; } return f; };
  const ng0 = MM.newGame; MM.newGame = function (o) { const G = ng0(o); MM.lxStart(G); return G; };
  const adv0 = MM.advance; MM.advance = function (G) { const res = adv0(G), { M, P } = G, L = P.lx; if (!L || M.day <= L.d0 || (M.day - L.d0) % 21 !== 0) return res; const out = []; month(G, out);
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d: M.day, t: e.t, m: e.m }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; } return res; };
})(typeof window !== 'undefined' ? window : globalThis);
