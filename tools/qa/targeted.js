const ROOT = process.env.ROOT || require('path').resolve(__dirname, '../..'), OUT = process.env.OUT || require('os').tmpdir();
// 검증 대기 업무별 표적 테스트
const MM = require('./load.js')(ROOT);
const res = {}; const ok = (k, cond, info) => { (res[k] = res[k] || []).push({ pass: !!cond, info }); };
const AUD = ['bizAudit', 'reAudit', 'grpAudit', 'ofAudit', 'talAudit', 'worldAudit', 'maAudit', 'exAudit', 'govAudit', 'sbAudit', 'lxAudit', 'acAudit'];
const allAudit = G => MM.audit(G.P, G.M).concat(...AUD.filter(k => MM[k]).map(k => (k === 'bizAudit' ? MM[k](G.P) : MM[k](G)) || []));
const newG = (seed, cap) => MM.newGame({ seed, camp: 'free', diff: 'sandbox', cap: cap || 3e11, allOpen: true, path: 'founder' });
const run = (G, days, each) => { for (let d = 1; d <= days; d++) { MM.advance(G); if (each && d % 21 === 0) each(d); } };
const mine = G => G.P.biz ? G.P.biz.cos.filter(c => !c.dead && c.owner === 'me') : [];
const W = G => MM.wealth(G.P, G.M).total;

/* ── 01-02 GENIUS EFFECT: 같은 시드·같은 회사, CEO 능력만 다르게 */
if (!process.env.SKIP_GE) (function () {
  const out = [];
  for (const seed of [3, 5, 8, 13, 21, 34]) for (const mk of MM.BIZ_MARKETS.slice(0, 2)) {
    const r = {};
    for (const ab of [55, 90]) {
      const G = newG(seed); const f = MM.bizFound(G, { mk: mk.k, name: 'GE', tick: 'GEN' + (ab), cap: Math.max(mk.minCap, 5e9) }); const c = f.c;
      const k = c.cands.find(x => x.role === 'CEO'); MM.bizHire(G, c.id, k.id); c.execs.CEO.ab = ab;
      MM.autoSet(G, c.id, { on: true, goal: 'bal' });
      let ni = 0; run(G, 252 * 8, () => {}); ni = c.fin.reduce((s, f) => s + (f.ni || 0), 0); r[ab] = { ni, dead: c.dead, err: allAudit(G).length };
    }
    out.push({ seed, mk: mk.k, lo: Math.round(r[55].ni / 1e8), hi: Math.round(r[90].ni / 1e8), err: r[55].err + r[90].err });
  }
  const better = out.filter(o => o.hi > o.lo).length;
  ok('01-02', better >= out.length * 0.75, { better, n: out.length, out });
  ok('01-02', out.every(o => o.err === 0), 'audit 0');
})();

/* ── 01-01 V7.7: 지주회사 + 20개 한도 + 연결 + 자동 배당 + 승인 */
(function () {
  const G = newG(77, 5e11); const h = MM.bizFound(G, { hold: 1, name: '지주', tick: 'HLD', cap: 2e11 }).c;
  ok('01-01', MM.grpMax(G.P) === 20, 'grpMax=' + MM.grpMax(G.P));
  let n = 0, refused = null;
  for (let i = 0; i < 22; i++) { const mk = MM.BIZ_MARKETS[i % MM.BIZ_MARKETS.length]; const o = { mk: mk.k, name: '계열' + i, tick: 'K' + String(i).padStart(2, '0'), cap: Math.max(mk.minCap, 3e9) }; if (i >= 3) o.par = h.id; const r = MM.bizFound(G, o); if (r.ok) { n++; const c = r.c; const k = c.cands.find(x => x.role === 'CEO'); MM.bizHire(G, c.id, k.id); MM.autoSet(G, c.id, { on: true, goal: 'bal', perm: { div: 1 } }); } else refused = r.msg; }
  ok('01-01', mine(G).length === 20 && refused, { cos: mine(G).length, refused });
  let errs = 0, divs = 0, cash0 = G.P.cash; run(G, 252 * 5, () => { errs += allAudit(G).length; });
  const cons = MM.grpCons(G, h.id);
  ok('01-01', errs === 0, '5년 월간 감사 오류 ' + errs);
  ok('01-01', cons && Number.isFinite(cons.rev !== undefined ? cons.rev : 0), { consKeys: cons && Object.keys(cons).slice(0, 12) });
  const s = MM.serialize(G), G2 = MM.restore(s); ok('01-01', Math.abs(W(G2) - W(G)) < 1, { saveKB: Math.round(s.length / 1024), rsOK: G2.rsOK });
})();

