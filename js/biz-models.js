/* MARKET MASTERS — 사업 모델 분류 (BUSINESS MODEL REFACTOR §1 · §2 · §7)
   업종마다 「어떤 사업 모델인가」와 「점포 카드에서 어떤 조작이 말이 되는가」를 정한다. 화면(js/ui-l.js)은 이 표만 보고 맞지 않는 조작을 숨긴다.
   전용 모델(js/solo*.js)이 있는 업종은 점포 카드 대신 전용 화면을 쓴다. 감사 결과 · 다음 작업은 docs/specs/business-models.md */
(function (root) {
  const MM = root.MM;
  /* 창립자 분류 12종 (MASTER CLASSIFICATION 2026-12-06). 모델은 공통 엔진 단위이고, 업종 특화는 그 안에서 따로 둔다 */
  MM.BIZ_MODELS = { solo: 'SOLO PROFESSIONAL · 개인 전문', creator: 'DIGITAL CREATOR · 콘텐츠', ecom: 'E-COMMERCE · 온라인 커머스', micro: 'MICRO RETAIL · 소규모 무인 · 이동', fnb: 'FOOD & BEVERAGE · 외식', retail: 'PHYSICAL RETAIL · 오프라인 소매', prosvc: 'PROFESSIONAL SERVICE · 전문 서비스', capacity: 'CAPACITY BUSINESS · 시설 이용', pubip: 'PUBLISHING & IP · 출판', game: 'GAME STUDIO · 게임 개발', logis: 'LOGISTICS · 물류', hosp: 'HOSPITALITY · 숙박' };
  /* m 모델 · own 전용 화면 여부 · reg 상권이 매출에 의미 있음 · menu 메뉴/품목 조작 이름(null = 없음) · hr 영업시간 조작 이름 · mgr 관리자 이름 · fz 가맹 가능 · unit 단위 이름 · add 단위 추가 단추 */
  const D = (m, o) => Object.assign({ m, own: 0, reg: 1, menu: '메뉴', hr: '영업시간', mgr: '점장', fz: 1, unit: '직영점', add: '직영점 +1' }, o);
  MM.SB_MODEL = {
    tutor: D('solo', { own: 1, reg: 0, fz: 0 }), freel: D('solo', { own: 1, reg: 0, fz: 0 }), digital: D('creator', { own: 1, reg: 0, fz: 0 }),
    used: D('ecom', { own: 1, reg: 0, menu: '취급 품목', hr: '응대 시간', mgr: '운영 매니저', fz: 0, unit: '판매 인력', add: '사람 +1' }),
    eshop: D('ecom', { own: 1, reg: 0, menu: '상품 구색', hr: '응대 시간', mgr: '운영 매니저', fz: 0, unit: '운영 인력', add: '사람 +1' }),
    online: D('ecom', { own: 1, reg: 0, menu: '상품 구색', hr: '응대 시간', mgr: '운영 매니저', fz: 0, unit: '운영 단위', add: '운영 단위 +1' }),
    stall: D('micro', { menu: '판매 품목', mgr: '현장 관리자', fz: 0, unit: '노점', add: '노점 +1' }),
    vend: D('micro', { menu: '판매 품목', hr: null, mgr: null, fz: 0, unit: '기계', add: '기계 +1' }),
    kiosk: D('micro', { menu: '판매 품목', hr: null, unit: '매장', add: '매장 +1' }), conv: D('retail', { menu: '진열 품목' }), fashion: D('retail', { menu: '상품 구색' }), pharm: D('retail', { menu: '취급 품목', mgr: '관리 약사' }), dept: D('retail', { menu: '입점 구성', mgr: '점장', fz: 0 }),
    cafe: D('fnb'), bakery: D('fnb'), food: D('fnb'), fine: D('fnb', { fz: 0 }), truck: D('fnb', { reg: 1, unit: '트럭', add: '트럭 +1' }), deliv: D('fnb', { unit: '주방', add: '주방 +1' }),
    acad: D('prosvc', { menu: '개설 과목', mgr: '원장' }), gym: D('capacity', { menu: '프로그램' }), salon: D('prosvc', { menu: '시술 메뉴' }), study: D('capacity', { menu: '좌석 구성', hr: null }), pc: D('capacity', { menu: '먹거리 · 사양', hr: null }), vet: D('prosvc', { menu: '진료 과목', mgr: '원장', fz: 0 }), cinema: D('capacity', { menu: '상영작 구성', mgr: '지점장' }),
    publish: D('pubip', { reg: 0, menu: '출간 분야', hr: null, mgr: '편집장', fz: 0, unit: '편집팀', add: '편집팀 +1' }), gamedev: D('game', { reg: 0, menu: '장르 폭', hr: null, mgr: 'PD', fz: 0, unit: '개발팀', add: '개발팀 +1' }),
    logis: D('logis', { menu: '취급 화물', mgr: '센터장', fz: 0, unit: '거점', add: '거점 +1' }), hotel: D('hosp', { menu: '객실 구성', hr: null, mgr: '총지배인', fz: 0, unit: '호텔', add: '호텔 +1' })
  };
  /* 업종 모델이 일하는 사람 수(b.own)를 바꿀 때: 점포 장부의 상권별 수(b.reg)를 같이 맞춘다 — 온라인 · 1인 사업은 상권 하나에 모아 둔다 */
  MM.sbSetOwn = (b, n) => { b.mat = b.own = n; if (b.reg) { const k = Object.keys(b.reg)[0] || 'std'; b.reg = { [k]: n }; } };
  MM.sbModel = k => MM.SB_MODEL[k] || D('retail', {});
})(typeof window !== 'undefined' ? window : globalThis);
