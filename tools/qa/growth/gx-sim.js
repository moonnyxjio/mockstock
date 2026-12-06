// 성장 시스템(growth.js) 밸런스 시뮬 — 플레이 유형별 공통 레벨 · 분야 숙련도 · 칭호 · 기록 수.
// 사용: node tools/qa/growth/gx-sim.js <유형> <개월> <시드>   유형: inv trade solo store found shop univ office idle fail
// 출력: 한 줄 JSON. 게임 코드를 바꾸지 않는다. 결과 하나는 한 시드의 한 경로일 뿐 — 밸런스의 확정 근거가 아니다.
const path = require('path'), MM = require(path.resolve(__dirname, '../../../tests/load-engine.js'))();
const type = process.argv[2] || 'inv', months = +process.argv[3] || 36, seed = +process.argv[4] || 5;
const CFG = { inv: { diff: 'normal', monthly: 3e5 }, trade: { diff: 'normal' }, solo: { diff: 'hard' }, store: { diff: 'normal', cap: 4e8 }, found: { diff: 'tycoon' }, shop: { diff: 'casual', cap: 30e8 }, univ: { diff: 'tycoon', cap: 600e8 }, office: { diff: 'tycoon', cap: 300e8 }, idle: { diff: 'normal' }, fail: { diff: 'hard' } }[type];
const G = MM.newGame(Object.assign({ seed, camp: 'free', allOpen: true }, CFG)); if (CFG.cap) MM.flow(G.P, G.M, CFG.cap - G.P.cash);
const fails = [], T = (n, f) => { try { const r = f(); if (r && r.ok === false) fails.push(n + ': ' + (r.msg || '').slice(0, 60)); return r; } catch (e) { fails.push(n + ' 예외: ' + e.message.slice(0, 80)); } };
const syms = () => Object.values(G.M.assets).filter(a => a.cls === 'stock' && a.active !== false).map(a => a.sym);
const buy = (s, f) => { const c = MM.availCash(G.P, G.M), p = G.M.assets[s].last, q = Math.floor((c * f) / p); if (q > 0) T('buy', () => MM.placeOrder(G.P, G.M, { sym: s, side: 'buy', type: 'market', qty: q })); };
const sellAll = s => { const q = G.P.pos[s] && G.P.pos[s].qty; if (q > 0) T('sell', () => MM.placeOrder(G.P, G.M, { sym: s, side: 'sell', type: 'market', qty: q })); };
const step = n => { for (let i = 0; i < n; i++) { if (G.P.pend) MM.decide(G, G.P.pend.def); MM.advance(G); } };
const snap = m => { const v = MM.gxView(G); return { m, lv: G.P.lv, nw: Math.round(MM.wealth(G.P, G.M).total / 1e6), dom: Object.fromEntries(v.doms.filter(d => d.xp > 0).map(d => [d.D.k, d.lv.lv])), title: v.titles.cur.ko, rec: v.lad.filter(x => x.i >= 0).length }; };
const out = [];
for (let m = 1; m <= months; m++) {
  if (type === 'inv' && m === 1) buy('MKT', 0.9);
  if (type === 'inv' && m > 1 && m % 3 === 0) buy('MKT', 0.9);
  if (type === 'trade') { const S = syms().map(s => { const c = G.M.assets[s].c; return [s, c.length > 21 ? c[c.length - 1] / c[c.length - 22] - 1 : 0]; }).sort((a, b) => b[1] - a[1]); for (const s of Object.keys(G.P.pos)) sellAll(s); buy(S[0][0], 0.45); buy(S[1][0], 0.45); if (m % 2 === 0 && MM.research) T('rs', () => MM.research(G, 'analyst', S[0][0])); }
  if (type === 'solo') { if (m === 1) T('tutor', () => MM.sbFound(G, 'tutor', '과외', 'local')); const b = G.P.sb && G.P.sb.brands[0]; if (b && m % 6 === 0) T('open', () => MM.sbOpen(G, b.id, 1, 'local')); if (b && !b.corp && MM.sbIncorpCheck(G, b).ok) T('inc', () => MM.sbIncorp(G, b.id)); }
  if (type === 'store') { if (m === 1) T('cafe', () => MM.sbFound(G, 'cafe', '한잔', 'univ')); const b = G.P.sb && G.P.sb.brands[0]; if (b) { if (m % 4 === 0 && b.own < 6) T('open', () => MM.sbOpen(G, b.id, 1, 'local')); const v = MM.sbView(G).find(x => x.b === b); if (v && v.canFz) T('fz', () => MM.sbFranchise(G, b.id, 1)); if (!b.corp && MM.sbIncorpCheck(G, b).ok) T('inc', () => MM.sbIncorp(G, b.id)); } }
  if (type === 'found') { if (m === 1) T('found', () => MM.bizFound(G, { mk: 'soft', name: '소프트', tick: 'GXSW', cap: 3e8 })); const c = G.P.biz && G.P.biz.cos.find(x => x.owner === 'me' && !x.dead); if (c) { if (!c.execs.CEO && c.cands && c.cands.length) { const k = c.cands.filter(x => x.role === 'CEO').sort((a, b) => b.ab - a.ab)[0]; if (k) T('hire', () => MM.bizHire(G, c.id, k.id)); } if (c.execs.CEO && !(c.auto && c.auto.on)) T('auto', () => MM.autoSet(G, c.id, { on: true, goal: 'bal', perm: { hire: 1, debt: 1, raise: 0, div: 1 }, maxSpend: 5e9, maxRD: 5e9, maxDebt: 1e9 })); if (!c.listed && !c.ipo && MM.bizIpoCheck(c).ok) T('ipo', () => MM.bizIpoStart(G, c.id, 0.2, 0.1)); if (c.ipo && c.ipo.st === 'book') T('price', () => MM.bizIpoPrice(G, c.id, 0.95)); } }
  if (type === 'shop') { if (m === 1) T('lx', () => MM.lxStart(G)); if (G.P.lx && m % 2 === 0) { const L = MM.lxShop(G).map(s => s.x).filter(x => x.kind === 'col' && x.price < 3e8); const x = L[(m * 7) % L.length]; if (x) T('buy', () => MM.lxBuy(G, x.sku)); } }
  if (type === 'univ' && m === 1) T('univ', () => MM.acFound(G, '테스트대학교', 400e8));
  if (type === 'office') { const C = MM.ofCandidates(G), O = G.P.office || { staff: [] }, have = new Set(O.staff.map(s => s.role)); for (const role of ['chief', 'wm', 'sec', 'buyer', 'estate', 'scout']) if (!have.has(role)) { const c = C.filter(x => x.role === role && !x.taken).sort((a, b) => b.sk - a.sk)[0]; if (c) { const r = MM.ofHire(G, c.key); if (r && r.ok) have.add(role); } } if (m === 2 && MM.ofRules) MM.ofRules(G, 5e8); for (const k of Object.keys(MM.OF_CMDS || {})) if (MM.ofCanRun(G, k).ok) MM.ofOrder(G, k, { budget: 1e9 }); (G.P.office.cmds || []).filter(c => c.st === 'wait' || c.st === 'approve').forEach(c => { try { MM.ofApprove(G, c.id, true); } catch (e) {} }); if (MM.ofLevel(G).lv >= 4 && !(G.P.fo && G.P.fo.on)) T('fo', () => MM.foOpen(G)); }
  if (type === 'fail') { if (m === 1) T('cafe', () => MM.sbFound(G, 'cafe', '빚카페', 'prime', true)); const b = G.P.sb && G.P.sb.brands[0]; if (b && m === 3) T('open', () => MM.sbOpen(G, b.id, 1, 'prime')); }
  step(21);
  if ([1, 6, 12, 24, 36, 60, 120].includes(m) || m === months) out.push(snap(m));
}
const VV = MM.gxView(G); console.log(JSON.stringify({ type, seed, months, recs: VV.lad.filter(x => x.i >= 0).map(x => x.l.k + ":" + (x.i + 1)), xp: Object.fromEntries(VV.doms.map(d => [d.D.k, d.xp])), mult: MM.gxView(G).mult, out, fails: fails.slice(0, 6), failN: fails.length, audit: (MM.audit(G.P, G.M) || []).length }));