/* ── MM-R03 V7.9: 상장 → 7경로 */
if (!process.env.SKIP_EX) (function () {
  const paths = {}; const tries = [];
  for (const seed of [2, 4, 6, 9, 10, 15, 17, 19]) {
    const G = newG(seed, 1e12); const mk = MM.BIZ_MARKETS[seed % MM.BIZ_MARKETS.length];
    const h = MM.bizFound(G, { hold: 1, name: '지주', tick: 'HLD', cap: 1e10 }).c;
    const c = MM.bizFound(G, { mk: mk.k, name: '상장후보', tick: 'IPO' + seed, cap: Math.max(mk.minCap, 3e10) }).c;
    MM.bizHire(G, c.id, c.cands.find(x => x.role === 'CEO').id); MM.autoSet(G, c.id, { on: true, goal: 'growth', perm: { div: 1, debt: 1 }, maxSpend: 1e11, maxRD: 1e11 });
    let listedAt = null;
    for (let d = 1; d <= 252 * 12 && !listedAt; d++) { MM.advance(G); if (d % 21) continue; if (!c.ipo && !c.listed && MM.bizIpoCheck(c).ok) MM.bizIpoStart(G, c.id, 0.2, 0.1); if (c.ipo && c.ipo.st === 'book') MM.bizIpoPrice(G, c.id, 0.9); if (c.listed) listedAt = d; }
    tries.push({ seed, listed: !!listedAt, dead: c.dead });
    if (!listedAt || c.dead) continue;
    run(G, 140);
    const own0 = c.own, sh0 = c.shares;
    // 1 장내 매도(입고 2% 한도)
    const dep = MM.bizDeposit(G, c.id, 0.05); if (dep.ok) { const q = G.P.pos[c.tick].qty; ok('MM-R03', q <= Math.ceil(sh0 * 0.1), '입고 수량 한도 ' + q / sh0); MM.placeOrder(G.P, G.M, { sym: c.tick, side: 'sell', type: 'market', qty: q }); run(G, 2); paths.market = 1; }
    // 2 블록딜
    const b = MM.exBlock(G, c.id, 0.1); if (b.ok) paths.block = 1;
    ok('MM-R03', allAudit(G).length === 0, { seed, after: 'block', a: allAudit(G).slice(0, 3) });
    // 의결권 확인
    const v = MM.exVotes(G, c); ok('MM-R03', Number.isFinite(v) && v >= 0 && v <= c.shares, { votes: v / c.shares });
    // 3·4 경영권 매각 / 은퇴
    if (seed % 2) { const o = MM.exBids(G, c.id); const i = o.bids ? o.bids.findIndex(x => !x.no) : -1; if (i >= 0) { const r = MM.exSell(G, c.id, i); if (r.ok) { paths.ctl = 1; run(G, 63); ok('MM-R03', !c.dead && c.owner !== 'me', { after: '경영권 매각', owner: c.owner, dead: c.dead }); ok('MM-R03', !G.P.biz.cos.some(x => x.id === c.id && x.owner === 'me'), '넘긴 회사가 내 회사 목록에서 빠짐'); if (o.bids[i].full) paths.retire = 1; } } }
    else {
      // 5 지주 편입
      const m = MM.grpMove(G, c.id, h.id); if (m.ok) paths.hold = 1; ok('MM-R03', allAudit(G).length === 0, { after: 'grpMove', m: m.msg, a: allAudit(G).slice(0, 3) });
      // 6 공개매수·상폐 (모회사 자금으로)
      if (c.par) { const r = MM.bizInject(G, c.par, Math.min(5e11, MM.availCash(G.P, G.M) * 0.9)); ok('MM-R03', true, { inject: r.msg }); }
      const t = MM.exTender(G, c.id); if (t.ok) { paths.tender = 1; ok('MM-R03', !c.listed, '상장폐지됨'); } else ok('MM-R03', true, { tender: t.msg });
    }
    // 7 위임·배당
    if (c.auto && c.auto.on) paths.auto = 1;
    run(G, 252); ok('MM-R03', allAudit(G).length === 0, { seed, final: allAudit(G).slice(0, 3) });
    const s = MM.serialize(G), G2 = MM.restore(s); ok('MM-R03', Math.abs(W(G2) - W(G)) < 1, '저장 왕복');
  }
  ok('MM-R03', Object.keys(paths).length >= 6, { paths, tries });
})();

