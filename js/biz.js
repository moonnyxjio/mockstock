/* MARKET MASTERS — 기업 경영 계층: 창업 → 제품 개발 → 시장 경쟁 → 재무 → 투자 유치 → 상장
   월 단위로 돈다. 점유율은 품질·가격·브랜드·유통의 상대 비교로 정해지고 합계는 항상 100%다.
   회계: 현금 + 설비 = 차입금 + 납입자본 + 이익잉여금 (매달 검증). 금융시장 엔진은 건드리지 않는다. */
(function (root) {
  'use strict';
  const MM = root.MM, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), KO = 'ko-KR', rnd = Math.round;
  const won = v => rnd(v).toLocaleString(KO), big = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + '조' : a >= 1e8 ? s + (a / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : a >= 1e4 ? s + rnd(a / 1e4).toLocaleString(KO) + '만' : s + rnd(a).toLocaleString(KO); };
  const h32 = (...xs) => { let h = 2166136261; for (const x of xs) { const s = String(x); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 0x9e3779b9, 2246822519); } return h >>> 0; };
  const ok = msg => ({ ok: true, msg }), no = msg => ({ ok: false, msg });

  /* ═════════ 제품 시장 ═════════ */
  MM.BIZ_MARKETS = [
    { k: 'soft', ko: '업무용 소프트웨어', size: 400e8, g: 0.11, cyc: 0.4, tech: 7, pref: 120000, unit: '계정', ucr: 0.15, sga: 0.42, capK: 0.25, lead: 1, dep: 36, over: 700e4, minCap: 3000e4, devBase: 0.5e8, devMon: 8, w: { q: 1.0, b: 0.5, p: 0.8 }, hit: 1, note: '설비 부담이 작고 기술이 빨리 바뀐다. 계속 개발하지 않으면 금방 낡는다.', npc: ['코어웍스', '플로우데스크', '심플리', '네오스위트', '오피스랩', '태스크온'] },
    { k: 'game', ko: '게임', size: 600e8, g: 0.07, cyc: 0.3, tech: 6, pref: 55000, unit: '장', ucr: 0.1, sga: 0.45, capK: 0.15, lead: 1, dep: 36, over: 900e4, minCap: 4000e4, devBase: 0.9e8, devMon: 11, w: { q: 1.4, b: 0.6, p: 0.4 }, hit: 1.7, note: '재미가 전부다. 품질 편차가 커서 대박과 쪽박이 갈린다.', npc: ['픽셀포지', '문라이트', '레드코인', '스튜디오 한', '네뷸라', '카툰박스'] },
    { k: 'food', ko: '식음료 브랜드', size: 900e8, g: 0.03, cyc: 0.5, tech: 1.5, pref: 3500, unit: '개', ucr: 0.52, sga: 0.2, capK: 2.2, lead: 3, dep: 84, over: 1200e4, minCap: 1e8, devBase: 0.3e8, devMon: 5, w: { q: 0.5, b: 1.2, p: 1.1 }, hit: 1, cmd: { WHEAT: 0.25, COFFEE: 0.1 }, note: '기술보다 브랜드와 가격이다. 곡물·커피 값이 원가를 흔든다.', npc: ['맛드림', '오늘식탁', '참고소', '그린팜', '델리온', '한끼'] },
    { k: 'health', ko: '헬스케어 기기', size: 700e8, g: 0.08, cyc: 0.1, tech: 4, pref: 450000, unit: '대', ucr: 0.36, sga: 0.24, capK: 2.5, lead: 4, dep: 72, over: 2200e4, minCap: 2e8, devBase: 2.2e8, devMon: 15, w: { q: 1.3, b: 0.7, p: 0.5 }, hit: 1, note: '경기를 덜 탄다. 개발이 길고 비싸지만 품질이 인정되면 오래 팔린다.', npc: ['메디센스', '케어링크', '바이탈원', '닥터핏', '휴온스캔', '라이프빔'] },
    { k: 'semi', ko: '반도체 설계', size: 2000e8, g: 0.09, cyc: 1.3, tech: 8, pref: 25000, unit: '개', ucr: 0.42, sga: 0.1, capK: 1.2, lead: 3, dep: 48, over: 3500e4, minCap: 6e8, devBase: 7e8, devMon: 17, w: { q: 1.5, b: 0.3, p: 0.9 }, hit: 1.2, cmd: { COPR: 0.1 }, note: '성능이 곧 점유율이다. 경기 진폭이 크고 개발비가 무겁다.', npc: ['실리콘브리지', '퀀타칩', '네오다임', '아크로직', '오로라세미', '칩웨이브'] },
    { k: 'batt', ko: '배터리 부품', size: 3000e8, g: 0.14, cyc: 0.9, tech: 5, pref: 320000, unit: '모듈', ucr: 0.66, sga: 0.06, capK: 5, lead: 6, dep: 96, over: 5000e4, minCap: 20e8, devBase: 6e8, devMon: 14, w: { q: 0.9, b: 0.3, p: 1.4 }, hit: 1, cmd: { LITH: 0.35, COPR: 0.1 }, note: '가격 싸움이다. 공장을 먼저 지어야 하고 리튬 값에 이익이 좌우된다.', npc: ['에너셀', '볼트코어', '리튬웍스', '파워그리드', '셀트론', '이온플러스'] }
  ];
  /* 지주회사: 제품도 시장도 없이 다른 회사의 지분만 가진다. 제품 시장 목록에는 넣지 않는다 */
  MM.BIZ_HOLD = { k: 'hold', ko: '지주회사', size: 0, g: 0.03, cyc: 0, tech: 0, pref: 1, unit: '', ucr: 0, sga: 0, capK: 1, lead: 1, dep: 60, over: 300e4, minCap: 1e8, devBase: 1e8, devMon: 12, w: { q: 1, b: 1, p: 1 }, hit: 1, note: '제품을 만들지 않고 다른 회사의 지분만 가진다. 자회사 배당을 세금 없이 받아 다음 인수에 다시 쓴다.', npc: [] };
  /* 점포 법인(8.6): 점포 브랜드(P.sb)를 가리키는 껍데기 회사. 제품도 제품 시장도 없다 — 영업은 점포 엔진(js/store.js)이 하고, 여기 장부에는 그 손익과 본사 비용만 적힌다 */
  MM.BIZ_STORE = { k: 'store', ko: '점포 법인', size: 0, g: 0.03, cyc: 0, tech: 0, pref: 1, unit: '', ucr: 0, sga: 0, capK: 1, lead: 1, dep: 60, over: 300e4, minCap: 5e7, devBase: 1e8, devMon: 12, w: { q: 1, b: 1, p: 1 }, hit: 1, note: '가게를 열어 손님을 받는 사업의 법인. 제품 개발·설비·시장 점유율이 없고, 점포가 번 돈이 달마다 회사 현금으로 들어온다.', npc: [] };
  const MK = k => (k === 'hold' ? MM.BIZ_HOLD : k === 'store' ? MM.BIZ_STORE : MM.BIZ_MARKETS.find(m => m.k === k));
  /* 회사 유형 판별 — 조건문을 곳곳에 늘리지 않으려고 한 곳에 둔다. prod 제품 회사 · hold 지주회사 · store 점포 법인. coNoProd: 제품·시장·연구·일상 경영 위임이 없는 회사 */
  MM.coKind = c => (c.hold ? 'hold' : c.kind === 'store' ? 'store' : 'prod'); MM.coStore = c => !!c && c.kind === 'store'; MM.coNoProd = c => !!c && !!(c.hold || c.kind === 'store');
  MM.bizMk = MK;
  /* 경제 규칙 v2 — 난이도별 강도. 샌드박스는 P.cfg.sbx 로 항목별 배수(0.5~1.5)를 고른다 */
  const RULE = { casual: { org: 0.6, fund: 0.7, grace: 4, rehab: 2, comp: 0.8, rd: 1 }, normal: { org: 1, fund: 1, grace: 3, rehab: 1, comp: 1, rd: 0 }, hard: { org: 1.25, fund: 1.3, grace: 2, rehab: 1, comp: 1.3, rd: -1 },
    tycoon: { org: 0.6, fund: 0.7, grace: 4, rehab: 2, comp: 0.85, rd: 0 }, realism: { org: 1.25, fund: 1.3, grace: 2, rehab: 1, comp: 1.3, rd: 0 }, genius: { org: 1, fund: 1, grace: 3, rehab: 1, comp: 1.1, rd: 2 }, wall: { org: 1, fund: 0.85, grace: 3, rehab: 1, comp: 1, rd: 0 } };
  MM.SBX = [['mg', '시장 성장 속도'], ['rd', '연구개발 성공 가능성'], ['comp', '경쟁 강도'], ['rec', '경기 침체의 충격'], ['rivalF', '라이벌의 창업 적극성'], ['mgmt', '경영 난이도(조직 비용)'], ['fund', '자본조달 난이도'], ['evt', '경영 사건 빈도']];
  MM.bizRules = function (P) { const b = RULE[P.cfg && P.cfg.diff] || RULE.normal, x = (P.cfg && P.cfg.diff === 'sandbox' && P.cfg.sbx) || {}, v = k => clamp(+x[k] || 1, 0.5, 1.5);
    return { org: b.org * v('mgmt'), fund: b.fund * v('fund'), grace: b.grace, rehab: b.rehab, comp: b.comp * v('comp'), rd: b.rd + (v('rd') - 1) * 4, mg: v('mg'), rec: v('rec'), rivalF: v('rivalF'), evt: v('evt') }; };
  const scaleOf = c => Math.log2(1 + ttm(c, 'rev') / (20e8 * infl(c)));          // 회사 규모(연 매출 20억 = 1)
  const STRAT = { premium: { ko: '고급화', dq: 5, p: 1.18, b: 60, lo: 22, hi: 34 }, value: { ko: '저가 공세', dq: -5, p: 0.84, b: 35, lo: 22, hi: 34 }, brand: { ko: '브랜드', dq: 0, p: 1.05, b: 80, lo: 24, hi: 36 }, fast: { ko: '빠른 신제품', dq: 2, p: 1.0, b: 45, lo: 12, hi: 18 } };
  MM.BIZ_STRAT = STRAT;
  MM.BIZ_ROLES = { CEO: { ko: '대표 경영인', d: '일상 경영을 맡길 수 있다. 역량이 낮으면 맡긴 일의 판단이 흔들린다' }, CTO: { ko: '기술 총괄', d: '개발 속도를 올리고 결과의 편차를 줄인다' }, CMO: { ko: '마케팅 총괄', d: '같은 광고비로 브랜드와 인지도를 더 쌓는다' }, COO: { ko: '운영 총괄', d: '제조원가와 설비 투자비를 낮춘다' }, CFO: { ko: '재무 총괄', d: '운영비와 대출 금리를 낮추고 투자 유치 가치를 높인다' }, CIO: { ko: '투자 총괄', d: '회사의 여유 현금을 굴린다. 역량이 높으면 시장보다 조금 더 벌고, 낮으면 시장이 빠질 때 그대로 잃는다' }, RES: { ko: '수석 연구원', d: '개발 중인 제품을 맡아 속도와 완성도를 끌어올린다' } };
  ['RS2', 'RS3', 'RS4', 'RS5', 'RS6'].forEach(r => (MM.BIZ_ROLES[r] = { ko: '연구원', d: '수석 연구원과 함께 개발과 연구를 민다. 연구 프로젝트에 배치하면 그동안 제품 개발은 돕지 못한다', team: 1 }));
  MM.BIZ_TEAM = ['RES', 'RS2', 'RS3', 'RS4', 'RS5', 'RS6'];
  MM.teamCap = c => (MM.LABS && c.lab ? MM.LABS[c.lab.lv].team : 2);          // 연구 인력 정원(수석 포함). 연구시설이 커지면 늘어난다
  MM.BIZ_CORE = ['CTO', 'CMO', 'COO', 'CFO'];
  const SUR = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오'], GIV = ['도현', '서윤', '민재', '하린', '준우', '지안', '태경', '수아', '현서', '유진', '성민', '채원', '동욱', '예린'];
  const VCS = ['블루오션벤처스', '한강파트너스', '스톤브리지캐피탈', '알토스인베스트', '미래성장펀드', '코너스톤벤처'];

  /* 세계 상태: 산업별 제품 시장(모든 회사가 공유), 신규 상장 종목, 라이벌의 계좌 인출 기록, 연대기 */
  function world(P) { if (!P.world) P.world = { mk: {}, dyn: {}, wd: {}, chron: [], rv: {} }; if (!P.world.ov) P.world.ov = []; return P.world; }
  MM.world = world;
  function ensure(P) {
    if (!P.biz) P.biz = { cos: [], seq: 0, closed: [] }; const W = world(P);
    for (const c of P.biz.cos) { if (!c.owner) c.owner = 'me';
      if (c.hold) { if (!W.hk) W.hk = c.mkt; c.mkt = W.hk; continue; }
      if (c.kind === 'store') { if (!W.sk) W.sk = c.mkt; c.mkt = W.sk; continue; }   // 점포 법인: 제품 시장에 등록하지 않는다
      if (!W.mk[c.mk] && c.mkt) { const K = c.mkt; K.k = c.mk; if (K.m == null) { K.m = c.m; K.d0 = c.d0; K.h = c.mh || []; K.nseq = c.nseq || K.npc.length; K.nid = 0; } W.mk[c.mk] = K; }   // 이전 저장: 회사별 시장 → 공유 시장으로
      if (W.mk[c.mk]) c.mkt = W.mk[c.mk];
      if (c.listed && !W.dyn[c.tick]) { const px = c.listed.px || [c.listed.last]; W.dyn[c.tick] = { sym: c.tick, ko: c.name, cid: c.id, d0: c.listed.d, o: px.slice(), h: px.slice(), l: px.slice(), c: px.slice(), v: px.map(() => 0), last: c.listed.last }; delete c.listed.px; } }
    return P.biz;
  }
  MM.ensureBiz = ensure;
  const rival = (G, k) => G.M.rivals.find(r => r.k === k), navOf = r => (r.nav.length ? r.nav[r.nav.length - 1] : 1000);
  const extOf = (G, k) => { const W = world(G.P); W.ext = W.ext || {}; return W.ext[k] || (W.ext[k] = { name: k, kind: 'inst', cash: 0 }); };
  MM.extOwner = extOf;
  MM.rivalFin = (G, k) => { const r = rival(G, k); if (!r) return Math.max(0, extOf(G, k).cash); const W = world(G.P), raw = r.eq.length ? r.eq[r.eq.length - 1] : G.M.opt.cap; return raw - (W.wd[k] || 0) * navOf(r); };   // 사업에 넣은 돈을 뺀 금융자산
  const parOf = (G, c) => { const p = c.par ? ensure(G.P).cos.find(x => x.id === c.par) : null; return p && !p.dead ? p : null; };
  const ownerCash = (G, c) => { const p = parOf(G, c); return p ? Math.max(0, p.cash) : c.owner === 'me' ? MM.availCash(G.P, G.M) : Math.max(0, MM.rivalFin(G, c.owner)); };
  const pay = (G, owner, amt) => { if (owner === 'me') MM.flow(G.P, G.M, -amt); else if (!rival(G, owner)) extOf(G, owner).cash -= amt; else { const W = world(G.P); W.wd[owner] = (W.wd[owner] || 0) + amt / navOf(rival(G, owner)); } };   // 소유자 → 회사 (음수면 회사 → 소유자)
  /* 회사와 그 지배주주 사이의 돈. 자회사면 모회사 장부로 간다: 출자는 투자자산으로 쌓이고, 받는 돈은 이익잉여금이 된다 */
  const payOwner = (G, c, amt) => { const p = parOf(G, c); if (!p) return pay(G, c.owner, amt); p.cash -= amt; if (amt > 0) { p.invst = (p.invst || 0) + amt; c.basis = (c.basis || 0) + amt; } else p.retained -= amt; };
  MM.bizPayOwner = payOwner; MM.bizPay = pay; MM.bizParent = parOf;
  /* 자회사를 둘 수 있는 회사: 내가 직접 가진 회사, 그리고 지주회사 바로 아래 회사(지주회사 → 자회사 → 손자회사까지) */
  const canPar = (P, x) => { if (x.kind === 'store') return false; if (!x.par) return true; const p = ensure(P).cos.find(y => y.id === x.par); return !!(p && !p.dead && p.hold); };
  MM.grpCanParent = canPar;
  const storeK = G => { const W = world(G.P); return W.sk || (W.sk = { k: 'store', d0: G.P.sb ? G.P.sb.d0 : G.M.day, m: 0, T: 50, size: 0, pref: 1, npc: [], used: [], h: [], nseq: 0, nid: 0, mat: 1, dm: 1 }); };   // 결산일을 점포 엔진의 월 주기(P.sb.d0)에 맞춘다
  MM.bizStoreK = storeK;
  const holdK = G => { const W = world(G.P); return W.hk || (W.hk = { k: 'hold', d0: G.M.day, m: 0, T: 50, size: 0, pref: 1, npc: [], used: [], h: [], nseq: 0, nid: 0, mat: 1, dm: 1 }); };
  const emit = (G, c, type, data) => { const W = MM.world(G.P); (W.wev = W.wev || []).push(Object.assign({ cid: c.id, owner: c.owner, type, d: G.M.day }, data || {})); };   // 저장에 포함된다 — 행동 직후 저장해도 사건이 사라지지 않는다
  const lvOf = (P, c) => (c.owner === 'me' ? P.lv : 10), bev = (G, K, type, data) => (G.bev = G.bev || []).push(Object.assign({ type, mk: K.k }, data || {}));
  MM.bizEmit = emit;
  const FX0 = { over: 0, cost: 0, z: 0, yld: 0, rate: 0, brand: 0, lead: 0, nego: 0, res: 0 }, fxOf = c => c.fx || FX0;
  const eff = (c, role) => { const e = c.execs[role]; return e ? (role !== 'CEO' && c.fx ? e.ab * (1 + c.fx.lead) : e.ab) : 35; };   // CEO의 리더십은 다른 임원이 내는 성과를 끌어올린다
  MM.bizFx = fxOf;
  const TW = [1, 0.4, 0.25, 0.15, 0.15, 0.15], resEff = c => 35 + MM.BIZ_TEAM.map(r => c.execs[r]).filter(e => e && !e.proj).map(e => Math.max(0, e.ab - 35)).sort((x, y) => y - x).reduce((s, v, i) => s + v * TW[i], 0);   // 연구 인력의 힘: 가장 뛰어난 사람이 중심이고 나머지는 보탠다. 연구 프로젝트에 배치된 사람은 뺀다
  MM.resEff = resEff;       // 임원이 없으면 능력 35 수준으로 돌아간다
  const log = (c, d, t, m) => { c.log.push({ d, t, m }); if (c.log.length > 60) c.log.shift(); };
  const infl = c => c.mkt.pref / MK(c.mk).pref;
  const cmdF = (c, M) => { const mk = MK(c.mk); let f = 1; for (const s in mk.cmd || {}) f *= Math.pow(M.assets[s].last / c.cmd0[s], mk.cmd[s]); return clamp(f, 0.6, 2.2); };
  const active = c => c.prods.filter(p => p.alive);
  MM.bizUnitCost = function (c, M, p) { const mk = MK(c.mk), T = c.mkt.T, learn = clamp(Math.pow(1 + p.cum / (c.mkt.size / 12 / c.mkt.pref * 6), -0.07), 0.75, 1); return c.mkt.pref * mk.ucr * clamp(1 + 0.008 * (p.Q - T), 0.7, 1.6) * learn * (1.08 - eff(c, 'COO') / 500) * cmdF(c, M) * (MM.techFx ? 1 - MM.techFx(c).cost : 1) * (1 - fxOf(c).cost - (c.proc || 0)); };
  MM.bizM0 = c => (c.mkt.size / 12) * 0.015 * (0.5 + 5 * (c.fin.length ? c.fin[c.fin.length - 1].share : 0));     // 이만큼 쓰면 광고 효과가 절반 수준에 이른다
  const ttm = (c, k, n = 12, off = 0) => c.fin.slice(c.fin.length - n - off, c.fin.length - off).reduce((s, f) => s + f[k], 0);
  MM.bizTTM = ttm;

  /* 기업가치: 매출이 없으면 계획과 진척으로, 있으면 매출·이익 배수로. 금리가 오르면 배수가 내려간다 */
  MM.bizValue = function (P, M, c, forInvestor) { return c.dead ? 0 : Math.max(0, ownValue(P, M, c, forInvestor) + (MM.grpHold ? MM.grpHold(P, M, c) : 0)); };   // 자기 사업의 가치 + 가진 회사 지분의 가치
  const xsOf = c => { if (c.kind === 'store') return c.dead ? 0 : Math.max(0, c.cash + (c.lent || 0) - c.debt - (c.owed || 0)); if (c.hold || c.dead || !c.fin || c.fin.length < 6) return 0; const rev = ttm(c, 'rev'), ni = ttm(c, 'ni'); return Math.max(0, c.cash + (c.lent || 0) - Math.max(0, rev - ni) / 4 - c.debt - (c.owed || 0)); };
  MM.bizXs = xsOf;
  function ownValue(P, M, c, forInvestor) {
    if (c.dead) return 0; if (c.hold) return rnd(c.paidIn + c.retained - (c.invst || 0)); if (c.kind === 'store') return rnd(MM.sbCoValue ? MM.sbCoValue(P, M, c) : c.paidIn + c.retained);   // 점포 법인의 값은 점포 엔진 한 곳에서만 센다
    const eq = c.paidIn + c.retained - (c.invst || 0), mk = MK(c.mk), rev = ttm(c, 'rev'), ni = ttm(c, 'ni'), n = c.fin.length;
    const pv = MM.patValue && c.pats ? c.pats.reduce((s, p) => s + MM.patValue({ M, P }, c, p), 0) : 0;   // 제품 매출이 없는 회사는 특허가 곧 회사의 값이다
    if (rev < 2e8 || n < 6) { if (!forInvestor) return rnd(Math.max(eq, c.mark || 0, 0) + pv);        // 매출 전: 장부가 또는 마지막 투자 유치 가격
      const dev = c.dev ? c.dev.prog : 0, launched = active(c).length ? 0.6 : 0; return rnd(Math.max(eq, 0) + Math.min((3e8 + 3e7 * lvOf(P, c)) * (0.5 + dev + launched) * (1 + c.know) * Math.pow(mk.minCap / 3e7, 0.75), 20 * Math.max(eq, c.put || 0, 0)) + pv); }   // 계획만으로 받는 값은 창업자가 넣은 돈의 20배까지
    const p12 = n >= 24 ? ttm(c, 'rev', 12, 12) : 0, p6 = n >= 12 ? ttm(c, 'rev', 6, 6) : 0, gr = p12 > 0 ? clamp(rev / p12 - 1, -0.3, 1) : p6 > 0 ? clamp((ttm(c, 'rev', 6) / p6 - 1) * 0.8, -0.3, 1) : 0.4, rate = Math.pow(4.5 / (M.macro.r + 1.5), 0.35), fin = 1 + (eff(c, 'CFO') - 35) / 600;
    const sh = c.fin[n - 1].share, head = clamp(1 - 1.5 * sh, 0.25, 1), mg = c.mkt.ge != null ? c.mkt.ge : mk.g * (c.mkt.mat == null ? 1 : c.mkt.mat), g2 = 0.4 * gr * head + 0.6 * mg, e12 = n >= 24 ? 0.6 * ni + 0.4 * ttm(c, 'ni', 12, 12) : ni, psr = clamp(1.0 + 2 * g2, 0.7, 3) * Math.pow(mk.g / 0.08, 0.3), pe = clamp(9 + 20 * g2, 7, 24);
    const xs = xsOf(c);
    return rnd(Math.max(eq * 0.8, (0.5 * psr * rev + 0.5 * (e12 > 0 ? pe * e12 : 0.4 * psr * rev)) * rate * fin + xs));
  };
  MM.bizStake = c => c.own / c.shares;
  /* 지배주주 말고도 이름이 적힌 주주가 있다: 내가 개인으로 가진 소수 지분(by:'me'), 내 회사가 가진 지분(by:회사 id), 경영권을 넘긴 옛 창업자(rid) */
  const paySide = (G, c, total, tax) => { let me = 0; for (const i of c.inv) { if (i.by == null && i.rid == null) continue; const x = rnd((total * i.sh) / c.shares); if (!(x > 0)) continue; if (i.by === 'me') { const net = rnd(x * (tax || 1)); pay(G, 'me', -net); me += net; i.got = (i.got || 0) + net; } else if (i.by) { const h = ensure(G.P).cos.find(v => v.id === i.by); if (h && !h.dead) { h.cash += x; h.retained += x; h.dinAcc = (h.dinAcc || 0) + x; i.got = (i.got || 0) + x; } } else pay(G, i.rid, -x); } return me; };
  MM.bizPaySide = paySide;
  MM.bizMyValue = (P, M, c) => (c.dead ? 0 : c.listed ? c.own * c.listed.last : MM.bizStake(c) * MM.bizValue(P, M, c));

  /* ═════════ 창업 ═════════ */
  const SECMAP = { soft: 'TECH', game: 'TECH', food: 'CONSUMER', health: 'BIO', semi: 'SEMI', batt: 'INDUS' };
  function newNpc(K, R, name, strat, T) { const S = STRAT[strat], mk = MK(K.k); return { id: ++K.nseq, name, strat, Q: T + S.dq + R.n() * 3 * mk.hit, adj: 1, B: clamp(S.b + R.n() * 8, 10, 95), next: K.m + 4 + Math.floor(R.u() * S.hi), low: 0, sh0: 0, war: 0 }; }
  /* 산업별 시장은 한 번 만들어지면 모든 회사가 함께 쓴다. 경쟁사 일부는 MARKET에 상장된 실제 종목이다 */
  function market(G, k) {
    const { M, P } = G, W = world(P); if (W.mk[k]) return W.mk[k]; const mk = MK(k), R = MM.rng(h32(M.seed, k, 'mkt')), strs = ['premium', 'value', 'brand', 'fast'];
    const K = (W.mk[k] = { k, d0: M.day, m: 0, T: 50, size: mk.size * Math.pow(1 + mk.g, (M.day - M.start) / 252), pref: mk.pref, npc: [], used: [], h: [], nseq: 0, nid: M.nid || 0 });
    const listed = M.stocks.filter(s => M.assets[s].active && M.cos[s].sec === SECMAP[k]).sort(() => R.u() - 0.5).slice(0, k === 'game' ? 1 : 2), names = mk.npc.slice().sort(() => R.u() - 0.5);
    strs.forEach((st, i) => { const sym = listed[i], nm = sym ? M.assets[sym].ko : names.shift(), n = newNpc(K, R, nm, st, 50); if (sym) n.sym = sym; else K.used.push(nm); K.npc.push(n); });
    return K;
  }
  MM.bizMarket = market;
  MM.bizFound = function (G, o) {
    const { M, P } = G, B = ensure(P), hold = !!o.hold || o.mk === 'hold', mk = hold ? MM.BIZ_HOLD : MK(o.mk), cap = rnd(o.cap), owner = o.owner || 'me', me = owner === 'me', name = String(o.name || '').trim().slice(0, 14), tick = String(o.tick || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    if (!mk) return no('시장을 고르세요.'); if (!name) return no('회사 이름을 입력하세요.'); if (tick.length < 2 || M.assets[tick] || B.cos.some(x => x.tick === tick)) return no('티커는 영문·숫자 2~5자로, 기존 종목과 겹치지 않아야 합니다.');
    if (hold) { if (!me || o.par) return no('지주회사는 내가 직접 세우는 회사입니다 — 다른 회사 밑에 둘 수 없습니다.'); if (B.cos.some(x => !x.dead && x.owner === 'me' && x.hold)) return no('지주회사는 하나만 둘 수 있습니다.'); }
    const par = o.par ? B.cos.find(x => x.id === o.par && !x.dead && x.owner === owner && canPar(P, x)) : null; if (o.par && !par) return no('모회사를 찾을 수 없습니다 — 자회사의 자회사는 지주회사 아래에서만 둘 수 있습니다.'); if (me && B.cos.filter(x => !x.dead && x.owner === 'me').length >= (MM.grpMax ? MM.grpMax(P) : 10)) return no(`거느릴 수 있는 회사는 ${MM.grpMax ? MM.grpMax(P) : 10}개까지입니다${B.cos.some(x => !x.dead && x.owner === 'me' && x.hold) ? '' : ' — 지주회사를 세우면 20개로 늘어납니다'}.`); if (!hold && !par && B.cos.filter(x => !x.dead && x.owner === owner && !x.hold && !x.par && x.kind !== 'store').length >= (me ? 3 : 1)) return no('직접 운영할 수 있는 회사는 3개까지입니다. 지주회사나 다른 회사의 자회사로 세울 수 있습니다.'); if (me && !(cap >= mk.minCap)) return no(`이 시장의 최소 출자금은 ${big(mk.minCap)}원입니다.`); if (!(cap > 0) || cap > (par ? par.cash : ownerCash(G, { owner }))) return no(par ? '모회사의 현금이 부족합니다.' : '투자 계좌의 주문 가능 현금이 부족합니다.');
    if (par) { par.cash -= cap; par.invst = (par.invst || 0) + cap; } else pay(G, owner, cap); const id = ++B.seq, K = hold ? holdK(G) : market(G, mk.k), R = MM.rng(h32(M.seed, id, 'found'));
    const c = { id, owner, name, tick, mk: mk.k, d0: M.day, m: 0, cash: cap, ppe: 0, debt: 0, paidIn: cap, retained: 0, lossCF: 0, shares: 1e6, own: 1e6, inv: [], pub: 0, listed: null, ipo: null, B: 0, mktg: 0, cap: 0, capQ: [], prods: [], pseq: 0, dev: null, know: 0, execs: { CEO: null, CTO: null, CMO: null, COO: null, CFO: null, RES: null }, cands: [], cseq: 0, fin: [], log: [], neg: 0, dead: 0, put: cap, got: 0, lastRound: -99, lastDiv: -99, cmd0: {}, st: { launched: 0, profitQ: 0 }, mkt: K };
    if (par) { c.par = par.id; c.basis = cap; } if (hold) c.hold = 1; for (const s in mk.cmd || {}) c.cmd0[s] = M.assets[s].last; if (!hold) refreshCands(c, M, R);
    B.cos.push(c); log(c, M.day, 'gold', hold ? `${name} 설립 — 자본금 ${big(cap)}원, 지주회사` : `${name} 설립 — 자본금 ${big(cap)}원, ${mk.ko} 시장`); const out = []; if (me) MM.grant(G, 'found', out); emit(G, c, 'found', { cap });
    return { ok: true, msg: `${MM.jo(name, '을', '를')} 설립했습니다`, c, out };
  };
  function refreshCands(c, M, R) {
    const mk = MK(c.mk), sc = clamp(Math.pow(mk.over / 1200e4, 0.5), 0.55, 2.2); c.cands = ['CEO', 'CTO', 'CMO', 'COO', 'CFO', 'RES'].map(role => { const ab = rnd(clamp(58 + R.n() * 14, 38, 96)); return { id: ++c.cseq, role, name: R.pick(SUR) + R.pick(GIV), age: 31 + Math.floor(R.u() * 22), ab, sal: rnd(((2600e4 + ab * ab * 1.1e4) * sc) / 1e5) * 1e5, trait: R.pick(['loyal', 'loyal', 'ambi', 'merc']) }; });
  }

  /* ═════════ 월간 진행 ═════════ */
  const firms = (P, k) => P.biz.cos.filter(c => c.mk === k && !c.dead);
  /* 매력도 → 점유율 → 판매량. 한 시장의 모든 회사와 경쟁사를 함께 계산하므로 점유율 합은 항상 1 */
  function allot(P, K, U, over) {
    const mk = MK(K.k), T = K.T, pref = K.pref, A = (Q, B, Pr, reach) => reach * Math.exp(mk.w.q * (Q - T) / 10 + mk.w.b * Math.log(1 + B / 20) - mk.w.p * 4 * Math.log(Pr / pref));
    const an = K.npc.map(n => A(n.Q, n.B, pref * STRAT[n.strat].p * n.adj * (n.war > 0 ? 0.9 : 1), 1)), cs = firms(P, K.k), ps = []; cs.forEach(c => active(c).forEach(p => ps.push({ c, p, a: A(p.Q, c.B, over && over.p === p ? over.price : p.price, p.reach) })));
    const tot = an.reduce((s, x) => s + x, 0) + ps.reduce((s, x) => s + x.a, 0); let un = an.map(a => (tot > 0 ? (a / tot) * U : 0)); ps.forEach(x => (x.u = tot > 0 ? (x.a / tot) * U : 0)); let spill = 0;
    for (const c of cs) { const mine = ps.filter(x => x.c === c), want = mine.reduce((s, x) => s + x.u, 0); c._want = want; c._lost = 0; if (want > c.cap) { const k = want > 0 ? c.cap / want : 0; mine.forEach(x => (x.u *= k)); spill += want - c.cap; c._lost = (want - c.cap) / want; } }
    const tn = un.reduce((s, x) => s + x, 0); if (spill > 0 && tn > 0) un = un.map(x => x + (spill * x) / tn);        // 설비가 모자라 못 판 수요는 경쟁사가 가져간다
    return { un, ps, totU: un.reduce((s, x) => s + x, 0) + ps.reduce((s, x) => s + x.u, 0) };
  }
  const LINK = { new_tech: ['Q', 4, '기술 발표로 제품 경쟁력이 올랐습니다'], contract: ['B', 6, '대형 계약으로 브랜드가 올랐습니다'], fraud: ['B', -15, '회계 의혹으로 브랜드가 흔들립니다'], cyber: ['B', -8, '보안 사고로 브랜드가 깎였습니다'], short_report: ['B', -5, '공매도 보고서로 평판이 흔들립니다'] };
  /* 역방향 연결: 이 시장에서 플레이어·라이벌 회사가 차지한 몫만큼, 같은 시장의 상장 경쟁사 매출이 줄어든다.
     상장사 매출에서 이 시장이 차지하는 비중은 40%(두 시장에 걸쳐 있으면 25%씩)로 본다. 0.5% 넘게 달라질 때만 기록하고, 25거래일 뒤에 반영된다 */
  const LINK_LAG = 25, LINK_EXP = n => (n > 1 ? 0.25 : 0.4);
  /* 상장사 매출 배수의 목표값 = (신생 기업에 내준 몫) × (기술 변화로 달라진 업종 전망) */
  const linkV = (W, sym) => { const r = (W.cp || {})[sym], ks = r ? Object.keys(r.mk) : [], e = LINK_EXP(ks.length); return +((1 - ks.reduce((s, k) => s + e * r.mk[k], 0)) * ((W.tf || {})[sym] || 1)).toFixed(4); };
  MM.linkPush = function (G, sym) { const { M, P } = G; if (!M.v2 || !M.opt.ov) return; const W = world(P), cp = W.cp || (W.cp = {}), r = cp[sym] || (cp[sym] = { mk: {}, v: 1 }), v = linkV(W, sym); if (v === r.v) return; r.v = v; W.ov.push({ d: M.day + LINK_LAG, sym, v, q: 1 }); };
  function linkLog(G, K, S) {
    const { M, P } = G; if (!M.v2 || !M.opt.ov) return; const W = world(P), cp = W.cp || (W.cp = {});
    for (const n of K.npc) { if (!n.sym || !M.assets[n.sym] || !M.assets[n.sym].active) continue; const r = cp[n.sym] || (cp[n.sym] = { mk: {}, v: 1 }); r.mk[K.k] = +S.toFixed(4);
      const v = linkV(W, n.sym); if (Math.abs(v - r.v) < 0.005) continue;
      r.v = v; W.ov.push({ d: M.day + LINK_LAG, sym: n.sym, v, mk: MK(K.k).ko, s: +S.toFixed(4) }); } }
  MM.linkOf = function (G, sym) { const W = world(G.P), r = (W.cp || {})[sym], co = G.M.cos[sym]; if (!G.M.v2 || !co) return null; const pend = W.ov.filter(e => e.sym === sym && e.d > G.M.day).pop() || null; return { comp: co.comp, mk: r ? Object.keys(r.mk).map(k => ({ k, ko: MK(k).ko, s: r.mk[k] })) : [], target: r ? r.v : 1, tf: (W.tf || {})[sym] || 1, pend, exp: r ? LINK_EXP(Object.keys(r.mk).length) : 0.4 }; };
  function marketTick(G, K, out) {
    const { M, P } = G, mk = MK(K.k), mc = M.macro, d = M.day, cs = firms(P, K.k); K.m++; const R = MM.rng(h32(M.seed, K.k, K.m, 'mkt')), say = (t, m, pause) => cs.forEach(c => { log(c, d, t, m); if (c.owner === 'me') out.push({ t, k: 'biz', bid: c.id, m: `[${c.name}] ${m}`, pause: pause ? 1 : 0 }); });
    const RU = MM.bizRules(P); if (K.mat == null) K.mat = 1; K.mat += (0.5 - K.mat) / 180;                // 시장은 성숙할수록 느리게 자란다. 혁신 제품이 나오면 다시 넓어진다
    /* 시장 포화: 어떤 산업도 경제 전체보다 영원히 빨리 자랄 수는 없다. 물가·경제 성장을 뺀 실질 규모가 출발점의 CAP배에 가까워질수록 성장률이 경제 성장률(물가 + 1.5%)로 수렴한다 */
    const g0 = mk.g * K.mat * RU.mg, yrs = Math.max(0, (M.day - M.start) / 252), ratio = K.size / (mk.size * (K.pref / mk.pref) * Math.pow(1.02, yrs)), fl = Math.min(g0, clamp(mc.pi, 0, 8) / 100 + 0.015), ge = fl + (g0 - fl) / (1 + Math.pow(ratio / (6 + 40 * mk.g), 2)); K.ge = ge; K.sat = ratio;
    K.T += mk.tech / 12; K.size *= Math.pow(1 + ge, 1 / 12); K.pref *= 1 + clamp(mc.pi, 0, 8) / 100 / 12; const dm = clamp(1 + mk.cyc * mc.y * 0.05 * (mc.y < 0 ? RU.rec : 1), 0.6, 1.3), U = (K.size / 12 / K.pref) * dm; K.dm = dm;
    // 상장 경쟁사: MARKET에서 일어난 일이 제품 시장으로 넘어온다
    for (const n of K.npc.filter(x => x.sym)) { const a = M.assets[n.sym]; if (!a.active) { K.npc = K.npc.filter(x => x !== n); say('ok', `${MM.jo(n.name, '이', '가')} 상장폐지되어 시장에서 사라졌습니다`); continue; } }
    for (const nw of M.news) { if (nw.id <= K.nid) continue; const L = LINK[nw.k], n = L && !nw.sign && K.npc.find(x => x.sym && nw.syms[0] === x.sym); if (n) { if (L[0] === 'Q') n.Q += L[1]; else n.B = clamp(n.B + L[1], 5, 98); if (L[1] < 0) bev(G, K, 'npcissue', { name: n.name }); else if (L[0] === 'Q') bev(G, K, 'npclaunch', { name: n.name }); say('', `경쟁사 ${n.name}: ${L[2]}`); } } K.nid = M.nid || K.nid;
    const ex = K.npc.find(n => n.low >= 12 && !n.sym); if (ex && K.npc.length > 3) { K.npc = K.npc.filter(n => n !== ex); say('ok', `경쟁사 ${ex.name} 시장 철수`); }
    for (const n of K.npc) { const S = STRAT[n.strat]; n.B = clamp(n.B + (S.b - n.B) * 0.05 + R.n() * 1.2, 5, 98); if (n.war > 0) n.war--;
      if (K.m >= n.next) { const q0 = n.Q; n.Q = K.T + S.dq + R.n() * 3 * mk.hit; n.next = K.m + S.lo + Math.floor(R.u() * (S.hi - S.lo)); if (n.Q - K.T >= 8) K.mat = Math.min(1.25, K.mat + 0.05); if (n.Q - q0 > 6) bev(G, K, 'npclaunch', { name: n.name }); if (n.Q - q0 > 6) cs.forEach(c => log(c, d, '', `경쟁사 ${n.name} 신제품 출시 — 품질이 크게 올랐습니다`)); } }
    if (K.npc.length < 5 - Math.min(2, cs.filter(c => c.owner !== 'me').length) && R.chance(((K.npc.length < 3 ? 0.12 : 0.025) + ((K.top || 0) >= 0.2 ? 0.04 : 0)) * RU.comp)) { const nm = mk.npc.find(x => !K.used.includes(x)); if (nm) { K.used.push(nm); const n = newNpc(K, R, nm, R.pick(Object.keys(STRAT)), K.T); n.next = K.m + 18; K.npc.push(n); say('', `새 경쟁사 ${nm} 진입 (${STRAT[n.strat].ko} 전략)`); } }
    // 회사: 설비 완공·브랜드·유통
    for (const c of cs) { const done = c.capQ.filter(q => q.m <= c.m + 1); if (done.length) { const u = done.reduce((s, q) => s + q.u, 0); c.cap += u; c.capQ = c.capQ.filter(q => q.m > c.m + 1); log(c, d, 'ok', `증설 완료 — 생산능력 +${won(u)} ${mk.unit}/월`); }
      const cmo = (0.8 + eff(c, 'CMO') / 175) * (1 + fxOf(c).brand), m0 = MM.bizM0(c), mx = c.mktg / (c.mktg + m0); c.B = clamp(c.B * 0.95 + 5 * mx * cmo, 0, 100); for (const p of active(c)) { const rq = p.Q - K.T, wom = 0.002 * clamp(rq + 2, 0, 10), churn = 0.02 + 0.002 * Math.max(0, -rq - 5); p.reach = clamp(p.reach + (1 - p.reach) * (wom + 0.1 * mx * cmo) - p.reach * churn, 0.02, 1); p.age++; } }   // 인지도는 쌓아 두는 재산이 아니다: 좋은 제품은 입소문으로 퍼지고, 나머지는 마케팅으로 사야 하며, 손을 놓으면 매달 2%씩 잊힌다
    // 판매
    const al = allot(P, K, U), row = { m: K.m, me: 0 };
    K.npc.forEach((n, i) => { n.share = al.totU > 0 ? al.un[i] / al.totU : 0; n.low = n.share < 0.02 ? n.low + 1 : 0; row[n.id] = n.share; });
    for (const c of cs) { c._res = { rev: 0, cogs: 0, units: 0, share: 0 }; c.lost = c._lost || 0; }
    for (const x of al.ps) { const { c, p } = x, u = Math.floor(x.u), uc = MM.bizUnitCost(c, M, p); p.units = u; p.rev = rnd(u * p.price); p.cost = rnd(u * uc); p.uc = uc; p.share = al.totU > 0 ? x.u / al.totU : 0; p.cum += u; p.hist.push(p.rev); if (p.hist.length > 36) p.hist.shift();
      const h = p.hist, pk = Math.max(...h), rq = p.Q - K.T; p.st = p.reach < 0.5 && p.age < 10 ? '출시' : rq < -12 || (h.length > 8 && p.rev < pk * 0.6) ? '쇠퇴' : h.length > 5 && p.rev > h[h.length - 5] * 1.08 ? '성장' : '성숙';
      c._res.rev += p.rev; c._res.cogs += p.cost; c._res.units += u; c._res.share += p.share; }
    for (const c of cs) { if (c.owner === 'me') row.me += c._res.share; else row['c' + c.id] = c._res.share; } K.h.push(row); if (K.h.length > 60) K.h.shift();
    linkLog(G, K, cs.reduce((s, c) => s + c._res.share, 0));
    // 경쟁사의 대응
    const topC = cs.slice().sort((a, b) => b._res.share - a._res.share)[0], topS = topC ? topC._res.share : 0;
    if (K.m % 3 === 0) { for (const n of K.npc) { if (n.sh0 > 0) { const ch = n.share / n.sh0 - 1; if (ch < -0.2) n.adj = Math.max(0.7, n.adj * 0.96); else if (ch > 0.2) n.adj = Math.min(1.12, n.adj * 1.02); } n.sh0 = n.share; }
      if (topS >= 0.3) { for (const n of K.npc) { n.adj = Math.max(0.7, n.adj * 0.95); n.next = Math.max(K.m + 1, n.next - 3); } if (K.m - (K.lastHit || -99) >= 12) { K.lastHit = K.m; say('bad', `${topC.name}의 점유율이 ${(topS * 100).toFixed(0)}% — 경쟁사들이 가격을 내리고 신제품을 앞당기며 반격합니다`); } } }
    const val = K.npc.find(n => n.strat === 'value' && n.war === 0); K.top = topS; if (val && topS >= 0.22 && R.chance(0.1 * RU.comp)) { val.war = 6; bev(G, K, 'war', { name: val.name }); say('bad', `${MM.jo(val.name, '이', '가')} 가격을 10% 내리며 공세를 시작했습니다 (6개월)`); }
    for (const c of cs) companyMonth(G, c, K, out);
  }
  /* 회생 절차: 밀린 대금과 차입금의 40%를 채권단이 주식으로 바꾸고, 운영자금을 빌려준다. 창업자 지분은 크게 줄어든다 */
  function rehabStart(G, c, push) {
    const { M, P } = G, mk = MK(c.mk), short = -c.cash, cut = rnd(c.debt * 0.4), burn = c.fin.length >= 3 ? Math.max(0, -(ttm(c, 'ni', 3) + ttm(c, 'dep', 3)) / 3) : 0, dip = rnd(Math.max(mk.over * infl(c) * 4, short * 0.5, burn * 4)), conv = short + cut, V = Math.max(MM.bizValue(P, M, c), conv * 0.5), f = clamp(conv / (conv + V), 0.25, 0.75), n = Math.floor((c.shares * f) / (1 - f));
    c.debt = c.debt - cut + dip; c.cash = dip; c.paidIn += conv; c.shares += n; c.inv.push({ name: '채권단', sh: n, d: M.day, amt: conv, kind: 'swap' }); c.mktg = rnd(c.mktg * 0.5); if (c.dev && c.dev.st === 'run') c.dev.budget = rnd(c.dev.budget * 0.6);
    c.B = Math.max(0, c.B - 8); c.neg = 0; c.rehabN = (c.rehabN || 0) + 1; c.rehab = { m: c.m, until: c.m + 12, ok: 0 }; c.lean = Math.max(c.lean || 0, c.m + 12);
    push('bad', `회생 절차 개시 — 채권단이 ${big(conv)}원을 주식으로 바꾸고 운영자금 ${big(dip)}원을 빌려줬습니다. 창업자 지분 ${(MM.bizStake(c) * 100).toFixed(1)}%. 1년 동안 이자가 유예됩니다 — 그 안에 영업 현금흐름을 흑자로 돌려야 합니다.`, 1); emit(G, c, 'rehab', { conv });
  }
  function companyMonth(G, c, K, out) {
    const { M, P } = G, mk = MK(c.mk), mc = M.macro, d = M.day, me = c.owner === 'me'; c.m++; const R = MM.rng(h32(M.seed, c.id, c.m, 'biz')), push = (t, m, pause) => { log(c, d, t, m); if (me) out.push({ t, k: 'biz', bid: c.id, m: `[${c.name}] ${m}`, pause: pause ? 1 : 0 }); };
    const { rev, cogs, units, share } = c._res, ps = active(c);
    let rd = 0; const D = c.dev;
    if (D && D.st === 'run') { rd = Math.min(D.budget, Math.max(0, c.cash)); const b0 = mk.devBase / mk.devMon, cto = (0.8 + eff(c, 'CTO') / 180) * (1 + Math.max(0, resEff(c) - 35) / 300), step = (b0 * Math.pow(rd / b0, 0.7) * cto * (c.lean > c.m ? 0.85 : 1)) / D.need; D.spent += rd; D.months++;
      if (rd < D.budget * 0.5) log(c, d, 'bad', '현금이 부족해 개발이 늦어지고 있습니다'); if (R.chance(D.risk === 'bold' ? 0.09 : 0.05) && D.prog > 0.15 && D.prog < 0.9) { D.prog = Math.max(0, D.prog - 0.08); D.delays++; push('bad', `「${D.name}」 개발 차질 — 일정이 밀렸습니다`); }
      D.prog = Math.min(1, D.prog + step); if (D.prog >= 0.5 && D.sig == null) { D.sig = R.chance(0.7) ? Math.sign(D.z) || 1 : -(Math.sign(D.z) || 1); log(c, d, '', `「${D.name}」 중간 평가: ${D.sig > 0 ? '기대 이상일 조짐' : '기대에 못 미칠 조짐'} (틀릴 수 있음)`); }
      if (D.prog >= 1) { D.st = 'done'; D.Q = D.target + D.z; D.res = D.z >= 5 ? '대성공' : D.z >= -2 ? '성공' : D.z >= -7 ? '기대 이하' : '실패'; c.know = Math.min(0.35, c.know + (D.res === '실패' ? 0.08 : 0.06)); emit(G, c, 'dev', { name: D.name, res: D.res, q: D.Q - K.T }); push(D.z >= -2 ? 'gold' : 'bad', `「${D.name}」 개발 완료 — ${D.res} (품질 ${D.Q.toFixed(0)}, 현재 시장 기술 수준 ${K.T.toFixed(0)})`, 1); } }
    const RU = MM.bizRules(P), sc = scaleOf(c), fo = 1 - (eff(c, 'CFO') - 35) / 400, org = 0.08 + 0.04 * sc * RU.org * (1.2 - eff(c, 'COO') / 175), sga = rnd(rev * mk.sga * (1 - 0.08 * Math.min(1, share / 0.25))), sal = rnd(Object.values(c.execs).reduce((s, e) => s + (e ? e.sal : 0), 0) / 12), over = rnd((mk.over * infl(c) * (c.st.launched ? 1 + 0.15 * Math.max(0, ps.length - 1) : 0.35) + c.ppe * 0.004 + Math.max(rev - cogs, rev * 0.3) / 0.85 * org) * fo * (c.lean > c.m ? 0.75 : 1) * (1 - fxOf(c).over)), mktg = Math.min(c.mktg, Math.max(0, c.cash)), dep = Math.min(c.ppe, rnd(c.ppe / mk.dep * 1.6)), rate = Math.max(1, mc.r + 3.5 - (eff(c, 'CFO') - 35) / 60 - Math.min(1.5, 0.4 * sc) - fxOf(c).rate) / 100, int = (c.rehab && !c.rehab.ok && c.m < c.rehab.until ? 0 : rnd(c.debt * rate / 12)) + (MM.grpIcPay ? MM.grpIcPay(G, c) : 0);          // 회생 절차 첫 1년은 은행 이자 유예. 계열사에서 빌린 돈의 이자는 그대로 낸다
    const cio = c.execs.CIO; let fi = 0; if (cio && c.fin.length) { const idle = Math.max(0, c.cash - 3 * (sal + over + mktg + rd)), ix = M.idx.ALL.c, ir = ix[d] / ix[Math.max(0, d - 21)] - 1; fi = rnd(idle * ((mc.r / 100 / 12) * 0.9 + 0.15 * ir + (((cio.ab - 55) / 100) * 0.04) / 12)); }
    else if (fxOf(c).yld > 0 && c.fin.length) fi = rnd(Math.max(0, c.cash - 3 * (sal + over + mktg + rd)) * (mc.r / 100 / 12) * fxOf(c).yld);   // 재무에 밝은 경영진은 쉬는 현금을 예금에 넣어 둔다
    const rdx = c.rdx || 0; c.rdx = 0; rd += rdx; const oth = (c.oth || 0) + fi; c.oth = 0; c.fi = fi;
    const one = c.oneoff || 0; c.oneoff = 0; const pre = rev - cogs - sga - mktg - rd - sal - over - dep - int - one + oth; let tax = 0;
    if (pre > 0) { const use = Math.min(c.lossCF, pre); c.lossCF -= use; tax = rnd((pre - use) * 0.22); } else c.lossCF += -pre;
    const ni = pre - tax; c.cash += ni + dep; c.ppe -= dep; c.retained += ni;
    c.fin.push({ m: c.m, d, rev, cogs, sga, mktg, rd, sal, over, dep, int, one, oth, tax, ni, cash: c.cash, ppe: c.ppe, debt: c.debt, eq: c.paidIn + c.retained, units, share, cap: c.cap, size: rnd(K.size * (K.dm || 1) / 12), din: c.dinAcc || 0, icx: c.icxAcc || 0, ici: c.iciAcc || 0 }); c.dinAcc = 0; c.icxAcc = 0; c.iciAcc = 0; if (c.fin.length > 132) c.fin.shift();
    if (c.cash < 0) { c.neg++; if (c.neg >= RU.grace) {
        if ((c.rehabN || 0) < RU.rehab && ttm(c, 'rev') >= 12 * mk.over * infl(c)) { rehabStart(G, c, push); }       // 매출이 살아 있는 회사는 회생 기회를 얻는다
        else { c.dead = d; c.deadWhy = c.rehab ? '회생 실패' : '현금 고갈'; push('bad', `${RU.grace}개월 연속 현금이 바닥나 회사가 ${c.rehab ? '청산' : '부도 처리'}됐습니다. 출자금은 회수할 수 없습니다.`, 1); P.biz.closed.push({ name: c.name, owner: c.owner, d, how: c.rehab ? '회생 실패' : '부도', put: c.put, got: c.got || 0 }); emit(G, c, 'bust'); return; } }
      else push('bad', `현금이 마이너스입니다 (${c.neg}/${RU.grace}개월). 추가 출자, 대출, 투자 유치, 구조조정 중 하나가 필요합니다.`, 1); }
    else { c.neg = 0; const burn = -(ttm(c, 'ni', 3) + ttm(c, 'dep', 3)) / 3; if (burn > 0 && c.cash / burn < 4 && c.m % 3 === 0) push('bad', `현금이 약 ${(c.cash / burn).toFixed(1)}개월 치 남았습니다`, 1); }
    if (c.rehab && !c.rehab.ok && c.m >= c.rehab.until && c.cash > 0 && ttm(c, 'ni', 6) + ttm(c, 'dep', 6) > 0) { c.rehab.ok = c.m; push('gold', '회생 절차 졸업 — 최근 여섯 달 영업에서 현금을 벌었습니다', 1); emit(G, c, 'rehabok'); if (me) MM.grant(G, 'rehab1', out); }
    if (c.m % 3 === 0) {
      for (const role in c.execs) { const e = c.execs[role]; if (!e) continue; if (e.ask) { c.execs[role] = null; emit(G, c, 'exec', { name: e.name, role: MM.BIZ_ROLES[role].ko }); push('bad', `${MM.BIZ_ROLES[role].ko} ${e.name} 퇴사 — 연봉 요구가 받아들여지지 않았습니다`); if (e.trait === 'ambi' && K.npc.length < 6) { const n = newNpc(K, R, e.name + '랩', 'fast', K.T); n.Q = K.T + e.ab / 14; K.npc.push(n); push('bad', `${MM.jo(e.name, '이', '가')} 경쟁사 ${n.name}을 세웠습니다`); } continue; }
        e.q++; if (!e.tid && e.trait !== 'loyal' && e.q >= 4 && R.chance(e.trait === 'merc' ? 0.16 : 0.08)) { e.ask = rnd((e.sal * (1.15 + R.u() * 0.12)) / 1e5) * 1e5; bev(G, K, 'ask', { cid: c.id, role }); push('', `${MM.BIZ_ROLES[role].ko} ${MM.jo(e.name, '이', '가')} 연봉 ${big(e.ask)}원을 요구합니다. 다음 분기까지 답하지 않으면 떠납니다.`, 1); } }
      refreshCands(c, M, R); const q = ttm(c, 'ni', 3); if (q > 0 && !c.st.profitQ) { c.st.profitQ = 1; push('gold', '첫 분기 흑자를 냈습니다'); if (me) MM.grant(G, 'profit1', out); emit(G, c, 'profit1'); }
    }
    if (c.ipo && c.ipo.st === 'prep' && c.m >= c.ipo.due) { c.ipo.st = 'book'; push('gold', '상장 준비가 끝났습니다. 공모가를 정해 수요예측을 진행하세요.', 1); }
  }
  /* 지주회사의 월 결산. 나가는 돈은 임원 급여·관리비·이자, 들어오는 돈은 자금 운용 수익. 자회사 배당은 손익을 거치지 않고 이익잉여금으로 바로 들어온다 */
  function holdMonth(G, c, out) {
    const { M, P } = G, mc = M.macro, d = M.day; c.m++; const push = (t, m, pause) => { log(c, d, t, m); out.push({ t, k: 'biz', bid: c.id, m: `[${c.name}] ${m}`, pause: pause ? 1 : 0 }); };
    const RU = MM.bizRules(P), nsub = P.biz.cos.filter(x => !x.dead && x.par === c.id).length, sal = rnd(Object.values(c.execs).reduce((s, e) => s + (e ? e.sal : 0), 0) / 12), over = rnd(MM.BIZ_HOLD.over * infl(c) * (1 + 0.2 * nsub) * (1 - (eff(c, 'CFO') - 35) / 400) * (1 - fxOf(c).over)), hv = MM.grpHold ? MM.grpHold(P, M, c) : 0, over45 = c.debt > 0 && c.debt > hv * 0.45, int = rnd((c.debt * (Math.max(1, mc.r + 3.5 - (eff(c, 'CFO') - 35) / 60) + (over45 ? 3 : 0))) / 100 / 12) + (MM.grpIcPay ? MM.grpIcPay(G, c) : 0); c.hv = rnd(hv);   // 지분 담보 대출: 담보 가치의 45%를 넘으면 가산금리
    const cio = c.execs.CIO; let fi = 0; if (cio && c.fin.length) { const idle = Math.max(0, c.cash - 3 * (sal + over)), ix = M.idx.ALL.c, ir = ix[d] / ix[Math.max(0, d - 21)] - 1; fi = rnd(idle * ((mc.r / 100 / 12) * 0.9 + 0.15 * ir + (((cio.ab - 55) / 100) * 0.04) / 12)); } else if (fxOf(c).yld > 0 && c.fin.length) fi = rnd(Math.max(0, c.cash - 3 * (sal + over)) * (mc.r / 100 / 12) * fxOf(c).yld);
    const oth = (c.oth || 0) + fi; c.oth = 0; c.fi = fi; c.rdx = 0; const one = c.oneoff || 0; c.oneoff = 0; const pre = oth - sal - over - int - one; let tax = 0;
    if (pre > 0) { const use = Math.min(c.lossCF, pre); c.lossCF -= use; tax = rnd((pre - use) * 0.22); } else c.lossCF += -pre;
    const ni = pre - tax; c.cash += ni; c.retained += ni;
    c.fin.push({ m: c.m, d, rev: 0, cogs: 0, sga: 0, mktg: 0, rd: 0, sal, over, dep: 0, int, one, oth, tax, ni, cash: c.cash, ppe: 0, debt: c.debt, eq: c.paidIn + c.retained, units: 0, share: 0, cap: 0, size: 0, din: c.dinAcc || 0, icx: c.icxAcc || 0, ici: c.iciAcc || 0 }); c.dinAcc = 0; c.icxAcc = 0; c.iciAcc = 0; if (c.fin.length > 132) c.fin.shift();
    if (over45 && c.m % 3 === 0) push('bad', `담보로 잡힌 지분 가치가 떨어졌습니다 — 차입금 ${big(c.debt)}원이 지분 가치 ${big(hv)}원의 45%를 넘어 가산금리 3%p가 붙습니다. 일부를 갚으세요.`, 1);
    if (c.cash < 0) { c.neg++; const lim = RU.grace + 3; if (c.neg >= lim) { if (c.debt > 0 && MM.grpSeize) { MM.grpSeize(G, c, out); return; } c.dead = d; c.deadWhy = '현금 고갈'; push('bad', '지주회사의 현금이 바닥나 해산됐습니다. 거느리던 회사는 내가 직접 보유합니다.', 1); P.biz.closed.push({ name: c.name, owner: c.owner, d, how: '해산', put: c.put, got: c.got || 0 }); emit(G, c, 'bust'); return; }
      push('bad', `현금이 마이너스입니다 (${c.neg}/${lim}개월). 자회사 배당을 올려 받거나 추가 출자가 필요합니다.`, 1); } else c.neg = 0;
  }
  /* 점포 법인의 월 결산(8.6). 점포 엔진이 지난달 번 돈(c.sbAcc.net)은 그때 이미 현금과 이익잉여금에 들어왔다.
     여기서는 본사 비용(임원 급여 · 관리비 · 감가상각 · 이자)과 법인세를 떼고 손익 행을 남긴다. 점포 엔진의 결산이 없던 달에는 돌지 않는다 */
  function storeMonth(G, c, out) {
    const A = c.sbAcc; if (!A) return; c.sbAcc = null; const { M, P } = G, mc = M.macro, d = M.day, me = c.owner === 'me'; c.m++; const push = (t, m, pause) => { log(c, d, t, m); if (me) out.push({ t, k: 'biz', bid: c.id, m: `[${c.name}] ${m}`, pause: pause ? 1 : 0 }); };
    const RU = MM.bizRules(P), sal = rnd(Object.values(c.execs).reduce((s, e) => s + (e ? e.sal : 0), 0) / 12), over = rnd(MM.BIZ_STORE.over * infl(c) * (1 - (eff(c, 'CFO') - 35) / 400) * (1 - fxOf(c).over)), dep = Math.min(c.ppe, rnd(c.ppe / MM.BIZ_STORE.dep)), int = rnd((c.debt * Math.max(1, mc.r + 3.5 - (eff(c, 'CFO') - 35) / 60 - fxOf(c).rate)) / 100 / 12) + (MM.grpIcPay ? MM.grpIcPay(G, c) : 0);
    const cio = c.execs.CIO, idle = Math.max(0, c.cash - 3 * (sal + over)); let fi = 0; if (cio && c.fin.length) { const ix = M.idx.ALL.c, ir = ix[d] / ix[Math.max(0, d - 21)] - 1; fi = rnd(idle * ((mc.r / 100 / 12) * 0.9 + 0.15 * ir + (((cio.ab - 55) / 100) * 0.04) / 12)); } else if (fxOf(c).yld > 0 && c.fin.length) fi = rnd(idle * (mc.r / 100 / 12) * fxOf(c).yld);
    const oth = (c.oth || 0) + fi; c.oth = 0; c.fi = fi; c.rdx = 0; const one = c.oneoff || 0; c.oneoff = 0; const pre = A.net + oth - sal - over - dep - int - one; let tax = 0;
    if (pre > 0) { const use = Math.min(c.lossCF, pre); c.lossCF -= use; tax = rnd((pre - use) * 0.22); } else c.lossCF += -pre;
    const ni = pre - tax, adj = ni - A.net; c.cash += adj + dep; c.ppe -= dep; c.retained += adj;   // 영업이익(A.net)은 이미 들어와 있으므로 나머지만 더한다
    c.fin.push({ m: c.m, d, rev: A.rev, cogs: A.cogs, sga: A.sga, mktg: A.mk, rd: 0, sal, over: over + A.oh, dep, int, one, oth, tax, ni, cash: c.cash, ppe: c.ppe, debt: c.debt, eq: c.paidIn + c.retained, units: 0, share: 0, cap: 0, size: 0, din: c.dinAcc || 0, icx: c.icxAcc || 0, ici: c.iciAcc || 0, sn: A.n, sf: A.fr }); c.dinAcc = 0; c.icxAcc = 0; c.iciAcc = 0; if (c.fin.length > 132) c.fin.shift();
    if (c.cash < 0) { c.neg++; const lim = RU.grace + 3; if (c.neg >= lim) { c.dead = d; c.deadWhy = '현금 고갈'; push('bad', `${lim}개월 연속 현금이 바닥나 회사가 부도 처리됐습니다. 점포는 모두 문을 닫습니다.`, 1); P.biz.closed.push({ name: c.name, owner: c.owner, d, how: '부도', put: c.put, got: c.got || 0 }); emit(G, c, 'bust'); if (MM.sbCoGone) MM.sbCoGone(G, c, '부도'); return; }
      push('bad', `현금이 마이너스입니다 (${c.neg}/${lim}개월). ${c.listed ? '유상증자' : '추가 출자'} · 대출 · 적자 점포 정리 중 하나가 필요합니다.`, 1); } else c.neg = 0;
    if (c.ipo && c.ipo.st === 'prep' && c.m >= c.ipo.due) { c.ipo.st = 'book'; push('gold', '상장 준비가 끝났습니다. 공모가를 정해 수요예측을 진행하세요.', 1); }
  }
  /* 신규 상장 종목: 상장일부터 자기 난수 흐름으로 일봉을 만든다. 기존 종목의 과거·미래 가격에는 영향을 주지 않는다 */
  function inject(G) {
    const { M, P } = G, W = world(P); ensure(P); M.G = G;
    for (const sym in W.dyn) { const dy = W.dyn[sym]; if (M.assets[sym] && M.assets[sym] !== dy.a) continue; if (!M.assets[sym]) { const a = { sym, cls: 'ipo', ko: dy.ko, d0: dy.d0, o: dy.o, h: dy.h, l: dy.l, c: dy.c, v: dy.v, last: dy.last, active: !dy.gone, cid: dy.cid }; M.assets[sym] = a; M.order.push(sym); } }
  }
  MM.bizInject = inject; MM.bizDynInject = inject;
  function dynStep(M) {
    const G = M.G; if (!G || G.M !== M) return; const P = G.P, W = world(P), ix = M.idx.ALL.c, ir = ix[ix.length - 1] / ix[ix.length - 2] - 1;
    for (const sym in W.dyn) { const dy = W.dyn[sym], a = M.assets[sym], c = P.biz.cos.find(x => x.id === dy.cid); if (!a || dy.gone) continue;
      if (!c || c.dead) { dy.gone = 1; a.active = false; M.today.actions.push({ type: 'delist', sym }); continue; }
      const R = MM.rng(h32(M.seed, c.id, M.day, 'px')), fair = MM.bizValue(P, M, c) / c.shares, prev = dy.last, cl = Math.max(1, rnd(prev * Math.exp(1.15 * ir + 0.02 * R.n() + 0.012 * Math.log(fair / prev)))), op = Math.max(1, rnd(prev * Math.exp(0.006 * R.n()))), hi = rnd(Math.max(op, cl) * (1 + Math.abs(R.n()) * 0.008)), lo = Math.max(1, rnd(Math.min(op, cl) * (1 - Math.abs(R.n()) * 0.008)));
      dy.o.push(op); dy.h.push(hi); dy.l.push(lo); dy.c.push(cl); dy.v.push(rnd(Math.max(c.pub, c.shares * 0.1) * 0.012 * Math.exp(R.n() * 0.5) * (1 + 12 * Math.abs(cl / prev - 1)))); dy.last = a.last = cl; c.listed.last = cl; }
  }
  const step0 = MM.stepMarket; MM.stepMarket = function (M) { step0(M); dynStep(M); };

  /* ═════════ 플레이어의 경영 행동 ═════════ */
  const co = (G, id) => { const c = ensure(G.P).cos.find(x => x.id === id); return c && !c.dead ? c : null; };
  MM.bizDevNeed = (c, delta, risk) => { const mk = MK(c.mk); return mk.devBase * Math.exp(0.1 * delta) * (1 - c.know) * (risk === 'bold' ? 0.8 : 1); };   // 시장보다 앞서갈수록 개발비가 가파르게 늘어난다
  MM.bizDevStart = function (G, id, o) {
    const c = co(G, id), mk = c && MK(c.mk); if (!c) return no('회사를 찾을 수 없습니다.'); if (c.dev) return no('이미 진행 중인 개발이 있습니다.'); if (active(c).length >= 3) return no('한 회사가 동시에 파는 제품은 3개까지입니다. 낡은 제품을 단종하세요.');
    const name = String(o.name || '').trim().slice(0, 16), delta = clamp(+o.delta || 0, -10, 20), budget = rnd(+o.budget), risk = o.risk === 'bold' ? 'bold' : 'safe'; if (!name) return no('제품 이름을 입력하세요.'); if (!(budget >= mk.devBase / mk.devMon * 0.25)) return no(`월 개발비는 최소 ${big(mk.devBase / mk.devMon * 0.25)}원입니다.`);
    const R = MM.rng(h32(G.M.seed, c.id, c.pseq + 1, 'dev')), sd = (risk === 'bold' ? 7 : 3) * mk.hit * (1.15 - eff(c, 'CTO') / 250); let z = R.n() * sd + MM.bizRules(G.P).rd + Math.max(0, resEff(c) - 35) / 20 + (MM.techFx ? MM.techFx(c).z : 0) + fxOf(c).z; if (risk === 'bold' && R.chance(0.15)) z += 8;
    c.dev = { name, target: c.mkt.T + delta, delta, budget, risk, need: MM.bizDevNeed(c, delta, risk), prog: 0, spent: 0, months: 0, delays: 0, z, sig: null, st: 'run', lead: (c.execs.RES || c.execs.CTO || {}).tid || null }; log(c, G.M.day, '', `「${name}」 개발 착수 — 목표 품질 ${(c.mkt.T + delta).toFixed(0)}`); return ok(`「${name}」 개발을 시작했습니다`);
  };
  MM.bizDevBudget = function (G, id, b) { const c = co(G, id); if (!c || !c.dev || c.dev.st !== 'run') return no('진행 중인 개발이 없습니다.'); const mk = MK(c.mk); b = rnd(+b); if (!(b >= mk.devBase / mk.devMon * 0.25)) return no(`월 개발비는 최소 ${big(mk.devBase / mk.devMon * 0.25)}원입니다.`); c.dev.budget = b; return ok('월 개발비를 바꿨습니다'); };
  MM.bizDevEta = function (c) { const D = c.dev, mk = MK(c.mk); if (!D || D.st !== 'run') return null; const b0 = mk.devBase / mk.devMon, step = (b0 * Math.pow(D.budget / b0, 0.7) * (0.8 + eff(c, 'CTO') / 180) * (1 + Math.max(0, resEff(c) - 35) / 300)) / D.need; return Math.ceil((1 - D.prog) / step); };
  MM.bizLaunch = function (G, id, price) {
    const c = co(G, id), D = c && c.dev; if (!D || D.st !== 'done') return no('출시할 제품이 없습니다.'); price = rnd(+price); if (!(price > 0)) return no('가격을 입력하세요.'); const sib = active(c).reduce((m, p) => Math.max(m, p.reach), 0);
    c.prods.push({ id: ++c.pseq, name: D.name, Q: D.Q, Tl: c.mkt.T, price, reach: 0.1 + 0.4 * sib, cum: 0, age: 0, st: '출시', units: 0, rev: 0, cost: 0, uc: 0, share: 0, alive: 1, hist: [], d: G.M.day, dev: D.spent, by: D.lead || null }); c.dev = null; log(c, G.M.day, 'gold', `「${D.name}」 출시 — 가격 ${won(price)}원`); if (D.Q - c.mkt.T >= 8) { c.mkt.mat = Math.min(1.25, (c.mkt.mat == null ? 1 : c.mkt.mat) + 0.1); log(c, G.M.day, 'gold', '시장 수준을 크게 앞선 제품이 새 수요를 만들어 시장 자체가 넓어집니다'); emit(G, c, 'innov', { name: D.name }); } const out = []; if (!c.st.launched) { c.st.launched = 1; if (c.owner === 'me') MM.grant(G, 'launch1', out); emit(G, c, 'launch', { name: D.name }); }
    return { ok: true, msg: `「${D.name}」 출시 완료`, out };
  };
  MM.bizScrap = function (G, id) { const c = co(G, id); if (!c || !c.dev) return no('개발 중인 제품이 없습니다.'); log(c, G.M.day, '', `「${c.dev.name}」 ${c.dev.st === 'done' ? '출시 포기' : '개발 중단'} — 쌓인 경험은 다음 개발에 남습니다`); if (c.dev.st === 'run') c.know = Math.min(0.35, c.know + 0.04 * c.dev.prog); c.dev = null; return ok('개발을 정리했습니다'); };
  MM.bizPrice = function (G, id, pid, price) { const c = co(G, id), p = c && c.prods.find(x => x.id === pid && x.alive); price = rnd(+price); if (!p || !(price > 0)) return no('가격을 확인하세요.'); if (price > c.mkt.pref * 4 || price < c.mkt.pref * 0.2) return no('시장 가격대에서 너무 벗어났습니다.'); if (Math.abs(price / p.price - 1) >= 0.08) emit(G, c, 'price', { name: p.name, from: p.price, to: price }); p.price = price; return ok(`${p.name} 가격을 ${won(price)}원으로 바꿨습니다 — 다음 달 판매부터 반영`); };
  MM.bizMktg = function (G, id, amt) { const c = co(G, id); amt = rnd(+amt); if (!c || !(amt >= 0)) return no('금액을 확인하세요.'); c.mktg = amt; return ok(`월 마케팅비 ${big(amt)}원`); };
  MM.bizCapCost = (c, M, u) => rnd(u * c.mkt.pref * MK(c.mk).capK * (1.1 - eff(c, 'COO') / 350));
  MM.bizCapex = function (G, id, u) { const c = co(G, id), mk = c && MK(c.mk); u = Math.floor(+u); if (!c || !(u > 0)) return no('증설 규모를 입력하세요.'); const cost = MM.bizCapCost(c, G.M, u); if (cost > c.cash) return no(`법인 현금이 부족합니다 (필요 ${big(cost)}원).`); c.cash -= cost; c.ppe += cost; c.capQ.push({ m: c.m + mk.lead, u }); log(c, G.M.day, '', `설비 투자 ${big(cost)}원 — ${mk.lead}개월 뒤 생산능력 +${won(u)}`); return ok(`증설 착수 — ${mk.lead}개월 뒤 완공`); };
  MM.bizDiscontinue = function (G, id, pid) { const c = co(G, id), p = c && c.prods.find(x => x.id === pid && x.alive); if (!p) return no('제품을 찾을 수 없습니다.'); p.alive = 0; p.end = G.M.day; log(c, G.M.day, '', `「${p.name}」 단종`); return ok(`${MM.jo(p.name, '을', '를')} 단종했습니다`); };
  MM.bizLoanLimit = function (c) { if (c.hold) return rnd(0.3 * (c.hv || 0)); const e = ttm(c, 'ni') + ttm(c, 'dep') + ttm(c, 'int') + ttm(c, 'tax'); return Math.max(0, rnd(0.5 * c.ppe + (c.fin.length >= 6 ? 2 * Math.max(0, e) : 0))); };
  MM.bizLoan = function (G, id, amt) { const c = co(G, id); amt = rnd(+amt); if (!c || !amt) return no('금액을 입력하세요.'); if (amt > 0) { if (c.rehab && !c.rehab.ok) return no('회생 절차 중에는 새로 빌릴 수 없습니다.'); if (c.dre != null && c.m - c.dre < 24) return no(`채무 조정 후 24개월 동안은 새로 빌릴 수 없습니다 (${24 - (c.m - c.dre)}개월 남음).`); if (c.debt + amt > MM.bizLoanLimit(c)) return no(c.hold ? `대출 한도는 ${big(MM.bizLoanLimit(c))}원입니다 (거느린 회사 값의 30% — 매달 결산 때 다시 잽니다).` : `대출 한도는 ${big(MM.bizLoanLimit(c))}원입니다 (설비의 50% + 연 현금이익의 2배).`); c.debt += amt; c.cash += amt; log(c, G.M.day, '', `은행 대출 ${big(amt)}원`); return ok(`${big(amt)}원을 빌렸습니다`); } const r = Math.min(-amt, c.debt, Math.max(0, c.cash)); if (!(r > 0)) return no('상환할 수 없습니다.'); c.debt -= r; c.cash -= r; return ok(`${big(r)}원을 갚았습니다`); };
  MM.bizInject = function (G, id, amt) { const { M, P } = G, c = co(G, id); amt = rnd(+amt); if (!c || !(amt >= 1e6)) return no('100만 원 이상을 입력하세요.'); if (c.listed) return no('상장사는 유상증자로 자금을 조달합니다.'); if (amt > ownerCash(G, c)) return no(c.par ? '모회사의 현금이 부족합니다.' : '투자 계좌의 주문 가능 현금이 부족합니다.'); const ps = Math.max(MM.bizValue(P, M, c) / c.shares, 1), n = Math.floor(amt / ps); payOwner(G, c, amt); c.cash += amt; c.paidIn += amt; c.shares += n; c.own += n; c.put += amt; log(c, M.day, '', `${c.par ? '모회사' : '창업자'} 추가 출자 ${big(amt)}원`); return ok(`${big(amt)}원을 추가 출자했습니다`); };
  /* 투자 유치: 분기마다 조건이 정해진다(다시 눌러도 같은 조건) */
  MM.bizOffer = function (G, id) {
    const { M, P } = G, c = co(G, id); if (!c) return null; if (c.hold) return { no: '지주회사는 외부 투자를 받지 않습니다.' }; if (c.listed) return { no: '상장사입니다.' }; if (c.m - c.lastRound < 9) return { no: `직전 투자 유치 후 9개월이 지나야 합니다 (${9 - (c.m - c.lastRound)}개월 남음).` }; if (!c.dev && !active(c).length) return { no: '개발 중이거나 판매 중인 제품이 있어야 투자자를 만날 수 있습니다.' };
    const R = MM.rng(h32(M.seed, c.id, Math.floor(c.m / 3), 'vc')), mood = clamp(1 + M.macro.y * 0.06, 0.75, 1.25), RU = MM.bizRules(P), F = RU.fund, act = active(c), n = c.fin.length, r6 = n >= 6 ? ttm(c, 'rev', 6) : 0, p6 = n >= 12 ? ttm(c, 'rev', 6, 6) : 0, ni6 = n >= 6 ? ttm(c, 'ni', 6) : 0, best = act.length ? Math.max(...act.map(p => p.Q)) - c.mkt.T : 0, rounds = c.inv.filter(i => i.kind !== 'swap' && i.kind !== 'emp').length;
    if (c.rehab && !c.rehab.ok) return { no: '회생 절차 중인 회사에는 투자자가 들어오지 않습니다.' };
    if (!act.length && rounds >= 2 && !(c.dev && c.dev.prog >= 0.5)) return { no: '두 번 투자받고도 아직 제품이 없습니다. 개발이 절반을 넘으면 투자자들이 다시 검토합니다.' };
    if (act.length && p6 > 0 && r6 < p6 * (1 - 0.2 / F) && ni6 < 0) return { no: `투자자들이 거절했습니다 — 매출이 반년 새 ${((1 - r6 / p6) * 100).toFixed(0)}% 줄어든 적자 회사입니다.` };
    if (act.length && best < -8 / F && !c.dev) return { no: `투자자들이 거절했습니다 — 주력 제품이 시장 기술보다 ${(-best).toFixed(0)} 뒤처졌는데 후속 개발이 없습니다.` };
    if (act.length && mood < 0.8 + 0.08 * F && ni6 < 0) return { no: '투자자들이 거절했습니다 — 경기 침체기에는 적자 회사에 돈이 돌지 않습니다.' };
    const burn = n >= 3 ? -(ttm(c, 'ni', 3) + ttm(c, 'dep', 3)) / 3 : 0, rush = burn > 0 && c.cash < burn * 3 ? 0.75 : 1, pre = rnd((MM.bizValue(P, M, c, 1) * (0.85 + 0.3 * R.u()) * mood * rush) / 1e6) * 1e6; return { pre, by: R.pick(VCS), mood, rush: rush < 1 };
  };
  MM.bizRaise = function (G, id, pct) { const { M } = G, c = co(G, id), o = MM.bizOffer(G, id); if (!c || !o || o.no) return no(o ? o.no : '회사를 찾을 수 없습니다.'); pct = clamp(+pct, 0.05, 0.3); const n = Math.floor((c.shares * pct) / (1 - pct)), amt = rnd((o.pre * pct) / (1 - pct)); c.shares += n; c.inv.push({ name: o.by, sh: n, d: M.day, amt }); c.cash += amt; c.paidIn += amt; c.lastRound = c.m; c.mark = o.pre + amt; emit(G, c, 'raise', { amt, pre: o.pre }); log(c, M.day, 'gold', `${o.by}에서 ${big(amt)}원 투자 유치 — 투자 전 가치 ${big(o.pre)}원, 내 지분 ${(MM.bizStake(c) * 100).toFixed(1)}%`); return ok(`${big(amt)}원을 유치했습니다 — 내 지분 ${(MM.bizStake(c) * 100).toFixed(1)}%`); };
  MM.bizHire = function (G, id, cid) { const c = co(G, id), k = c && c.cands.find(x => x.id === cid); if (!k) return no('후보를 찾을 수 없습니다.'); const fee = rnd(k.sal * 0.2); if (fee > c.cash) return no('법인 현금이 부족합니다.'); c.oneoff = (c.oneoff || 0) + fee; c.execs[k.role] = { name: k.name, age: k.age, ab: k.ab, sal: k.sal, trait: k.trait, q: 0, ask: 0 }; c.cands = c.cands.filter(x => x.id !== cid); log(c, G.M.day, 'ok', `${MM.BIZ_ROLES[k.role].ko} ${k.name} 영입 — 연봉 ${big(k.sal)}원`); return ok(`${MM.jo(k.name, '을', '를')} 영입했습니다 (영입 비용 ${big(fee)}원은 이번 달 비용)`); };
  MM.bizFire = function (G, id, role) { const c = co(G, id), e = c && c.execs[role]; if (!e) return no('해당 임원이 없습니다.'); c.oneoff = (c.oneoff || 0) + rnd(e.sal * 0.25); c.execs[role] = null; log(c, G.M.day, '', `${MM.BIZ_ROLES[role].ko} ${e.name} 해임`); return ok(`${MM.jo(e.name, '을', '를')} 내보냈습니다 (퇴직 위로금 3개월 치)`); };
  MM.bizRaiseSal = function (G, id, role) { const c = co(G, id), e = c && c.execs[role]; if (!e || !e.ask) return no('연봉 요구가 없습니다.'); e.sal = e.ask; e.ask = 0; e.q = 0; return ok(`${e.name}의 연봉을 ${big(e.sal)}원으로 올렸습니다`); };
  MM.bizDividend = function (G, id, amt) {
    const { M, P } = G, c = co(G, id); amt = rnd(+amt); if (!c || !(amt > 0)) return no('배당 총액을 입력하세요.'); if (c.rehab && !c.rehab.ok) return no('회생 절차 중에는 배당할 수 없습니다.'); if (amt > c.retained) return no(`배당은 이익잉여금 ${big(Math.max(0, c.retained))}원 안에서만 할 수 있습니다.`); const keep = -Math.min(0, ttm(c, 'ni', 3)) + ttm(c, 'over', 3) + ttm(c, 'sal', 3); if (c.cash - amt < keep) return no('배당 뒤에도 석 달 치 운영비는 남아 있어야 합니다.'); if (c.m - c.lastDiv < 3) return no('배당은 분기에 한 번 할 수 있습니다.');
    const pos = P.pos[c.tick], held = pos ? pos.qty : 0, par = parOf(G, c), mine = rnd(amt * (c.owner === 'me' && !par ? MM.bizStake(c) : 0) + (amt * held) / c.shares), net = rnd(mine * 0.846); if (par) { payOwner(G, c, -rnd(amt * MM.bizStake(c))); par.divIn = (par.divIn || 0) + rnd(amt * MM.bizStake(c)); par.dinAcc = (par.dinAcc || 0) + rnd(amt * MM.bizStake(c)); } paySide(G, c, amt, 0.846); c.cash -= amt; c.retained -= amt; c.lastDiv = c.m; c.divAll = (c.divAll || 0) + amt; (c.divLog = c.divLog || []).push({ m: c.m, amt, own: rnd(amt * MM.bizStake(c) * 0.846) }); if (c.divLog.length > 12) c.divLog.shift(); emit(G, c, 'div', { amt }); if (c.owner !== 'me' && !par) pay(G, c.owner, -rnd(amt * MM.bizStake(c) * 0.846));
    if (net > 0) { P.cash += net; P.income += net; P.incomeC = (P.incomeC || 0) + net; P.incomeLog.push({ d: M.day, sym: 'CASH', kind: `${c.name} 배당`, gross: mine, tax: mine - net, net }); } c.divPaid = (c.divPaid || 0) + rnd(amt * MM.bizStake(c)); log(c, M.day, 'ok', par ? `배당 ${big(amt)}원 — 모회사 ${par.name} 몫 ${big(amt * MM.bizStake(c))}원` : `배당 ${big(amt)}원 — 내 몫 세후 ${big(net)}원`); return ok(par ? `배당 ${big(amt)}원 중 ${big(amt * MM.bizStake(c))}원이 모회사 ${par.name}의 현금으로 들어갔습니다` : `배당 ${big(amt)}원 중 내 몫 ${big(net)}원(세후)이 투자 계좌로 들어왔습니다`);
  };
  /* 상장 */
  MM.bizIpoCheck = function (c) { const r = ttm(c, 'rev'), q2 = ttm(c, 'ni', 6), eq = c.paidIn + c.retained, L = [['설립 후 24개월 경과', c.m >= 24, `${c.m}개월`], ['최근 12개월 매출 30억 원 이상', r >= 30e8, big(r) + '원'], ['최근 2개 분기 합산 흑자', q2 > 0, big(q2) + '원'], ['자본 잠식 아님', eq > 0, big(eq) + '원']]; return { L, ok: L.every(x => x[1]) }; };
  MM.bizIpoStart = function (G, id, newPct, oldPct) { const c = co(G, id); if (!c) return no('회사를 찾을 수 없습니다.'); if (c.listed || c.ipo) return no('이미 상장했거나 준비 중입니다.'); if (!MM.bizIpoCheck(c).ok) return no('상장 요건을 아직 채우지 못했습니다.'); newPct = clamp(+newPct, 0.05, 0.3); oldPct = clamp(+oldPct || 0, 0, 0.3); if (c.cash < 5e7) return no('상장 준비 비용 5,000만 원이 필요합니다.'); c.oneoff = (c.oneoff || 0) + 5e7; c.ipo = { st: 'prep', due: c.m + 3, newPct, oldPct, tries: 0 }; log(c, G.M.day, '', '상장 준비 착수 — 주관사 선정, 3개월 소요'); return ok('상장 준비를 시작했습니다 — 3개월 뒤 수요예측'); };
  MM.bizIpoFair = function (G, c) { return rnd(((MM.bizValue(G.P, G.M, c) * 0.85) / c.shares) * Math.pow(0.9, c.ipo ? c.ipo.tries : 0)); };
  MM.bizIpoPrice = function (G, id, mult) {
    const { M, P } = G, c = co(G, id), I = c && c.ipo; if (!I || I.st !== 'book') return no('수요예측 단계가 아닙니다.'); if (I.last === c.m) return no('수요예측은 한 달에 한 번 할 수 있습니다.'); mult = clamp(+mult, 0.8, 1.3); const fair = MM.bizIpoFair(G, c), px = Math.max(1, rnd(fair * mult)), R = MM.rng(h32(M.seed, c.id, c.m, 'ipo')), mood = clamp(1 + M.macro.y * 0.1, 0.6, 1.4), ratio = Math.exp(2.4 * (1 - mult)) * mood * Math.exp(R.n() * 0.35) * 1.15; I.last = c.m;
    if (ratio < 1) { I.tries++; c.oneoff = (c.oneoff || 0) + 2e7; log(c, M.day, 'bad', `수요예측 실패 — 공모가 ${won(px)}원에 경쟁률 ${ratio.toFixed(2)} 대 1`); emit(G, c, 'ipofail', { px, ratio }); return { ok: true, fail: 1, msg: `수요예측 실패 — 경쟁률 ${ratio.toFixed(2)} 대 1. 주문이 모자라 공모를 미뤘습니다. 다음 달에 가격을 낮춰 다시 시도할 수 있습니다.` }; }
    const nNew = Math.floor((c.shares * I.newPct) / (1 - I.newPct)), nOld = Math.floor(c.own * I.oldPct), gross = nNew * px, fee = rnd(gross * 0.03), mine = rnd(nOld * px * (1 - 0.03 - 0.0018)); c.shares += nNew; c.own -= nOld; c.pub = nNew + nOld; c.cash += gross - fee; c.paidIn += gross - fee; if (mine > 0) payOwner(G, c, -mine);
    const pop = clamp(1 + 0.12 * Math.log(ratio), 0.9, 1.6), p0 = Math.max(1, rnd(px * pop)); c.listed = { d: M.day, ipoPx: px, last: p0, lock: M.day + 126, ratio, soldM: -1, lastFo: -99 }; c.ipo = null; c.got = (c.got || 0) + mine;
    world(P).dyn[c.tick] = { sym: c.tick, ko: c.name, cid: c.id, d0: M.day, o: [px], h: [Math.max(px, p0)], l: [Math.min(px, p0)], c: [p0], v: [rnd(c.pub * 0.6)], last: p0 }; inject(G); emit(G, c, 'ipo', { px, ratio, p0 });
    log(c, M.day, 'gold', `상장 — 공모가 ${won(px)}원, 경쟁률 ${ratio.toFixed(1)} 대 1, 첫날 ${won(p0)}원. 회사로 ${big(gross - fee)}원${mine > 0 ? `, 내 계좌로 ${big(mine)}원` : ''}`); const out = []; if (c.owner === 'me') MM.grant(G, 'ipo1', out);
    return { ok: true, msg: `${c.name} 상장 — 경쟁률 ${ratio.toFixed(1)} 대 1, 첫날 종가 ${won(p0)}원`, out, fx: 1 };
  };
  /* 창업자 지분을 증권계좌로 옮긴다(현물 입고). 옮긴 주식은 MARKET에서 다른 종목처럼 판다. 회사 지분과 계좌 보유분은 따로 세므로 이중 계산되지 않는다 */
  MM.bizDeposit = function (G, id, pct) {
    const { M, P } = G, c = co(G, id), L = c && c.listed; if (!L || c.owner !== 'me' || c.par) return no('내가 직접 가진 상장사만 가능합니다.'); if (M.day < L.lock) return no(`보호예수 기간입니다 (${L.lock - M.day}거래일 남음).`); const n = Math.min(c.own, Math.floor(c.shares * clamp(+pct, 0.001, 0.1))); if (!(n > 0)) return no('옮길 주식이 없습니다.');
    const v = rnd(n * L.last), nw = MM.netWorth(P, M), nav = nw > 0 ? nw / P.units : 1000, p = P.pos[c.tick] || (P.pos[c.tick] = { qty: 0, cost: 0, since: M.day, aq: 0, ac: 0, th: null, c0: { ph: M.macro.phase, r: M.macro.r, pi: M.macro.pi } });
    c.own -= n; c.pub += n; p.qty += n; p.cost += v; P.netIn += v; P.units += v / nav; log(c, M.day, '', `창업자 지분 ${won(n)}주를 증권계좌로 입고`); return ok(`${won(n)}주(${big(v)}원)를 증권계좌로 옮겼습니다 — MARKET에서 매도할 수 있습니다`);
  };
  MM.bizSellBlock = function (G, id, pct) { const { M } = G, c = co(G, id), L = c && c.listed; if (!L || M.day < L.lock || L.soldM === c.m) return no('지금은 팔 수 없습니다.'); const n = Math.min(c.own, Math.floor(c.shares * clamp(+pct, 0.001, 0.02))); if (!(n > 0)) return no('팔 주식이 없습니다.'); const amt = rnd(n * L.last * 0.98 * (1 - 0.0018)); c.own -= n; c.pub += n; L.soldM = c.m; payOwner(G, c, -amt); c.got = (c.got || 0) + amt; return ok('매각'); };   // 라이벌용 블록 매각
  MM.bizFollowOn = function (G, id) { const { M } = G, c = co(G, id), L = c && c.listed; if (!L) return no('상장사만 유상증자를 할 수 있습니다.'); if (c.m - L.lastFo < 12) return no('유상증자는 1년에 한 번 할 수 있습니다.'); const n = Math.floor(c.shares * 0.1), px = rnd(L.last * 0.93), amt = rnd(n * px * 0.97); c.shares += n; c.pub += n; c.cash += amt; c.paidIn += amt; L.lastFo = c.m; L.last = Math.max(1, rnd(L.last * 0.96)); emit(G, c, 'fo', { amt }); log(c, M.day, '', `유상증자 — 신주 ${won(n)}주, ${big(amt)}원 조달`); return ok(`${big(amt)}원을 조달했습니다 — 내 지분 ${(MM.bizStake(c) * 100).toFixed(1)}%로 희석`); };
  MM.bizClose = function (G, id) { const { M, P } = G, c = co(G, id); if (!c) return no('회사를 찾을 수 없습니다.'); if (c.listed) return no('상장사는 청산할 수 없습니다. 지분을 매각하세요.'); if (c.hold && c.debt > 0) return no('차입금을 먼저 갚아야 해산할 수 있습니다.'); if ((c.lent || 0) > 0 || (c.owed || 0) > 0) return no('계열사 간 대여금을 먼저 정리하세요.'); const left = Math.max(0, c.cash + 0.3 * c.ppe - c.debt), mine = rnd(left * MM.bizStake(c)); if (mine > 0) payOwner(G, c, -mine); paySide(G, c, left); c.dead = M.day; c.deadWhy = '청산'; P.biz.closed.push({ name: c.name, owner: c.owner, d: M.day, how: '청산', put: c.put, got: mine + (c.got || 0) }); emit(G, c, 'close'); return ok(`${MM.jo(c.name, '을', '를')} 청산했습니다 — 잔여 재산 ${big(mine)}원 회수`); };
  /* 가격을 바꾸면 다음 달 점유율이 어떻게 될지 미리 보기(경쟁사가 그대로라고 가정) */
  MM.bizPreview = function (G, id, pid, price) { const c = co(G, id); if (!c) return null; const p = c.prods.find(x => x.id === pid), K = c.mkt, al = allot(G.P, K, K.size / 12 / K.pref, { p, price: +price }), x = al.ps.find(y => y.p === p), uc = MM.bizUnitCost(c, G.M, p); return x ? { share: x.u / al.totU, units: x.u, margin: (+price - uc) / +price - MK(c.mk).sga, uc } : null; };

  /* 무결성 검사 */
  /* ═════════ 위기 대응: 설비 매각 · 인력 감축 · 채무 조정 · 회사 매각 ═════════ */
  MM.bizIdleCap = c => Math.max(0, Math.floor(c.cap - (c.fin.length ? c.fin[c.fin.length - 1].units : 0) * 1.15));
  MM.bizSellCap = function (G, id, u) { const c = co(G, id); u = Math.floor(+u); if (!c || !(u > 0)) return no('수량을 입력하세요.'); if (u > c.cap) return no('보유 생산능력보다 많습니다.'); const all = c.cap + c.capQ.reduce((s, q) => s + q.u, 0), book = rnd((c.ppe * u) / all), got = rnd(book * 0.5); c.cap -= u; c.ppe -= book; c.cash += got; c.retained -= book - got; c.lossCF += book - got; log(c, G.M.day, '', `설비 매각 — 생산능력 −${won(u)}, ${big(got)}원 회수(장부가의 절반)`); return ok(`설비를 팔아 ${big(got)}원을 마련했습니다`); };
  MM.bizLayoff = function (G, id) { const c = co(G, id), mk = c && MK(c.mk); if (!c) return no('회사를 찾을 수 없습니다.'); if (c.lean > c.m) return no(`이미 긴축 운영 중입니다 (${c.lean - c.m}개월 남음).`); const cost = rnd(mk.over * infl(c) * 2); c.oneoff = (c.oneoff || 0) + cost; c.lean = c.m + 12; c.B = Math.max(0, c.B - 4); log(c, G.M.day, 'bad', `인력 감축 — 위로금 ${big(cost)}원, 12개월 동안 운영비 25% 절감·개발 속도 15% 저하`); emit(G, c, 'layoff'); return ok(`인력을 줄였습니다 — 위로금 ${big(cost)}원, 12개월 동안 운영비 25% 절감`); };
  MM.bizDebtReCheck = function (c) { if (!(c.debt > 0)) return '차입금이 없습니다.'; if (c.rehab && !c.rehab.ok) return '회생 절차에서 이미 조정했습니다.'; if (c.dre != null && c.m - c.dre < 36) return `직전 채무 조정 후 36개월이 지나야 합니다 (${36 - (c.m - c.dre)}개월 남음).`; const e = ttm(c, 'ni', 6) + ttm(c, 'int', 6) + ttm(c, 'tax', 6); if (c.neg === 0 && e > ttm(c, 'int', 6) * 1.5) return '은행이 응하지 않습니다 — 이자를 낼 여력이 충분합니다.'; return ''; };
  MM.bizDebtRe = function (G, id) { const { M, P } = G, c = co(G, id); if (!c) return no('회사를 찾을 수 없습니다.'); const w = MM.bizDebtReCheck(c); if (w) return no(w); const cut = rnd(c.debt * 0.3), V = Math.max(MM.bizValue(P, M, c), cut), f = clamp(cut / (cut + V), 0.05, 0.3), n = Math.floor((c.shares * f) / (1 - f)); c.debt -= cut; c.paidIn += cut; c.shares += n; c.inv.push({ name: '채권은행', sh: n, d: M.day, amt: cut, kind: 'swap' }); c.dre = c.m; log(c, M.day, '', `채무 조정 — 차입금 ${big(cut)}원을 주식으로 전환, 창업자 지분 ${(MM.bizStake(c) * 100).toFixed(1)}%`); emit(G, c, 'debtre', { cut }); return ok(`차입금 ${big(cut)}원을 덜었습니다 — 내 지분 ${(MM.bizStake(c) * 100).toFixed(1)}%, 24개월 동안 새 대출 불가`); };
  /* 인수 제안: 같은 시장의 1위 경쟁사가 분기마다 값을 매긴다. 건강한 회사는 웃돈, 위기의 회사는 헐값 */
  MM.bizSaleOffer = function (G, id) { const { M, P } = G, c = co(G, id); if (!c || c.dead) return null; if (c.listed) return { no: '상장사는 지분과 경영권을 거래합니다 — 「상장·엑시트」에서 블록딜, 경영권 매각, 공개매수를 고를 수 있습니다.' }; const K = c.mkt, rev = ttm(c, 'rev'); if (!active(c).length || rev < 3e8 * infl(c)) return { no: '판매 중인 제품과 연 매출 3억 원 이상이 있어야 인수자가 나섭니다.' }; if (!K.npc.length) return { no: '인수할 만한 경쟁사가 없습니다.' };
    /* 인수자는 사업에만 웃돈을 준다. 회사에 쌓인 초과 현금은 1원에 1원으로만 쳐 주고, 사업값은 인수자의 자금력(자기 사업 규모 + 차입)을 넘지 못한다 */
    const R = MM.rng(h32(M.seed, c.id, Math.floor(c.m / 3), 'acq')), by = K.npc.slice().sort((a, b) => (b.share || 0) - (a.share || 0))[0], sh = c.fin[c.fin.length - 1].share, sick = c.neg > 0 || (c.rehab && !c.rehab.ok), k = sick ? 0.35 + 0.15 * R.u() : 0.9 + 0.2 * R.u() + Math.min(0.25, sh);
    const val = MM.bizValue(P, M, c) - (MM.grpHold ? MM.grpHold(P, M, c) : 0), xs = rev >= 2e8 ? Math.min(xsOf(c), Math.max(0, val)) : 0, core = Math.max(0, val - xs), fund = rnd(Math.max(30e8 * infl(c), (by.share || 0) * K.size * 2.5)), paid = Math.min(core * k, fund), price = rnd((paid + xs) / 1e6) * 1e6, mine = rnd(price * MM.bizStake(c) * 0.97); return { by: by.name, byId: by.id, price, mine, k, sick, xs, core, fund, capped: core * k > fund }; };
  MM.bizSell = function (G, id, bump) { const { M, P } = G, c = co(G, id), o = MM.bizSaleOffer(G, id); if (!c || !o || o.no) return no(o ? o.no : '회사를 찾을 수 없습니다.'); const price = rnd(o.price * (bump || 1)), mine = rnd(price * MM.bizStake(c) * 0.97), by = c.mkt.npc.find(n => n.id === o.byId), ps = active(c);
    if (mine > 0) payOwner(G, c, -mine); paySide(G, c, price * 0.97); c.got = (c.got || 0) + mine; if (by && ps.length) { by.Q = Math.max(by.Q, Math.max(...ps.map(p => p.Q))); by.B = Math.max(by.B, c.B * 0.8); }                      // 인수한 회사가 제품과 브랜드를 이어받는다
    c.sold = { d: M.day, by: o.by, price, mine }; c.dead = M.day; c.deadWhy = '매각'; P.biz.closed.push({ name: c.name, owner: c.owner, d: M.day, how: '매각', put: c.put, got: c.got }); emit(G, c, 'sold', { by: o.by, price }); const out = []; if (c.owner === 'me') MM.grant(G, 'exit1', out);
    return { ok: true, msg: `${MM.jo(c.name, '을', '를')} ${o.by}에 ${big(price)}원에 팔았습니다 — 내 몫 ${big(mine)}원`, out, fx: 1 }; };
  /* 성장 단계와 경영 상태 — 모두 장부에서 계산한다 */
  MM.coStage = function (c) { if (c.kind === 'store') return { k: 'store', ko: 'STORE CHAIN', d: '점포가 번 돈으로 굴러가는 법인 — 점포 운영은 「점포 · 프랜차이즈」에서 한다' }; if (c.hold) return { k: 'hold', ko: 'HOLDING', d: '회사를 거느리는 회사 — 자회사 배당을 모아 다음 인수에 쓴다' }; const n = c.fin.length, rev = n ? ttm(c, 'rev') : 0, sh = n ? c.fin[n - 1].share : 0, r6 = n >= 6 ? ttm(c, 'rev', 6) : 0, p6 = n >= 12 ? ttm(c, 'rev', 6, 6) : 0;
    return !c.st.launched || rev < 3e8 * infl(c) ? { k: 'startup', ko: 'STARTUP', d: '제품을 만들고 첫 고객을 얻는 단계 — 현금이 떨어지기 전에 출시해야 한다' } : sh >= 0.2 ? { k: 'leader', ko: 'MARKET LEADER', d: '시장이 포화되면 기존 방식으로는 더 크기 어렵다 — 혁신 제품이 시장 자체를 넓힌다' } : n < 24 || (p6 > 0 && r6 > p6 * 1.15) ? { k: 'scaleup', ko: 'SCALEUP', d: '수요를 놓치지 않게 설비와 자금을 대는 단계' } : { k: 'estab', ko: 'ESTABLISHED', d: '수익성을 지키고 후속 제품을 준비하는 단계' }; };
  MM.coHealth = function (c) { const n = c.fin.length, r6 = n >= 6 ? ttm(c, 'rev', 6) : 0, p6 = n >= 12 ? ttm(c, 'rev', 6, 6) : 0, ni6 = n >= 6 ? ttm(c, 'ni', 6) : 0, eq = c.paidIn + c.retained, burn = n >= 3 ? -(ttm(c, 'ni', 3) + ttm(c, 'dep', 3)) / 3 : 0, e6 = n >= 6 ? ni6 + ttm(c, 'int', 6) + ttm(c, 'tax', 6) : 0, i6 = n >= 6 ? ttm(c, 'int', 6) : 0, L = ['정상 성장', '성장 정체', '수익성 악화', '현금흐름 위기', '재무구조 개선 필요', '구조조정', '회생 절차'], lv = k => ({ k, ko: L[k], t: k >= 3 ? 'bad' : k >= 1 ? 'warn' : 'ok' });
    if (c.dead) return { k: 7, ko: c.deadWhy === '매각' ? '매각' : '청산', t: 'bad' }; if (c.rehab && !c.rehab.ok) return lv(6); if (c.lean > c.m) return lv(5); if (eq <= 0 || (c.debt > 0 && (c.debt > eq * 1.5 || (i6 > 0 && e6 < i6)))) return lv(4); if (c.neg > 0 || (burn > 0 && c.cash < burn * 4)) return lv(3);
    if (c.st.launched && n >= 6 && ni6 < 0) return lv(2); if (c.st.launched && p6 > 0 && r6 <= p6 * 1.02) return lv(1); return lv(0); };

  MM.bizAudit = function (P) {
    const e = []; for (const c of ensure(P).cos) { if (c.dead) continue; const f = c.fin[c.fin.length - 1];
      const gap = c.cash + c.ppe + (c.invst || 0) + (c.lent || 0) - c.debt - (c.owed || 0) - c.paidIn - c.retained; if (Math.abs(gap) > 2) e.push(`${c.name}: 재무상태표 불일치 ${rnd(gap)}`); if ((c.lent || 0) < -1 || (c.owed || 0) < -1) e.push(`${c.name}: 계열사 대여금 음수`); if ((c.invst || 0) < -2) e.push(`${c.name}: 투자자산 음수`);
      if (Math.abs(c.own + c.inv.reduce((s, i) => s + i.sh, 0) + c.pub - c.shares) > 0) e.push(`${c.name}: 지분 합계 불일치`);
      const row = c.mkt.h[c.mkt.h.length - 1], s = row ? Object.keys(row).reduce((x, k) => x + (k === 'm' ? 0 : row[k]), 0) : 1; if (row && Math.abs(s - 1) > 1e-6) e.push(`${c.name}: 점유율 합계 ${s}`);
      if (f && f.units > f.cap + 1) e.push(`${c.name}: 판매량이 생산능력 초과`); for (const k of ['cash', 'ppe', 'debt', 'paidIn', 'retained', 'shares', 'own', 'B', 'cap']) if (!isFinite(c[k])) e.push(`${c.name}: ${k} 값 이상`); if (c.ppe < -1 || c.debt < -1 || c.own < 0) e.push(`${c.name}: 음수 잔액`); }
    return e;
  };

  for (const fn of ['bizDevStart', 'bizLaunch', 'bizCapex', 'bizMktg', 'bizRaise', 'bizIpoStart', 'bizSellCap', 'bizLayoff', 'bizDeposit', 'bizDebtRe']) { const f0 = MM[fn]; MM[fn] = function (G, id, a, b) { const c = co(G, id); if (c && c.hold) return no('지주회사는 사업을 직접 하지 않습니다 — 자회사를 통해 움직입니다.'); return f0(G, id, a, b); }; }

  /* ═════════ 연결 ═════════ */
  const adv0 = MM.advance;
  MM.advance = function (G) {
    const { M, P } = G; if (M.G !== G) inject(G); const B = ensure(P), W = world(P), lv0 = P.lv, res = adv0(G), out = [], d = M.day;
    for (const k in W.mk) { const K = W.mk[k]; if ((d - K.d0) % 21 === 0 && d > K.d0) marketTick(G, K, out); }
    if (W.hk && (d - W.hk.d0) % 21 === 0 && d > W.hk.d0) { const K = W.hk; K.m++; K.pref *= 1 + clamp(M.macro.pi, 0, 8) / 100 / 12; for (const c of B.cos) if (c.hold && !c.dead) holdMonth(G, c, out); }
    if (W.sk && (d - W.sk.d0) % 21 === 0 && d > W.sk.d0) { const K = W.sk; K.m++; K.pref *= 1 + clamp(M.macro.pi, 0, 8) / 100 / 12; for (const c of B.cos) if (c.kind === 'store' && !c.dead) storeMonth(G, c, out); }
    if (out.length) { res.out.push(...out); P.alerts = P.alerts.concat(out.map(e => ({ d, t: e.t, m: e.m, bid: e.bid }))).slice(-40); if (out.some(e => e.pause)) res.pause = true; }
    res.lvUp = res.lvUp || P.lv > lv0; return res;
  };
  const w0 = MM.wealth; MM.wealth = function (P, M) { const w = w0(P, M); w.biz = ensure(P).cos.reduce((s, c) => s + (c.owner === 'me' && !parOf({ P }, c) ? MM.bizMyValue(P, M, c) : 0) + (c.dead ? 0 : c.inv.reduce((x, i) => x + (i.by === 'me' ? (c.listed ? i.sh * c.listed.last : (i.sh / c.shares) * MM.bizValue(P, M, c)) : 0), 0)), 0); w.total += w.biz; return w; };
  const new0 = MM.newGame; MM.newGame = function (cfg) { const G = new0(cfg); G.M.opt.ov = world(G.P).ov; inject(G); return G; };       // 역방향 연결 기록은 시장과 저장 파일이 같은 배열을 본다
  const res0 = MM.restore; MM.restore = function (json) { const G = res0(json); G.M.opt.ov = world(G.P).ov; inject(G); return G; };
})(typeof window !== 'undefined' ? window : globalThis);
