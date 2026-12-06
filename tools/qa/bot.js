const ROOT = process.env.ROOT || require('path').resolve(__dirname, '../..'), OUT = process.env.OUT || require('os').tmpdir();
// 공격적 플레이 봇 + 전 모듈 감사. 사용: node bot.js <seed> <years> [policy]
// policy: serial(연쇄 창업·상장·매각) | life(생활·쇼핑·부동산·비서실) | all
const MM = require('./load.js')(ROOT);
const seed = +process.argv[2] || 1, years = +process.argv[3] || 10, policy = process.argv[4] || 'all';
const G = MM.newGame({ seed, camp: 'free', diff: process.env.DIFF || 'sandbox', cap: +(process.env.CAP || 3e10), allOpen: true, path: 'founder' });
const R = MM.rng(seed * 7919 + 13), W = () => MM.wealth(G.P, G.M).total;
const issues = [], stat = { found: 0, ipo: 0, ipoFail: 0, sellPriv: 0, exSell: 0, block: 0, tender: 0, deposit: 0, sb: 0, sbOpen: 0, fz: 0, sbSell: 0, sbInc: 0, sbStake: 0, lxBuy: 0, lxSell: 0, used: 0, home: 0, reBuy: 0, reSell: 0, of: 0, ofOrd: 0, roundTrip: 0, autoOn: 0, hold: 0, dep: 0 };
const AUD = ['bizAudit', 'reAudit', 'grpAudit', 'ofAudit', 'talAudit', 'worldAudit', 'maAudit', 'exAudit', 'govAudit', 'sbAudit', 'lxAudit', 'acAudit'];
function audit(tag) {
  const e = MM.audit(G.P, G.M).map(x => 'ledger: ' + x);
  for (const k of AUD) if (MM[k]) { try { const r = k === 'bizAudit' ? MM[k](G.P) : MM[k](G); (r || []).forEach(x => e.push(k + ': ' + x)); } catch (er) { e.push(k + ' 예외: ' + er.message); } }
  const w = MM.wealth(G.P, G.M); for (const k in w) if (typeof w[k] === 'number' && !Number.isFinite(w[k])) e.push('wealth.' + k + ' 비정상 ' + w[k]);
  e.forEach(x => issues.push(`[${tag} d${G.M.day}] ${x}`));
}
// 매각: 보유 가치 대비 웃돈이 60%를 넘으면 의심
const prem=[];
function sale(name, v0, fn) { const w0 = W(), r = fn(); if (r && r.ok) { const g = W() - w0; prem.push(v0 > 0 ? g / v0 : 0); if (v0 > 0 && g > 0.6 * v0) issues.push(`[과다 웃돈 d${G.M.day}] ${name}: 보유가치 ${Math.round(v0)} 대비 +${Math.round(g)}`); } return r; }
// 구매 직후 순자산이 늘면 자산 부풀림(공짜 돈)
function guard(name, fn, tol = 0.002) {
  const w0 = W(), r = fn(); if (r && r.ok) { const w1 = W(); if (w1 > w0 + Math.max(1e5, Math.abs(w0) * tol)) issues.push(`[부풀림 d${G.M.day}] ${name}: ${Math.round(w0)} → ${Math.round(w1)} (+${Math.round(w1 - w0)})`); } return r;
}
const mine = () => (G.P.biz ? G.P.biz.cos.filter(c => !c.dead && c.owner === 'me') : []);
const cash = () => MM.availCash(G.P, G.M);
let n = 0;
function serial() {
  const mk = MM.BIZ_MARKETS || MM.BIZ_MKTS || [];
  // 지주회사 먼저(회사 한도 20)
  if (!mine().some(c => c.hold) && cash() > 3e9) { const r = MM.bizFound(G, { hold: 1, name: '지주' + seed, tick: 'HD' + (seed % 90 + 10), cap: 1e9 }); if (r.ok) stat.hold++; }
  const H = mine().find(c => c.hold);
  if (mine().length < (MM.grpMax ? MM.grpMax(G.P) : 10) && cash() > 1e9) {
    const m = R.pick(mk); if (m) { const cap = Math.max(m.minCap || 0, Math.min(cash() * 0.25, 2e11)); const o = { mk: m.k, name: '연쇄' + (++n), tick: 'S' + seed % 9 + String(n).padStart(3, '0'), cap }; if (H && mine().filter(c => !c.hold && !c.par).length >= 3) o.par = H.id; if (cash() >= cap) { const r = guard('창업', () => MM.bizFound(G, o)); if (r && r.ok) stat.found++; } }
  }
  for (const c of mine()) {
    if (c.hold) continue;
    if (!c.execs.CEO && c.cands.length) { const k = c.cands.filter(x => x.role === 'CEO').sort((a, b) => b.ab - a.ab)[0]; if (k) MM.bizHire(G, c.id, k.id); }
    if (c.execs.CEO && !(c.auto && c.auto.on)) { const r = MM.autoSet(G, c.id, { on: true, goal: R.pick(['growth', 'bal', 'profit']), perm: { hire: 1, debt: 1, raise: 0, div: 1 }, maxSpend: 5e10, maxRD: 5e10, maxDebt: 1e10 }); if (r.ok) stat.autoOn++; }
    if (!c.listed && !c.ipo && MM.bizIpoCheck(c).ok) MM.bizIpoStart(G, c.id, 0.2, 0.1);
    if (c.ipo && c.ipo.st === 'book') { const r = MM.bizIpoPrice(G, c.id, 0.95 - 0.05 * (c.ipo.tries || 0)); if (r.ok && !r.fail) stat.ipo++; else if (r.fail) stat.ipoFail++; }
    if (c.listed && !c.par && c.own > 0) {
      const ag = (G.M.day - c.listed.d) / 252;
      if (ag > 1 && R.chance(0.15)) { const r = sale('블록딜', c.listed.last * Math.floor(c.shares*0.05), () => MM.exBlock(G, c.id, 0.05)); if (r && r.ok) stat.block++; }
      else if (ag > 1.5 && R.chance(0.1)) { const r = guard('예탁', () => MM.bizDeposit(G, c.id, 0.05)); if (r && r.ok) stat.deposit++; }
      else if (ag > 2.5 && R.chance(0.2)) { const o = MM.exBids(G, c.id); if (o && o.bids) { const i = o.bids.findIndex(b => !b.no); if (i >= 0) { const r = sale('경영권 매각', MM.bizMyValue(G.P, G.M, c), () => MM.exSell(G, c.id, i)); if (r && r.ok) stat.exSell++; } } }
      else if (ag > 3 && R.chance(0.05)) { const r = guard('공개매수', () => MM.exTender(G, c.id), 0.01); if (r && r.ok) stat.tender++; }
    }
    if (!c.listed && !c.ipo && c.m > 48 && R.chance(0.08)) { const o = MM.bizSaleOffer(G, c.id); if (o && !o.no) { const r = sale('비상장 매각', MM.bizMyValue(G.P, G.M, c), () => MM.bizSell(G, c.id)); if (r && r.ok) stat.sellPriv++; } }
  }
  // 예탁된 상장 주식 매도
  for (const s in G.P.pos) if (G.P.pos[s] && mine().some(c => c.tick === s) && R.chance(0.3)) MM.placeOrder(G.P, G.M, { sym: s, side: 'sell', type: 'market', qty: G.P.pos[s].qty });
}
function store() {
  const S = G.P.sb; const T = MM.SB_TYPES;
  if ((!S || S.brands.length < 4) && cash() > 5e8) { const t = R.pick(T); const r = guard('점포 창업', () => MM.sbFound(G, t.k, t.ko + (++n), R.pick(MM.SB_REGIONS).k), 0.01); if (r && r.ok) stat.sb++; }
  if (!G.P.sb) return;
  for (const b of G.P.sb.brands.slice()) {
    if (b.mgr !== 1) MM.sbSet(G, b.id, { ops: 2, mkt: 2, mgr: 1 });
    if (cash() > 3e8) { const r = MM.sbOpen(G, b.id, 2, R.pick(MM.SB_REGIONS).k); if (r && r.ok) stat.sbOpen++; }
    if (!b.fz && R.chance(0.3)) { const r = MM.sbFranchise(G, b.id, R.pick([0, 1, 2])); if (r && r.ok) stat.fz++; }
    if (!b.corp && R.chance(0.1)) { const r = guard('법인 전환', () => MM.sbIncorp(G, b.id)); if (r && r.ok) stat.sbInc++; }
    if (b.corp && b.corp.own > 0.6 && R.chance(0.1)) { const r = sale('점포 지분 매각', 0.15*((MM.sbView(G).find(v=>v.b===b)||{}).full||0), () => MM.sbStake(G, b.id, 0.15)); if (r && r.ok) stat.sbStake++; }
    if (b.hist.length > 60 && R.chance(0.02)) { const o = MM.sbSellOffer(G, b.id); if (o && !o.no) { const r = sale('점포 브랜드 매각', (MM.sbView(G).find(v=>v.b===b)||{}).value||0, () => MM.sbSell(G, b.id)); if (r && r.ok) stat.sbSell++; } }
  }
}
function life() {
  if (!G.P.lx) MM.lxStart(G);
  const L = G.P.lx;
  if (R.chance(0.2)) { const hv = MM.lxHomeView(G).filter(v => v.buy && cash() > v.buy * 1.2); const v = R.pick(hv); if (v) { const r = guard('집 매입', () => MM.lxBuyHome(G, v.H.k, R.chance(0.5))); if (r && r.ok) stat.home++; } }
  if (R.chance(0.1)) { const hv = MM.lxHomeView(G).filter(v => v.js && cash() > v.js * 1.5); const v = R.pick(hv); if (v) guard('전세 이사', () => MM.lxMove(G, v.H.k, 'js')); }
  for (let i = 0; i < 3; i++) { const sh = MM.lxShop(G).filter(s => s.price < cash() * 0.05); const s = R.pick(sh); if (s) { const r = guard('쇼핑', () => MM.lxBuy(G, s.x.sku)); if (r && r.ok) stat.lxBuy++; } }
  if (L.items.length > 20 && R.chance(0.5)) { const it = R.pick(L.items); const r = guard('물건 매각', () => MM.lxSell(G, it.id)); if (r && r.ok) stat.lxSell++; }
  if (MM.lxUsed && R.chance(0.3)) { MM.lxUsed(G); const lots = (L.used && L.used.lots) || []; const i = lots.findIndex(l => !l.st); if (i >= 0) { const r = guard('중고 구매', () => MM.lxUsedBuy(G, i)); if (r && r.ok) stat.used++; } }
  if (R.chance(0.05) && MM.lxLoanLimit && MM.lxLoanLimit(G) > L.debt + 1e8) guard('주담대', () => MM.lxLoan(G, 1e8));
  // 부동산 투자
  if (R.chance(0.3)) { const ls = MM.reList(G).filter(x => !x.l.st && x.l.ask < cash() * 0.8); const x = R.pick(ls); if (x) { const r = guard('부동산 매입', () => MM.reBuy(G, x.i, R.pick([0, 0.3, 0.6]))); if (r && r.ok) stat.reBuy++; } }
  const S = G.P.re; if (S && S.props.length > 6 && R.chance(0.2)) { const p = R.pick(S.props); const r = sale('부동산 매각', 0, () => MM.reSell(G, p.id)); if (r && r.ok) stat.reSell++; }
  // 비서실
  if (MM.ofView && R.chance(0.2)) { const c = R.pick(MM.ofCandidates(G).filter(x => !x.taken)); if (c && cash() > 1e9) { const r = MM.ofHire(G, c.key); if (r && r.ok) stat.of++; } const ks = Object.keys(MM.OF_CMDS).filter(k => MM.ofCanRun(G, k).ok); const k = R.pick(ks); if (k) { const r = MM.ofOrder(G, k, {}); if (r && r.ok) stat.ofOrd++; } }
}
const t0 = Date.now(), days = years * 252; let maxW = 0;
for (let d = 1; d <= days; d++) {
  let res; try { res = MM.advance(G); } catch (er) { issues.push(`[advance 예외 d${G.M.day}] ${er.stack.split('\n').slice(0, 3).join(' | ')}`); break; }
  if (d % 21 === 0) {
    try { if (policy !== 'life') serial(); if (policy !== 'serial') { store(); life(); } } catch (er) { issues.push(`[봇 예외 d${G.M.day}] ${er.stack.split('\n').slice(0, 3).join(' | ')}`); }
    audit('월'); maxW = Math.max(maxW, W());
  }
  if (d % (252 * 2) === 0) { // 저장 왕복
    try { const s = MM.serialize(G), w0 = W(), G2 = MM.restore(s); const w2 = MM.wealth(G2.P, G2.M).total; if (G2.rsOK === false) issues.push(`[저장 d${G.M.day}] 난수 상태 불일치`); if (Math.abs(w2 - w0) > Math.max(1, Math.abs(w0) * 1e-9)) issues.push(`[저장 d${G.M.day}] 순자산 불일치 ${w0} vs ${w2}`); stat.roundTrip++; stat.saveKB = Math.round(s.length / 1024); } catch (er) { issues.push(`[저장 예외 d${G.M.day}] ${er.message}`); }
  }
}
const w = MM.wealth(G.P, G.M);
const out = { seed, years, policy, ms: Date.now() - t0, total: Math.round(w.total), maxW: Math.round(maxW), parts: Object.fromEntries(Object.entries(w).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v) : v])), stat, prem: prem.length ? { n: prem.length, max: Math.max(...prem).toFixed(2), avg: (prem.reduce((a,b)=>a+b,0)/prem.length).toFixed(2) } : null, cos: mine().length, issues: issues.length, full: issues.slice(0,8), sample: [...new Set(issues.map(s => s.replace(/d\d+/, 'd*').replace(/-?\d{4,}/g, '#')))].slice(0, 25) };
console.log(JSON.stringify(out));
if (process.env.SAVE) require('fs').writeFileSync(process.env.SAVE, MM.serialize(G));   // 성능 시험용: 봇이 키운 저장을 파일로(tools/qa/perf)