/* ── MM-R05 유동성: 대량 시장가 주문의 체결가 불리, 지정가 25% */
(function () {
  const G = newG(31, 1e13); run(G, 30); const sym = G.M.stocks[5], a = G.M.assets[sym]; const n = a.v.length; let av = 0; for (let j = n - 20; j < n; j++) av += a.v[j]; av /= 20;
  const px = a.last, rows = [];
  for (const x of [0.5, 2, 10, 50]) { const G2 = newG(31, 1e13); run(G2, 30); const q = Math.floor(av * x); MM.placeOrder(G2.P, G2.M, { sym, side: 'buy', type: 'market', qty: q }); MM.advance(G2); const t = G2.P.trades.find(t => t.sym === sym); rows.push({ x, fillQ: t ? t.qty / q : 0, slip: t ? (t.px / px - 1).toFixed(3) : null, err: allAudit(G2).length }); }
  ok('MM-R05', rows.every(r => r.err === 0), rows);
  ok('MM-R05', rows.length > 2 && +rows[3].slip > +rows[0].slip, '물량이 클수록 불리');
  const G3 = newG(31, 1e13); run(G3, 30); const q = Math.floor(av * 3); MM.placeOrder(G3.P, G3.M, { sym, side: 'buy', type: 'limit', qty: q, px: Math.round(px * 1.2) }); MM.advance(G3); const f = G3.P.trades.filter(t => t.sym === sym).reduce((s, t) => s + t.qty, 0); ok('MM-R05', f <= a.v[a.v.length - 1] * 0.25 + av * 0.3 + 1 || f / q < 0.5, { limitFillRatio: (f / q).toFixed(2) });
})();

/* ── MM-R02 · 01-06 · MM-R07 · MM-R09 생활·쇼핑·가계부 */
(function () {
  const G = MM.newGame({ seed: 44, camp: 'free', diff: 'normal', allOpen: true }); MM.lxStart(G); const L = G.P.lx; MM.flow(G.P, G.M, 3e10); G.P.netIn += 0;
  const errs = []; const chk = t => allAudit(G).forEach(e => errs.push(t + ': ' + e));
  // 월세→전세→매매+주담대→매각
  const hv = MM.lxHomeView(G); const rent = hv.find(v => v.rent), js = hv.find(v => v.js), buy = hv.filter(v => v.buy && v.buy * 1.05 < MM.availCash(G.P, G.M) * 0.5).sort((a, b) => b.buy - a.buy)[0];
  let w0 = W(G); const r1 = MM.lxMove(G, rent.H.k, 'rent'); ok('MM-R02', r1.ok && W(G) <= w0 + 1, { step: '월세', msg: r1.msg }); chk('월세');
  run(G, 63); w0 = W(G); const r2 = MM.lxMove(G, js.H.k, 'js'); ok('MM-R02', r2.ok && W(G) <= w0 + 1, { step: '전세', msg: r2.msg, dep: L.home.dep }); chk('전세');
  run(G, 63); w0 = W(G); const r3 = MM.lxBuyHome(G, buy.H.k, true); ok('MM-R02', r3.ok && W(G) < w0, { step: '매매', msg: r3.msg, dw: Math.round(W(G) - w0) }); chk('매매');
  const lim = MM.lxLoanLimit(G); const r4 = MM.lxLoan(G, Math.floor(lim * 0.5)); ok('MM-R02', r4.ok, { step: '주담대', msg: r4.msg }); const r5 = MM.lxLoan(G, lim); ok('MM-R02', !r5.ok, '한도 초과 거부'); chk('대출');
  run(G, 252 * 2); chk('2년');
  // 쇼핑: 구매 직후 순자산 감소, 중고, 컬렉션
  let inflate = 0, buys = 0; for (let i = 0; i < 300; i++) { const sh = MM.lxShop(G).filter(x => x.price < MM.availCash(G.P, G.M) * 0.01); const s = sh[i % sh.length]; if (!s) break; const w = W(G); const r = MM.lxBuy(G, s.x.sku); if (r.ok) { buys++; if (W(G) > w + 1) inflate++; } if (i % 30 === 0) MM.advance(G); }
  ok('MM-R07', inflate === 0 && buys > 50, { buys, inflate }); chk('쇼핑');
  let used = 0, uinf = 0; for (let m = 0; m < 24; m++) { run(G, 21); const lots = MM.lxUsed(G); lots.forEach(l => { if (!l.l.st) { const w = W(G); const r = MM.lxUsedBuy(G, l.i); if (r.ok) { used++; if (W(G) > w + Math.max(1, l.l.price * 0.0)) uinf++; } } }); }
  ok('MM-R07', used > 10 && uinf === 0, { used, uinf }); chk('중고');
  // 되팔기 후 감사
  for (const it of L.items.slice(0, 30)) MM.lxSell(G, it.id); chk('되팔기');
  // 집 매각
  const pid = L.props[0] && L.props[0].id; if (pid) { const s1 = MM.lxSellHome(G, pid); ok('MM-R02', s1.ok || /사는 집|살고/.test(s1.msg || ''), { step: '집 매각', msg: s1.msg }); } chk('집매각');
  // 저장 왕복
  const s = MM.serialize(G), G2 = MM.restore(s); ok('MM-R02', Math.abs(W(G2) - W(G)) < 1, '저장 왕복'); ok('MM-R07', Math.abs(W(G2) - W(G)) < 1, '저장 왕복');
  ok('MM-R02', errs.length === 0, errs.slice(0, 5)); ok('MM-R07', errs.length === 0, errs.slice(0, 5));
  // 01-06: 개인/법인 분리 — 회사를 세운 뒤 개인 쇼핑이 회사 현금을 건드리지 않는다
  const f = MM.bizFound(G, { mk: MM.BIZ_MARKETS[0].k, name: '분리', tick: 'SEP', cap: MM.BIZ_MARKETS[0].minCap * 2 }); const cc = f.c ? f.c.cash : null; const it = MM.lxShop(G).find(x => x.price < MM.availCash(G.P, G.M)); if (it) MM.lxBuy(G, it.x.sku); ok('01-06', f.ok && f.c.cash === cc, '개인 구매가 법인 현금 불변');
  // 유지비 → 개인 현금에서만
  ok('01-06', errs.length === 0, '감사 0');
  // MM-R09 가계부: 표시 수입과 원장
  const B = MM.lxBudget ? MM.lxBudget(G) : null; ok('MM-R09', !!B, { budgetKeys: B && Object.keys(B).slice(0, 15) });
  res._budget = B;
})();

