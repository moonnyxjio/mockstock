/* MARKET MASTERS — 공통 상품 · 공급업체 카탈로그 (BUSINESS MODEL REFACTOR II §7)
   온라인 커머스(js/solo-ec.js)가 쓰고, V8.7 INDUSTRIAL REVOLUTION(제조 · 물류 · 도매 · 수직계열화)이 같은 표와 같은 재고 기록 형식을 그대로 쓴다.
   재고 기록 형식(업종 공통): { sku, q(수량), cost(평균 매입 단가, 시작 물가 기준이 아니라 산 때의 원 단위), cat } — 새 재고 엔진을 따로 만들지 말 것.
   가격은 시작 물가 기준 원. 게임에서는 물가지수(cpi)를 곱해 쓴다. */
(function (root) {
  const MM = root.MM;
  /* 카테고리: base 월 기본 수요(한 SKU, 보통 가격 · 평범한 판매자) · ref 시장 판매가 · cost 도매 매입가 · ret 반품률 · shelf 유행 수명(개월, 지나면 수요가 식는다) · ship 배송비 */
  MM.SUP_CAT = {
    life: { ko: '생활용품', base: 120, ref: 15e3, cost: 7e3, ret: 0.04, shelf: 36, ship: 3000, cmd: { OIL: 0.12 } },
    beauty: { ko: '뷰티 · 화장품', base: 90, ref: 28e3, cost: 11e3, ret: 0.06, shelf: 18, ship: 3000, cmd: { OIL: 0.08 } },
    fashion: { ko: '패션 · 잡화', base: 70, ref: 39e3, cost: 15e3, ret: 0.14, shelf: 6, ship: 3500 },
    digital: { ko: '전자 · 액세서리', base: 60, ref: 45e3, cost: 26e3, ret: 0.07, shelf: 12, ship: 3500, cmd: { COPR: 0.15, LITH: 0.05 } },
    food: { ko: '가공식품', base: 140, ref: 12e3, cost: 6.5e3, ret: 0.02, shelf: 9, ship: 4000, cmd: { WHEAT: 0.3, COFFEE: 0.1 } },
    hobby: { ko: '취미 · 문구', base: 50, ref: 22e3, cost: 9e3, ret: 0.05, shelf: 24, ship: 3000 }
  };
  const ITEM = { life: ['실리콘 주방 집게', '규조토 발매트', '접이식 수납함', '무선 손 청소기 필터', '스텐 텀블러'], beauty: ['비건 선크림', '약산성 클렌저', '헤어 오일', '수분 크림', '네일 키트'], fashion: ['캔버스 토트백', '니트 비니', '와이드 슬랙스', '레더 카드지갑', '양말 5족 세트'],
    digital: ['고속 충전 케이블', '무선 이어폰 케이스', '노트북 거치대', '보조배터리', '블루투스 키보드'], food: ['그래놀라', '수제 잼', '드립백 커피', '견과 소포장', '저당 쿠키'], hobby: ['다이어리 스티커', '마스킹 테이프 세트', '퍼즐 1000피스', '수채 물감', '미니어처 키트'] };
  MM.SUP_ITEMS = ITEM;
  const SUPN = ['한결상사', '대명유통', '씨엔트레이딩', '오름도매', '바다물산', '누리무역', '정우산업', '하나로상회', '신성상사', '해오름유통'];
  /* 공급업체: costK 매입가 배수 · qual 품질(반품 · 리뷰) · moq 최소 주문 · lead 입고까지 걸리는 달(0 = 이번 결산에 입고) · rel 거래가 쌓이면 단가가 내려간다 */
  MM.supMake = function (R, cat, cpi, G) { const C = MM.SUP_CAT[cat], tier = R.u(); const s = tier < 0.33 ? { costK: 0.8 + R.u() * 0.1, qual: 0.35 + R.u() * 0.2, moq: 100, lead: 1 } : tier < 0.8 ? { costK: 0.95 + R.u() * 0.1, qual: 0.55 + R.u() * 0.2, moq: 30, lead: 0 } : { costK: 1.12 + R.u() * 0.12, qual: 0.78 + R.u() * 0.17, moq: 20, lead: 0 };
    const nm = R.pick(ITEM[cat]); const k0 = G ? MM.supCostK(G, cat) : 1; return Object.assign(s, { nm: R.pick(SUPN), cat, item: nm, pid: MM.supId(cat, nm), cost: Math.round(C.cost * s.costK * k0 * (cpi || 1) / 10) * 10, k0: +k0.toFixed(4), qual: +s.qual.toFixed(2), costK: +s.costK.toFixed(2) }); };
  MM.supRef = (cat, cpi) => Math.round(MM.SUP_CAT[cat].ref * (cpi || 1) / 100) * 100;
  /* 가격 변동: 카테고리의 원자재(cmd)가 금융시장 원자재 가격을 따라간다 — 기업 엔진(biz.js cmdF)과 같은 방식. 기준은 이 판에서 처음 재 본 값 */
  MM.supCostK = function (G, cat) { const C = MM.SUP_CAT[cat], S = G.P.sb; if (!C || !C.cmd || !S || !G.M.assets) return 1; const z = S.cmd0 || (S.cmd0 = {}); let f = 1;
    for (const s in C.cmd) { const a = G.M.assets[s]; if (!a || !(a.last > 0)) continue; if (!z[s]) z[s] = a.last; f *= Math.pow(a.last / z[s], C.cmd[s]); } return Math.max(0.6, Math.min(2, f)); };
  /* 상품 고유 ID: 카테고리/품목 번호 — 같은 물건이면 공급업체가 달라도 같은 ID (재고 기록의 pid). sku는 「상품 + 공급처」 묶음 */
  MM.supId = (cat, item) => `${cat}/${Math.max(0, (ITEM[cat] || []).indexOf(item))}`;
})(typeof window !== 'undefined' ? window : globalThis);
