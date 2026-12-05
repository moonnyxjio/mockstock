/* MARKET MASTERS — 사업 모델 분류 (BUSINESS MODEL REFACTOR §1 · §2 · §7)
   업종마다 「어떤 사업 모델인가」와 「점포 카드에서 어떤 조작이 말이 되는가」를 정한다. 화면(js/ui-l.js)은 이 표만 보고 맞지 않는 조작을 숨긴다.
   전용 모델(js/solo*.js)이 있는 업종은 점포 카드 대신 전용 화면을 쓴다. 감사 결과 · 다음 작업은 docs/specs/business-models.md */
(function (root) {
  const MM = root.MM;
  MM.BIZ_MODELS = { labor: '개인 전문 노동', project: '프로젝트 수주형 서비스', content: '디지털 콘텐츠', saas: '소프트웨어 · 게임', ecom: '온라인 커머스', edu: '교육 서비스', retail: '오프라인 소매', food: '요식업', svc: '오프라인 서비스', mfg: '제조 · 물류', stay: '숙박업', media: '콘텐츠 · 미디어 기업' };
  /* m 모델 · own 전용 화면 여부 · reg 상권이 매출에 의미 있음 · menu 메뉴/품목 조작 이름(null = 없음) · hr 영업시간 조작 이름 · mgr 관리자 이름 · fz 가맹 가능 · unit 단위 이름 · add 단위 추가 단추 */
  const D = (m, o) => Object.assign({ m, own: 0, reg: 1, menu: '메뉴', hr: '영업시간', mgr: '점장', fz: 1, unit: '직영점', add: '직영점 +1' }, o);
  MM.SB_MODEL = {
    tutor: D('edu', { own: 1, reg: 0, fz: 0 }), freel: D('project', { own: 1, reg: 0, fz: 0 }), digital: D('content', { own: 1, reg: 0, fz: 0 }),
    used: D('ecom', { reg: 0, menu: '취급 품목', hr: '응대 시간', mgr: '운영 매니저', fz: 0, unit: '판매 인력', add: '사람 +1' }),
    eshop: D('ecom', { reg: 0, menu: '상품 구색', hr: '응대 시간', mgr: '운영 매니저', fz: 0, unit: '운영 인력', add: '사람 +1' }),
    online: D('ecom', { reg: 0, menu: '상품 구색', hr: '응대 시간', mgr: '운영 매니저', fz: 0, unit: '운영 단위', add: '운영 단위 +1' }),
    stall: D('retail', { menu: '판매 품목', mgr: '현장 관리자', fz: 0, unit: '노점', add: '노점 +1' }),
    vend: D('retail', { menu: '판매 품목', hr: null, mgr: null, fz: 0, unit: '기계', add: '기계 +1' }),
    kiosk: D('retail', { menu: '판매 품목', hr: null, unit: '매장', add: '매장 +1' }), conv: D('retail', { menu: '진열 품목' }), fashion: D('retail', { menu: '상품 구색' }), pharm: D('retail', { menu: '취급 품목', mgr: '관리 약사' }), dept: D('retail', { menu: '입점 구성', mgr: '점장', fz: 0 }),
    cafe: D('food'), bakery: D('food'), food: D('food'), fine: D('food', { fz: 0 }), truck: D('food', { reg: 1, unit: '트럭', add: '트럭 +1' }), deliv: D('food', { unit: '주방', add: '주방 +1' }),
    acad: D('edu', { menu: '개설 과목', mgr: '원장' }), gym: D('svc', { menu: '프로그램' }), salon: D('svc', { menu: '시술 메뉴' }), study: D('svc', { menu: '좌석 구성', hr: null }), pc: D('svc', { menu: '먹거리 · 사양', hr: null }), vet: D('svc', { menu: '진료 과목', mgr: '원장', fz: 0 }), cinema: D('svc', { menu: '상영작 구성', mgr: '지점장' }),
    publish: D('media', { reg: 0, menu: '출간 분야', hr: null, mgr: '편집장', fz: 0, unit: '편집팀', add: '편집팀 +1' }), gamedev: D('saas', { reg: 0, menu: '장르 폭', hr: null, mgr: 'PD', fz: 0, unit: '개발팀', add: '개발팀 +1' }),
    logis: D('mfg', { menu: '취급 화물', mgr: '센터장', fz: 0, unit: '거점', add: '거점 +1' }), hotel: D('stay', { menu: '객실 구성', hr: null, mgr: '총지배인', fz: 0, unit: '호텔', add: '호텔 +1' })
  };
  MM.sbModel = k => MM.SB_MODEL[k] || D('retail', {});
})(typeof window !== 'undefined' ? window : globalThis);