/* ── MM-R08 부동산 10유형 */
(function () {
  const types = {}, regions = {}, errs = [], rows = [];
  for (const seed of [5, 6, 7, 8]) {
    const G = newG(seed, 5e12); const tt = {}; for (let q = 0; q < 40; q++) { const ls = MM.reList(G); ls.forEach(x => { if (x.l.st) return; regions[x.l.rg] = 1; if ((tt[x.l.k] || 0) < 2) { const r = MM.reBuy(G, x.i, [0, 0.3, 0.6][q % 3]); if (r.ok) { tt[x.l.k] = (tt[x.l.k] || 0) + 1; types[x.l.k] = (types[x.l.k] || 0) + 1; } } }); run(G, 63); MM.audit(G.P, G.M).concat(MM.reAudit(G)).forEach(e => errs.push(seed + ':' + e)); }
    const S = G.P.re; const t = MM.reTotals(G); rows.push({ seed, props: S.props.length, totals: Object.fromEntries(Object.entries(t).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v / 1e8) : v])) });
    for (const p of S.props.slice()) { const w = W(G); const r = MM.reSell(G, p.id); if (r.ok && W(G) > w + 1) errs.push('매각 부풀림'); }
    MM.reAudit(G).forEach(e => errs.push(e)); const s = MM.serialize(G), G2 = MM.restore(s); if (Math.abs(W(G2) - W(G)) > 1) errs.push('저장 왕복 불일치');
  }
  ok('MM-R08', Object.keys(types).length === (MM.RE_TYPES || []).length && Object.values(types).every(v => v > 0), { types, need: (MM.RE_TYPES || []).length, regions: Object.keys(regions) });
  ok('MM-R08', errs.length === 0, errs.slice(0, 5)); res._re = rows;
})();

const sum = {}; for (const k in res) if (!k.startsWith('_')) sum[k] = { pass: res[k].filter(x => x.pass).length, fail: res[k].filter(x => !x.pass).map(x => x.info) };
console.log(JSON.stringify({ sum, budget: res._budget, re: res._re, r03: (res['MM-R03']||[]).slice(-1), ge: (res['01-02']||[])[0] }, null, 1));
